-- Replanteo 187: el recálculo del ELO en segundo plano
-- (plan docs/bitacora/2026-12-13-recalculo-elo-en-segundo-plano, aprobado por Daniel el 2026-12-13).
--   1. elo_recompute_requests: los pedidos de recálculo (pendiente, corriendo, hecho o con error).
--   2. elo_recompute_request(motivo): pide un recálculo y vuelve al instante; varios pedidos se juntan.
--   3. elo_recompute_take() y elo_recompute_run(id): los usa la tarea del VPS (cmleague-elo.timer) con el rol
--      elo_worker, que tiene su propio corte (deploy/supabase/elo_worker.sql). Al tercer fallo seguido, aviso a los
--      admins (admin_elo_recompute_failed).
--   4. elo_recompute_status(): el estado para Administración › Servidores y ELO (solo admin).
--   5. Las seis funciones que recalculaban dentro del pedido (y se cortaban a los 3 u 8 s) ahora lo piden:
--      elo_remove_adjustment, claim_with_code, elo_apply_match (elo_apply_match_base con el port de CS:GO), elo_pcw_link, steam_make_primary y
--      elo_set_config. Solo cambia la línea del recálculo (el port de CS:GO busca texto en elo_remove_adjustment). El
--      !claim de un SteamID que ya tenía ELO lo avisa: "Listo: sumamos este SteamID a tu ficha. Tu ELO se junta en uno o
--      dos minutos".
-- elo_recompute_all() no cambia: desde el SQL Editor se sigue llamando directo. Sin cambio de firma. Va después de la
-- 177. Inversa: docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/187_recalculo_elo_en_segundo_plano.sql, que
-- deshace los mismos reemplazos de texto (no restaura las definiciones enteras: no pisa lo que cambie otro replanteo).
begin;

do $$
begin
  if to_regclass('public.elo_recompute_requests') is not null then
    raise exception 'replanteo 187: elo_recompute_requests ya existe (¿ya se aplicó?)';
  end if;
end $$;

-- 1. Los pedidos -------------------------------------------------------------------------------------------------------
create table public.elo_recompute_requests (
  id           bigint generated always as identity primary key,
  reasons      text[] not null default '{}',
  requested_at timestamptz not null default now(),
  requested_by uuid references auth.users(id) on delete set null,
  started_at   timestamptz,
  finished_at  timestamptz,
  duration_ms  integer,
  matches      integer,
  attempts     integer not null default 0,
  error        text,
  error_at     timestamptz
);
comment on table public.elo_recompute_requests is
  'Pedidos de recálculo del ELO de todos (replanteo 187). Pendiente: sin started_at; corriendo: con started_at y sin finished_at.';
create index elo_recompute_requests_open on public.elo_recompute_requests (id) where finished_at is null;
alter table public.elo_recompute_requests enable row level security;
revoke all on public.elo_recompute_requests from public, anon, authenticated;

-- 2. Pedir -------------------------------------------------------------------------------------------------------------
create function public.elo_recompute_request(p_reason text) returns void
  language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  select id into v_id from elo_recompute_requests
   where started_at is null and finished_at is null
   order by id limit 1 for update;
  if v_id is null then
    insert into elo_recompute_requests (reasons, requested_by) values (array[p_reason], auth.uid());
  else
    update elo_recompute_requests
       set reasons = case when p_reason = any(reasons) then reasons else reasons || p_reason end
     where id = v_id;
  end if;
end $$;
comment on function public.elo_recompute_request(text) is
  'Pide un recálculo del ELO de todos y vuelve al instante; lo hace cmleague-elo.timer (replanteo 187).';
revoke all on function public.elo_recompute_request(text) from public, anon, authenticated;

-- 3. La tarea del VPS -------------------------------------------------------------------------------------------------
-- Toma el pedido más viejo y lo marca como empezado (se confirma en su propia sentencia, así el admin lo ve corriendo).
-- Uno que quedó empezado hace más de 15 minutos sin terminar es uno que se cortó (el corte de 10 min de elo_worker, que
-- no atrapa el exception de elo_recompute_run, o la conexión que se cayó): vuelve a tomarse y cuenta como fallo, y al
-- tercero también avisa a los admins.
create function public.elo_recompute_take() returns bigint
  language plpgsql security definer set search_path = public as $$
declare v_id bigint; c record;
begin
  for c in
    update elo_recompute_requests
       set started_at = null, attempts = attempts + 1, error_at = clock_timestamp(),
           error = 'Se cortó sin terminar (más de 15 minutos o se cayó la conexión)'
     where started_at < now() - interval '15 minutes' and finished_at is null
    returning id, attempts, error
  loop
    if c.attempts = 3 then
      perform notify(notify_admin_ids(), 'admin_elo_recompute_failed', jsonb_build_object('error', c.error, 'request_id', c.id));
    end if;
  end loop;
  if exists (select 1 from elo_recompute_requests where started_at is not null and finished_at is null) then
    return null;   -- ya hay uno corriendo
  end if;
  select id into v_id from elo_recompute_requests
   where started_at is null and finished_at is null
   order by id limit 1 for update skip locked;
  if v_id is not null then
    update elo_recompute_requests set started_at = now() where id = v_id;
  end if;
  return v_id;
end $$;

create function public.elo_recompute_run(p_id bigint) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare
  r   elo_recompute_requests%rowtype;
  t0  timestamptz := clock_timestamp();
  n   integer;
  msg text;
begin
  select * into r from elo_recompute_requests where id = p_id for update;
  if r.id is null or r.started_at is null or r.finished_at is not null then
    return jsonb_build_object('ok', false, 'skipped', true);
  end if;
  begin
    n := elo_recompute_all();
  exception when others then
    get stacked diagnostics msg = message_text;
    update elo_recompute_requests
       set started_at = null, attempts = attempts + 1, error = msg, error_at = clock_timestamp()
     where id = p_id
    returning * into r;
    if r.attempts = 3 then
      perform notify(notify_admin_ids(), 'admin_elo_recompute_failed', jsonb_build_object('error', msg, 'request_id', p_id));
    end if;
    return jsonb_build_object('ok', false, 'error', msg, 'attempts', r.attempts);
  end;
  update elo_recompute_requests
     set finished_at = clock_timestamp(), matches = n, error = null,
         duration_ms = (extract(epoch from clock_timestamp() - t0) * 1000)::integer
   where id = p_id;
  return jsonb_build_object('ok', true, 'matches', n,
                            'duration_ms', (extract(epoch from clock_timestamp() - t0) * 1000)::integer);
end $$;
comment on function public.elo_recompute_run(bigint) is
  'Corre el recálculo de un pedido tomado con elo_recompute_take(). Solo elo_worker (replanteo 187).';
revoke all on function public.elo_recompute_take() from public, anon, authenticated;
revoke all on function public.elo_recompute_run(bigint) from public, anon, authenticated;
-- elo_worker se crea fuera del replanteo (deploy/supabase/elo_worker.sql): si ya existe, se le dan los permisos acá.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'elo_worker') then
    grant execute on function public.elo_recompute_take() to elo_worker;
    grant execute on function public.elo_recompute_run(bigint) to elo_worker;
  end if;
end $$;

-- 4. El estado, para el admin ------------------------------------------------------------------------------------------
create function public.elo_recompute_status() returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare p record; l record;
begin
  if not is_admin() then
    raise exception 'Solo un admin ve el estado del recálculo' using errcode = '42501';
  end if;
  select * into p from elo_recompute_requests where finished_at is null order by id limit 1;
  select * into l from elo_recompute_requests where finished_at is not null order by finished_at desc limit 1;
  return jsonb_build_object(
    'state', case when p.id is null then 'idle' when p.started_at is not null then 'running' else 'pending' end,
    'requested_at', p.requested_at,
    'started_at', p.started_at,
    'reasons', coalesce(to_jsonb(p.reasons), '[]'::jsonb),
    'attempts', coalesce(p.attempts, 0),
    'error', p.error,
    'error_at', p.error_at,
    'last_finished_at', l.finished_at,
    'last_duration_ms', l.duration_ms,
    'last_matches', l.matches);
end $$;
revoke all on function public.elo_recompute_status() from public, anon;
grant execute on function public.elo_recompute_status() to authenticated;

-- El aviso a los admins es de Administración.
do $$
declare d text := pg_get_functiondef('public.notification_category(text)'::regprocedure);
begin
  if position('''admin_steam_linked''' in d) = 0 then raise exception 'replanteo 187: notification_category cambió'; end if;
  execute replace(d, '''admin_steam_linked'',', '''admin_steam_linked'', ''admin_elo_recompute_failed'',');
end $$;

-- 5. Las seis funciones piden en vez de recalcular ---------------------------------------------------------------------
do $$
declare
  c record;
  d text;
begin
  for c in select * from (values
    ('public.elo_remove_adjustment(bigint)'::regprocedure,
     '    perform elo_recompute_all();',
     '    perform elo_recompute_request(''deshacer un ajuste'');  -- (replanteo 187)'),
    ('public.claim_with_code(text,text,text,text)'::regprocedure,
     'then perform elo_recompute_all(); end if;',
     'then perform elo_recompute_request(''vincular un SteamID con ELO''); perform set_config(''v34.claim_merge'', ''on'', true); end if;  -- (replanteo 187)'),
    ('public.claim_with_code(text,text,text,text)'::regprocedure,
     '''Listo: sumamos este SteamID a tu ficha''',
     '''Listo: sumamos este SteamID a tu ficha'' || case when current_setting(''v34.claim_merge'', true) = ''on'' then ''. Tu ELO se junta en uno o dos minutos'' else '''' end'),
    -- Sin el port de CS:GO es elo_apply_match; el 178 la renombra a elo_apply_match_base (y el cambio pasa con ella).
    (coalesce(to_regprocedure('public.elo_apply_match_base(uuid)'), 'public.elo_apply_match(uuid)'::regprocedure),
     '    perform elo_recompute_all();',
     '    perform elo_recompute_request(''mix anterior a un cambio de temporada'');  -- (replanteo 187)'),
    ('public.elo_pcw_link()'::regprocedure,
     '  perform elo_recompute_all();',
     '  perform elo_recompute_request(''mix vinculado a una PCW'');  -- (replanteo 187)'),
    ('public.steam_make_primary(text,uuid)'::regprocedure,
     '    perform elo_recompute_all();',
     '    perform elo_recompute_request(''cambio de SteamID principal'');  -- (replanteo 187)'),
    ('public.elo_set_config(integer,integer,numeric,integer,integer,boolean,integer,integer,numeric,numeric,numeric,numeric,integer,integer)'::regprocedure,
     '    return elo_recompute_all();',
     '    perform elo_recompute_request(''reglas del ELO'');  -- (replanteo 187)
    return 0;')
  ) as x(fn, viejo, nuevo)
  loop
    d := pg_get_functiondef(c.fn);
    if (length(d) - length(replace(d, c.viejo, ''))) / length(c.viejo) <> 1 then
      raise exception 'replanteo 187: en % no está una sola vez: %', c.fn, c.viejo;
    end if;
    execute replace(d, c.viejo, c.nuevo);
  end loop;
end $$;

commit;
