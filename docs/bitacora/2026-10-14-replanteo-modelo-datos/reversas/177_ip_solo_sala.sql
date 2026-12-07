-- Inversa del replanteo 177 (la dirección de los servidores solo para la sala y el staff).
begin;

create or replace view public.game_servers_public as
  select id, name, connect_address, mode, region, tv_port, listed
    from game_servers
   where active and (license_expires_at is null or license_expires_at > now());

do $$
declare d text := pg_get_viewdef('public.mix_list'::regclass);
begin
  -- Postgres imprime el CASE en varias líneas: se busca con espacios flexibles.
  d := regexp_replace(d, 'CASE\s+WHEN can_watch_tv\(\) THEN (NULLIF\(split_part\(g\.connect_address, ''\:''::text, 1\), ''''::text\))\s+ELSE NULL::text\s+END AS tv_host', '\1 AS tv_host');
  d := regexp_replace(d, 'CASE\s+WHEN can_watch_tv\(\) THEN g\.tv_port\s+ELSE NULL::integer\s+END AS tv_port', 'g.tv_port');
  if position('can_watch_tv' in d) > 0 then raise exception 'inversa 177: mix_list no quedó como antes'; end if;
  execute 'create or replace view public.mix_list as ' || d;
end $$;

create or replace function public.match_can_connect(p_match uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
       is_moderator()
    or exists (select 1 from matches m where m.id = p_match and m.event_id is not null and can_manage_event(m.event_id))
    or exists (select 1 from hud_streamers h where h.user_id = auth.uid() and h.revoked_at is null)
    or match_my_side(p_match) > 0) $$;

drop trigger matches_sin_server_ip on public.matches;
drop function public.tg_matches_sin_server_ip();
alter table public.matches disable trigger user;
update public.matches m set server_ip = r.server_ip from public.matches_server_ip_respaldo r where r.match_id = m.id;
alter table public.matches enable trigger user;
drop table public.matches_server_ip_respaldo;

drop function public.can_see_match_server(uuid);
drop function public.can_watch_tv();

commit;
