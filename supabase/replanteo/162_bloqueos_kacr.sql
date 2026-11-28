-- Replanteo 162: los bloqueos de KACR por reconexión (plan docs/bitacora/2026-11-28-desbloqueo-kacr).
-- KACR banea la IP 1 minuto en el motor (addip) si vuelve a conectar antes de 15 s. El reporter 2.13.0 los anota acá, y
-- soporte, moderadores y admins los levantan desde la web o con !desbloquear. Mientras el servidor tiene uno vigente,
-- pregunta cada 5 s (csstv_conn_block_poll) y hace removeip de lo levantado.
begin;

do $$
begin
  if to_regprocedure('public.is_support()') is null then raise exception 'replanteo 162: falta el 117'; end if;
  if to_regprocedure('public.csstv_ban_list_clean(text, int)') is null then raise exception 'replanteo 162: falta el 154'; end if;
  if to_regclass('public.conn_blocks') is not null then raise exception 'replanteo 162: ya se aplicó'; end if;
  if current_user not in ('postgres', 'supabase_admin') then raise exception 'replanteo 162: correr como postgres o supabase_admin'; end if;
end $$;
do $$ begin if current_user = 'supabase_admin' then execute 'set local role postgres'; end if; end $$;

create table public.conn_blocks (
  id             uuid primary key default gen_random_uuid(),
  server_id      uuid not null references public.game_servers(id) on delete cascade,
  ip             inet not null,
  nick           text,
  steam_id       text,                -- SteamID64, si el jugador ya lo tenía validado
  blocked_at     timestamptz not null default now(),
  expires_at     timestamptz not null,
  lifted_at      timestamptz,
  lifted_by      uuid references public.profiles(id) on delete set null,
  lifted_by_name text,
  lifted_via     text check (lifted_via in ('web', 'server')),
  applied_at     timestamptz,         -- el servidor ya hizo removeip
  constraint conn_blocks_lift check ((lifted_at is null) = (lifted_via is null))
);
comment on table public.conn_blocks is 'Bloqueos de KACR por reconexión rápida (1 minuto, en el motor). Se borran a los 30 días (replanteo 162)';
create index conn_blocks_server_pending on public.conn_blocks (server_id) where lifted_at is not null and applied_at is null;
create index conn_blocks_server_expires on public.conn_blocks (server_id, expires_at);
create index conn_blocks_blocked_at on public.conn_blocks (blocked_at desc);
alter table public.conn_blocks enable row level security;
revoke all on table public.conn_blocks from anon, authenticated;

-- Lo que levanta el soporte queda en su actividad: se suma conn_block_lift a la lista que tenga la base, sin pisarla.
do $$
declare v text;
begin
  select pg_get_constraintdef(oid) into v from pg_constraint
   where conrelid = 'public.support_actions'::regclass and conname = 'support_actions_action_check';
  if v is null or strpos(v, 'ARRAY[') = 0 then raise exception 'replanteo 162: no encuentro support_actions_action_check'; end if;
  execute 'alter table public.support_actions drop constraint support_actions_action_check';
  execute 'alter table public.support_actions add constraint support_actions_action_check '
          || replace(v, 'ARRAY[', 'ARRAY[''conn_block_lift''::text, ');
end $$;

-- La cuenta de la web (rol soporte o más) de un SteamID del juego, o null.
create function public.conn_block_staff(p_steam text) returns table (user_id uuid, name text)
  language sql stable security definer set search_path = public as $$
  select pr.id, coalesce(pr.tag, pl.nick)
    from players pl
    join profiles pr on pr.id = pl.user_id
   where pl.id = steam_owner(csstv_steam64(p_steam))
     and pr.role in ('support', 'moderator', 'admin')
$$;

-- ---------- Del plugin (token del servidor) ----------

create function public.csstv_conn_block_add(p_token text, p_ip text, p_nick text, p_steam text, p_minutes int) returns uuid
  language plpgsql security definer set search_path = public as $$
declare v_server uuid; v_ip inet; v_id uuid; v_until timestamptz;
begin
  v_server := csstv_auth(p_token);
  begin
    v_ip := host(p_ip::inet)::inet;
  exception when others then
    raise exception 'IP inválida' using errcode = 'P0001';
  end;
  v_until := now() + make_interval(mins => least(greatest(coalesce(p_minutes, 1), 1), 60));
  delete from conn_blocks where blocked_at < now() - interval '30 days';
  -- Si ya tiene uno vigente en este servidor, se extiende.
  update conn_blocks set expires_at = greatest(expires_at, v_until), blocked_at = now(),
                         nick = coalesce(nullif(left(btrim(p_nick), 64), ''), nick),
                         steam_id = coalesce(csstv_steam64(nullif(p_steam, '')), steam_id)
   where server_id = v_server and ip = v_ip and lifted_at is null and expires_at > now()
  returning id into v_id;
  if v_id is null then
    insert into conn_blocks(server_id, ip, nick, steam_id, expires_at)
    values (v_server, v_ip, nullif(left(btrim(coalesce(p_nick, '')), 64), ''), csstv_steam64(nullif(p_steam, '')), v_until)
    returning id into v_id;
  end if;
  return v_id;
end $$;

-- Las IPs levantadas que este servidor todavía no sacó del motor, separadas por ';'. Quedan marcadas como aplicadas.
create function public.csstv_conn_block_poll(p_token text) returns text
  language plpgsql security definer set search_path = public as $$
declare v_server uuid; v text;
begin
  v_server := csstv_auth(p_token);
  with u as (
    update conn_blocks set applied_at = now()
     where server_id = v_server and lifted_at is not null and applied_at is null
    returning ip
  )
  select coalesce(string_agg(distinct host(ip), ';'), '') into v from u;
  return v;
end $$;

-- Los vigentes de todos los servidores, para !desbloquear: id|servidor|nick|vence (unix), los más nuevos primero.
-- Solo si el SteamID es de una cuenta con rol soporte, moderador o admin.
create function public.csstv_conn_block_list(p_token text, p_steam text) returns text
  language plpgsql security definer set search_path = public as $$
declare v text;
begin
  perform csstv_auth(p_token);
  if not exists (select 1 from conn_block_staff(p_steam)) then
    raise exception 'Solo soporte, moderadores y admins' using errcode = '42501';
  end if;
  select coalesce(string_agg(r, ';' order by blocked_at desc), '') into v
    from (select b.blocked_at,
                 b.id || '|' || csstv_ban_list_clean(coalesce(s.internal_name, s.name), 24)
                 || '|' || csstv_ban_list_clean(coalesce(b.nick, '?'), 32)
                 || '|' || extract(epoch from b.expires_at)::bigint as r
            from conn_blocks b
            join game_servers s on s.id = b.server_id
           where b.lifted_at is null and b.expires_at > now()
           order by b.blocked_at desc
           limit 20) x;
  return v;
end $$;

-- Levanta un bloqueo desde el juego. Devuelve la IP si es de este mismo servidor (el plugin hace removeip en el acto y
-- queda aplicado) o '' si es de otro (lo toma su poll).
create function public.csstv_conn_block_lift(p_token text, p_steam text, p_id uuid) returns text
  language plpgsql security definer set search_path = public as $$
declare v_server uuid; v_staff record; b conn_blocks;
begin
  v_server := csstv_auth(p_token);
  select * into v_staff from conn_block_staff(p_steam) limit 1;
  if v_staff.user_id is null then raise exception 'Solo soporte, moderadores y admins' using errcode = '42501'; end if;
  update conn_blocks set lifted_at = now(), lifted_by = v_staff.user_id, lifted_by_name = left(v_staff.name, 64),
                         lifted_via = 'server', applied_at = case when server_id = v_server then now() end
   where id = p_id and lifted_at is null and expires_at > now()
  returning * into b;
  if b.id is null then raise exception 'Ese bloqueo ya no está vigente' using errcode = 'P0002'; end if;
  if exists (select 1 from profiles where id = v_staff.user_id and role = 'support') then
    insert into support_actions(actor_id, action, target)
    values (v_staff.user_id, 'conn_block_lift', jsonb_build_object('conn_block_id', b.id, 'nick', b.nick, 'via', 'server'));
  end if;
  return case when b.server_id = v_server then host(b.ip) else '' end;
end $$;

-- ---------- De la web (soporte, moderadores y admins) ----------

-- Todos los bloqueos de los últimos 30 días. La API filtra, ordena y pagina sobre el resultado. El soporte ve la IP
-- enmascarada (181.21.x.x); moderadores y admins, entera.
create function public.admin_conn_blocks()
  returns table (id uuid, server_id uuid, server_name text, ip text, nick text, steam_id text, blocked_at timestamptz,
                 expires_at timestamptz, lifted_at timestamptz, lifted_by_name text, lifted_via text, status text, search text)
  language plpgsql stable security definer set search_path = public as $$
declare v_full boolean;
begin
  if not coalesce(is_support(), false) then raise exception 'Solo soporte, moderadores y admins' using errcode = '42501'; end if;
  v_full := coalesce(is_moderator(), false);
  return query
    select x.id, x.server_id, x.server_name, x.shown, x.nick, x.steam_id, x.blocked_at, x.expires_at, x.lifted_at,
           x.lifted_by_name, x.lifted_via, x.status,
           lower(coalesce(x.nick, '') || ' ' || x.shown || ' ' || coalesce(x.steam_id, ''))
      from (select b.*, coalesce(s.internal_name, s.name) as server_name,
                   case when v_full or family(b.ip) <> 4 then host(b.ip)
                        else split_part(host(b.ip), '.', 1) || '.' || split_part(host(b.ip), '.', 2) || '.x.x' end as shown,
                   case when b.lifted_at is not null then 'lifted' when b.expires_at > now() then 'active' else 'expired' end as status
              from conn_blocks b
              join game_servers s on s.id = b.server_id
             where b.blocked_at > now() - interval '30 days') x;
end $$;

create function public.conn_block_lift(p_id uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare b conn_blocks; v_name text;
begin
  if not coalesce(is_support(), false) then raise exception 'Solo soporte, moderadores y admins' using errcode = '42501'; end if;
  select coalesce(pr.tag, (select pl.nick from players pl where pl.user_id = pr.id limit 1)) into v_name
    from profiles pr where pr.id = auth.uid();
  update conn_blocks set lifted_at = now(), lifted_by = auth.uid(), lifted_by_name = left(v_name, 64), lifted_via = 'web'
   where id = p_id and lifted_at is null and expires_at > now()
  returning * into b;
  if b.id is null then
    if exists (select 1 from conn_blocks where id = p_id) then
      raise exception 'Ese bloqueo ya no está vigente' using errcode = 'P0001';
    end if;
    raise exception 'No existe ese bloqueo' using errcode = 'P0002';
  end if;
  perform support_log('conn_block_lift', jsonb_build_object('conn_block_id', b.id, 'nick', b.nick, 'via', 'web'));
end $$;

revoke all on function public.conn_block_staff(text) from public, anon, authenticated;
revoke all on function public.csstv_conn_block_add(text, text, text, text, int), public.csstv_conn_block_poll(text),
  public.csstv_conn_block_list(text, text), public.csstv_conn_block_lift(text, text, uuid) from public;
-- Las del plugin, como las demás csstv_*: con la clave anon y el token del servidor (csstv_auth).
grant execute on function public.csstv_conn_block_add(text, text, text, text, int), public.csstv_conn_block_poll(text),
  public.csstv_conn_block_list(text, text), public.csstv_conn_block_lift(text, text, uuid) to anon, authenticated, service_role;
revoke all on function public.admin_conn_blocks(), public.conn_block_lift(uuid) from public, anon;
grant execute on function public.admin_conn_blocks(), public.conn_block_lift(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
