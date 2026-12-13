-- Prueba del replanteo 187 (el recálculo del ELO en segundo plano). Todo en una transacción que termina en rollback.
-- Recalcula dos veces el ELO de todos (unos 40 s cada una en la copia local). Se compara mu y sigma con 6 decimales: el
-- recálculo no da los mismos bits dos veces seguidas (punto flotante), también sin el 187.
--   docker exec -i supabase_db_v34frag-api psql -U postgres -d postgres -q < prueba_recalculo_en_segundo_plano.sql
begin;
set local statement_timeout = 0;

do $$
declare
  pl   uuid;
  st   text;
  adj  bigint;
  id1  bigint;
  res  jsonb;
  h0   text;
  h1   text;
  h2   text;
  c    record;
  d    text;
begin
  -- 1. Pedir: no recalcula y varios pedidos se juntan.
  if exists (select 1 from elo_recompute_requests where finished_at is null) then
    raise exception '1: ya había un pedido abierto';
  end if;
  perform elo_recompute_request('prueba a');
  perform elo_recompute_request('prueba b');
  perform elo_recompute_request('prueba a');
  if (select count(*) from elo_recompute_requests where finished_at is null) <> 1 then raise exception '1: no se juntaron'; end if;
  if (select reasons from elo_recompute_requests where finished_at is null) <> array['prueba a', 'prueba b'] then
    raise exception '1: motivos %', (select reasons from elo_recompute_requests where finished_at is null); end if;
  delete from elo_recompute_requests;
  raise notice '1 ok';

  -- 2. Las seis funciones piden en vez de recalcular.
  -- elo_apply_match_base con el port de CS:GO (178), elo_apply_match sin él.
  for c in select unnest(array[
      'public.elo_remove_adjustment(bigint)', 'public.claim_with_code(text,text,text,text)',
      coalesce(to_regprocedure('public.elo_apply_match_base(uuid)'), 'public.elo_apply_match(uuid)'::regprocedure)::text,
      'public.elo_pcw_link()', 'public.steam_make_primary(text,uuid)',
      'public.elo_set_config(integer,integer,numeric,integer,integer,boolean,integer,integer,numeric,numeric,numeric,numeric,integer,integer)'
    ])::regprocedure fn
  loop
    d := pg_get_functiondef(c.fn);
    if d ~ 'elo_recompute_all\(' or d !~ 'elo_recompute_request\(' then raise exception '2: % sigue recalculando', c.fn; end if;
  end loop;
  if pg_get_functiondef('public.claim_with_code(text,text,text,text)'::regprocedure) !~ 'Tu ELO se junta en uno o dos minutos' then
    raise exception '2: el !claim no avisa que el ELO se junta después'; end if;
  -- Deshacer un "Fijar en": vuelve al instante, no toca player_elo y deja el pedido.
  select p.id, p.steam_id into pl, st from players p join player_elo e on e.steam_id = p.steam_id
   where e.matches > 0 order by e.matches desc limit 1;
  select adjustment_id into adj from elo_adjust_players(array[pl], null, 1234, 'Prueba 187');
  if (select elo from player_elo where steam_id = st) <> 1234 then raise exception '2: no fijó'; end if;
  h0 := (select md5(string_agg(concat_ws(',', e.steam_id, e.elo, e.peak_elo, round(e.mu::numeric, 6), round(e.sigma::numeric, 6), e.matches), ';' order by e.steam_id)) from player_elo e);
  perform elo_remove_adjustment(adj);
  if (select md5(string_agg(concat_ws(',', e.steam_id, e.elo, e.peak_elo, round(e.mu::numeric, 6), round(e.sigma::numeric, 6), e.matches), ';' order by e.steam_id)) from player_elo e) <> h0 then
    raise exception '2: deshacer recalculó en el momento'; end if;
  if not exists (select 1 from elo_recompute_requests where finished_at is null and 'deshacer un ajuste' = any(reasons)) then
    raise exception '2: deshacer no pidió el recálculo'; end if;
  -- Guardar las reglas con recálculo: lo pide y devuelve 0.
  if (select elo_set_config(base, bonus_max, bonus_factor, elo_floor, start_elo, true, min_pct, full_pct, mult_win_min,
                            mult_win_max, mult_loss_min, mult_loss_max, team_cap, min_delta) from elo_config where id = 1) <> 0 then
    raise exception '2: elo_set_config no devolvió 0'; end if;
  if (select reasons from elo_recompute_requests where finished_at is null) <> array['deshacer un ajuste', 'reglas del ELO'] then
    raise exception '2: motivos %', (select reasons from elo_recompute_requests where finished_at is null); end if;
  raise notice '2 ok';

  -- 3. La tarea: toma el pedido, recalcula y deja el ELO igual que el recálculo directo.
  id1 := elo_recompute_take();
  if id1 is null or (select started_at from elo_recompute_requests where id = id1) is null then raise exception '3: no lo tomó'; end if;
  if elo_recompute_take() is not null then raise exception '3: tomó otro con uno corriendo'; end if;
  res := elo_recompute_run(id1);
  if not (res ->> 'ok')::boolean or (res ->> 'matches')::int < 1 then raise exception '3: run %', res; end if;
  if (select finished_at is null or duration_ms is null or matches is null from elo_recompute_requests where id = id1) then
    raise exception '3: no anotó el resultado'; end if;
  h1 := (select md5(string_agg(concat_ws(',', e.steam_id, e.elo, e.peak_elo, round(e.mu::numeric, 6), round(e.sigma::numeric, 6), e.matches), ';' order by e.steam_id)) from player_elo e);
  perform elo_recompute_all();
  h2 := (select md5(string_agg(concat_ws(',', e.steam_id, e.elo, e.peak_elo, round(e.mu::numeric, 6), round(e.sigma::numeric, 6), e.matches), ';' order by e.steam_id)) from player_elo e);
  if h1 <> h2 then raise exception '3: el ELO de la tarea no es el del recálculo directo'; end if;
  if (select elo from player_elo where steam_id = st) = 1234 then raise exception '3: quedó el "Fijar en" deshecho'; end if;
  if elo_recompute_take() is not null then raise exception '3: tomó algo sin pedidos'; end if;
  if (elo_recompute_run(id1) ->> 'skipped')::boolean is distinct from true then raise exception '3: corrió uno terminado'; end if;
  if (select extract(epoch from finished_at - started_at) * 1000 < duration_ms * 0.9 from elo_recompute_requests
       where finished_at is not null order by id desc limit 1) then raise exception '3: finished_at no es la hora de fin'; end if;
  raise notice '3 ok (% mixes en % ms)', res ->> 'matches', res ->> 'duration_ms';

  -- 4. Si falla: el error queda anotado, el pedido vuelve a pendiente y al tercer fallo se avisa a los admins.
  alter function public.elo_recompute_all() rename to elo_recompute_all_prueba;
  execute 'create function public.elo_recompute_all() returns integer language plpgsql as $f$
           begin raise exception ''falla de prueba''; end $f$';
  perform elo_recompute_request('prueba de fallo');
  for i in 1 .. 3 loop
    id1 := elo_recompute_take();
    res := elo_recompute_run(id1);
    if (res ->> 'ok')::boolean or res ->> 'error' <> 'falla de prueba' then raise exception '4: vuelta % %', i, res; end if;
  end loop;
  if (select attempts from elo_recompute_requests where id = id1) <> 3
     or (select started_at from elo_recompute_requests where id = id1) is not null then raise exception '4: intentos'; end if;
  if (select count(*) from notifications where type = 'admin_elo_recompute_failed' and data ->> 'request_id' = id1::text)
     <> (select count(*) from unnest(notify_admin_ids()) u where exists (select 1 from profiles where id = u) and notification_wants(u, 'admin_elo_recompute_failed')) then
    raise exception '4: aviso a los admins'; end if;
  if (select category from notifications where type = 'admin_elo_recompute_failed' limit 1) is distinct from 'admin' then
    raise exception '4: categoría del aviso'; end if;
  drop function public.elo_recompute_all();
  alter function public.elo_recompute_all_prueba() rename to elo_recompute_all;
  -- Uno que quedó empezado hace más de 15 minutos (un corte del statement_timeout) se vuelve a tomar.
  update elo_recompute_requests set started_at = now() - interval '20 minutes', attempts = 0 where id = id1;
  if elo_recompute_take() is distinct from id1 then raise exception '4: no retomó el cortado'; end if;
  if (select attempts from elo_recompute_requests where id = id1) <> 1 then raise exception '4: el corte no contó'; end if;
  -- Un corte que llega al tercer intento también avisa (el statement_timeout no lo atrapa el exception de run).
  delete from notifications where type = 'admin_elo_recompute_failed';
  update elo_recompute_requests set started_at = now() - interval '20 minutes', attempts = 2 where id = id1;
  if elo_recompute_take() is distinct from id1 then raise exception '4: no retomó el cortado (2)'; end if;
  if not exists (select 1 from notifications where type = 'admin_elo_recompute_failed' and data ->> 'request_id' = id1::text
                 and data ->> 'error' like 'Se cortó sin terminar%') then raise exception '4: el corte no avisó'; end if;
  raise notice '4 ok';

  -- 5. Permisos: la web no puede pedir, tomar ni correr, y el estado es solo del admin.
  if has_function_privilege('authenticated', 'public.elo_recompute_request(text)', 'execute')
     or has_function_privilege('authenticated', 'public.elo_recompute_take()', 'execute')
     or has_function_privilege('authenticated', 'public.elo_recompute_run(bigint)', 'execute')
     or has_function_privilege('anon', 'public.elo_recompute_run(bigint)', 'execute') then
    raise exception '5: permisos de la web'; end if;
  if exists (select 1 from pg_roles where rolname = 'elo_worker')
     and not has_function_privilege('elo_worker', 'public.elo_recompute_run(bigint)', 'execute') then
    raise exception '5: elo_worker sin permiso'; end if;
  begin
    perform elo_recompute_status();
    raise exception '5: el estado sin sesión';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claims', json_build_object('sub', (select id from profiles where role = 'admin' limit 1), 'role', 'authenticated')::text, true);
  if (elo_recompute_status() ->> 'state') <> 'running' then raise exception '5: estado %', elo_recompute_status(); end if;
  raise notice '5 ok';
end $$;

rollback;
