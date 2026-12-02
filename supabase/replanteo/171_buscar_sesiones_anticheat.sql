-- 171: buscar y paginar las sesiones del anticheat (bitácora docs/bitacora/2026-12-02-buscar-sesiones-anticheat/).
--
-- ac_admin_sessions suma p_q (parte del nick o el SteamID exacto) y devuelve { items, total } para paginar.
-- Cambia la firma y la forma de la respuesta: va junto con la API y la web.
-- Inversa: docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/171_buscar_sesiones_anticheat.sql.
begin;

do $$
begin
  if to_regprocedure('public.ac_admin_sessions(text,integer,integer)') is null then
    raise exception 'replanteo 171: falta ac_admin_sessions(text,integer,integer) (ya aplicado o falta el 157)';
  end if;
end $$;

drop function public.ac_admin_sessions(text, integer, integer);

-- Como en la 157, con el filtro p_q y el total con los filtros aplicados.
create function public.ac_admin_sessions(p_status text default null, p_q text default null,
                                         p_limit integer default 50, p_offset integer default 0) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare v_q text := nullif(btrim(coalesce(p_q, '')), ''); v jsonb;
begin
  if not ac_can_review() then raise exception 'Solo un admin puede ver las sesiones' using errcode = '42501'; end if;
  insert into ac_admin_actions (actor, action, detail)
  values (auth.uid(), 'sessions_read', jsonb_build_object('status', p_status, 'q', v_q, 'offset', p_offset));
  with r as (
    select s.id, s.player_id, p.nick, s.steam_id, s.server_id, g.name as server_name, s.match_uid, s.status,
           s.started_at, s.last_contact_at, s.ended_at, s.end_reason
      from ac_sessions s
      join players p on p.id = s.player_id
      join game_servers g on g.id = s.server_id
     where (p_status is null or s.status = p_status)
       and (v_q is null or p.nick ilike '%' || v_q || '%' or s.steam_id = v_q))
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(x) from (
        select r.*,
               (select count(*) from ac_flags f where f.session_id = r.id and f.reviewed_at is null) as open_flags,
               (select max(f.severity) from ac_flags f where f.session_id = r.id and f.reviewed_at is null) as max_severity
          from r
         order by r.started_at desc, r.id
         limit least(greatest(coalesce(p_limit, 50), 1), 100) offset greatest(coalesce(p_offset, 0), 0)) x), '[]'::jsonb),
    'total', (select count(*) from r)) into v;
  return v;
end $$;

revoke all on function public.ac_admin_sessions(text, text, integer, integer) from public, anon;
grant execute on function public.ac_admin_sessions(text, text, integer, integer) to authenticated;

notify pgrst, 'reload schema';

commit;
