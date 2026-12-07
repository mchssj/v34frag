-- Replanteo 177: la dirección de los servidores solo para la sala y el staff
-- (plan docs/bitacora/2026-12-06-ip-solo-sala, aprobado por Daniel el 2026-12-06).
--   1. can_watch_tv(): soporte, moderador, admin o streamer activo (el SourceTV usa la IP del servidor).
--   2. can_see_match_server(p_match): moderador o admin, un plantel de la partida o, en un mix, quien lo jugó.
--   3. game_servers_public: connect_address y tv_port solo para moderador, admin o service_role (la API).
--   4. mix_list: tv_host y tv_port solo con can_watch_tv().
--   5. match_can_connect (la conexión de match_booking): planteles, moderador y admin; ya no el organizador ni
--      los streamers.
--   6. matches.server_ip: respaldo en matches_server_ip_respaldo (solo postgres), se vacía y un trigger lo deja
--      siempre en null (era una copia de connect_address y se leía por REST sin sesión).
-- Sin cambio de firma. Va después de la 176. Inversa:
-- docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/177_ip_solo_sala.sql.
begin;

do $$
begin
  if to_regclass('public.matches_server_ip_respaldo') is not null then
    raise exception 'replanteo 177: matches_server_ip_respaldo ya existe (¿ya se aplicó?)';
  end if;
end $$;

-- 1 y 2. Quién ve qué ---------------------------------------------------------------------------------------------------
create function public.can_watch_tv() returns boolean
  language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
       is_support()
    or exists (select 1 from hud_streamers h where h.user_id = auth.uid() and h.revoked_at is null)) $$;
comment on function public.can_watch_tv() is
  'Puede ver el SourceTV ("Ver en TV"): soporte, moderador, admin o streamer activo (replanteo 177).';

create function public.can_see_match_server(p_match uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
       is_moderator()
    or match_my_side(p_match) > 0
    or exists (select 1 from match_player_stats s join players p on p.id = s.player_id
                where s.match_id = p_match and p.user_id = auth.uid())
    or exists (select 1 from mm_lobbies l join mm_lobby_players lp on lp.lobby_id = l.id
                where lp.user_id = auth.uid()
                  and (l.match_id = p_match or l.match_id = (select parent_match_id from matches where id = p_match)))) $$;
comment on function public.can_see_match_server(uuid) is
  'Puede ver la dirección del servidor de una partida: moderador, admin o quien la juega (replanteo 177).';

revoke execute on function public.can_watch_tv() from public;
revoke execute on function public.can_see_match_server(uuid) from public;
grant execute on function public.can_watch_tv() to anon, authenticated, service_role;
grant execute on function public.can_see_match_server(uuid) to anon, authenticated, service_role;

-- 3. game_servers_public ------------------------------------------------------------------------------------------------
create or replace view public.game_servers_public as
  select id, name,
         case when auth.role() = 'service_role' or is_moderator() then connect_address end as connect_address,
         mode, region,
         case when auth.role() = 'service_role' or is_moderator() then tv_port end as tv_port,
         listed
    from game_servers
   where active and (license_expires_at is null or license_expires_at > now());
comment on view public.game_servers_public is
  'Servidores activos con licencia vigente. La dirección y el tv_port solo para moderador, admin o la API (replanteo 177).';

-- 4. mix_list -----------------------------------------------------------------------------------------------------------
do $$
declare d text := pg_get_viewdef('public.mix_list'::regclass);
        a text := $a$NULLIF(split_part(g.connect_address, ':'::text, 1), ''::text) AS tv_host$a$;
        b text := 'g.tv_port,';
begin
  if position(a in d) = 0 or position(b in d) = 0 then
    raise exception 'replanteo 177: mix_list no tiene el tv_host o el tv_port esperados';
  end if;
  d := replace(d, a, 'CASE WHEN can_watch_tv() THEN ' || a || ' END AS tv_host');
  d := replace(d, ' AS tv_host END AS tv_host', ' END AS tv_host');
  d := replace(d, b, 'CASE WHEN can_watch_tv() THEN g.tv_port END AS tv_port,');
  execute 'create or replace view public.mix_list as ' || d;
end $$;

-- 5. Conexión de torneos y PCW ------------------------------------------------------------------------------------------
create or replace function public.match_can_connect(p_match uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (is_moderator() or match_my_side(p_match) > 0) $$;
comment on function public.match_can_connect(uuid) is
  'Puede ver la conexión de una partida de torneo o PCW: planteles, moderador y admin (replanteo 177).';

-- 6. matches.server_ip --------------------------------------------------------------------------------------------------
create table public.matches_server_ip_respaldo as
  select id as match_id, server_ip from public.matches where server_ip is not null;
alter table public.matches_server_ip_respaldo enable row level security;
revoke all on public.matches_server_ip_respaldo from anon, authenticated;
comment on table public.matches_server_ip_respaldo is
  'matches.server_ip antes del replanteo 177. Solo postgres: se puede borrar cuando no haga falta.';

alter table public.matches disable trigger user;
update public.matches set server_ip = null where server_ip is not null;
alter table public.matches enable trigger user;

create function public.tg_matches_sin_server_ip() returns trigger language plpgsql as $$
begin
  new.server_ip := null;
  return new;
end $$;
create trigger matches_sin_server_ip before insert or update of server_ip on public.matches
  for each row when (new.server_ip is not null) execute function public.tg_matches_sin_server_ip();
comment on column public.matches.server_ip is
  'Sin uso desde el replanteo 177 (siempre null): la dirección sale de game_servers por server_id.';

commit;
