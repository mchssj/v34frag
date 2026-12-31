-- Inversa de la 207: ac_user_matches como en la 163. No se pierde ningún dato.

begin;
set local lock_timeout = '5s';

create or replace function public.ac_user_matches(p_user uuid) returns integer
  language sql stable security definer set search_path = public as $$
  select coalesce((select po.maps from players p join player_overview po on po.id = p.id where p.user_id = p_user limit 1), 0)::integer $$;

commit;
