-- Inversa del replanteo 171. Vuelve ac_admin_sessions a la de la 157 (sin búsqueda, devuelve la lista sola).
-- Va junto con la API y la web anteriores.
begin;

do $$
begin
  if to_regprocedure('public.ac_admin_sessions(text,text,integer,integer)') is null then
    raise exception 'reversa 171: ya revertido';
  end if;
end $$;

drop function public.ac_admin_sessions(text, text, integer, integer);

-- Como en la 157.
create function public.ac_admin_sessions(p_status text default null, p_limit integer default 50, p_offset integer default 0) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if not ac_can_review() then raise exception 'Solo un admin puede ver las sesiones' using errcode = '42501'; end if;
  insert into ac_admin_actions (actor, action, detail) values (auth.uid(), 'sessions_read', jsonb_build_object('status', p_status, 'offset', p_offset));
  select coalesce(jsonb_agg(x), '[]') into v from (
    select s.id, s.player_id, p.nick, s.steam_id, s.server_id, g.name as server_name, s.match_uid, s.status,
           s.started_at, s.last_contact_at, s.ended_at, s.end_reason,
           (select count(*) from ac_flags f where f.session_id = s.id and f.reviewed_at is null) as open_flags,
           (select max(f.severity) from ac_flags f where f.session_id = s.id and f.reviewed_at is null) as max_severity
      from ac_sessions s
      join players p on p.id = s.player_id
      join game_servers g on g.id = s.server_id
     where p_status is null or s.status = p_status
     order by s.started_at desc
     limit least(greatest(coalesce(p_limit, 50), 1), 100) offset greatest(coalesce(p_offset, 0), 0)) x;
  return v;
end $$;

revoke all on function public.ac_admin_sessions(text, integer, integer) from public, anon;
grant execute on function public.ac_admin_sessions(text, integer, integer) to authenticated;

notify pgrst, 'reload schema';

commit;
