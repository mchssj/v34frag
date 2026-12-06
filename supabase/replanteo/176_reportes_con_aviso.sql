-- Replanteo 176: reportes de jugadores desde cualquier partida, con aviso al staff
-- (plan docs/bitacora/2026-12-05-reportes-con-aviso, aprobado por Daniel el 2026-12-05).
--   1. mm_reports.match_id: un reporte desde la página de una partida (matchmaking, mix, PCW o torneo).
--   2. match_report_state y mm_report_match: quién jugó la partida y hasta 72 h después de que terminó.
--   3. Los reportes de jugadores los ven y resuelven moderadores y admins (deshace el punto 1 del 68).
--   4. notify_support_ids(): soporte, moderadores y admins.
--   5. Avisos admin_player_report, admin_comment_report, admin_tierlist_report y admin_media_report: uno por cosa
--      reportada; se resuelve cuando no queda ningún reporte abierto de esa cosa.
-- No depende de la 173 ni de la 175. Inversa: docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/176_reportes_con_aviso.sql.
begin;

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'mm_reports' and column_name = 'match_id') then
    raise exception 'replanteo 176: mm_reports.match_id ya existe (¿ya se aplicó?)';
  end if;
end $$;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := pg_get_functiondef(fn); i int; a text; b text;
begin
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then
      raise exception 'replanteo 176: en % no se encontró: %', fn, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

-- 1. Reportes desde una partida ----------------------------------------------------------------------------------------
alter table public.mm_reports add column match_id uuid references public.matches(id) on delete cascade;
comment on column public.mm_reports.match_id is 'Partida desde la que se reportó (replanteo 176). Si salió de una sala, también va lobby_id.';
alter table public.mm_reports drop constraint mm_reports_sala_o_mensaje;
alter table public.mm_reports add constraint mm_reports_origen check (lobby_id is not null or message is not null or match_id is not null);
-- Uno por partida, reportador y reportado (los del chat tienen match_id nulo y no chocan). También sirve al cascade.
alter table public.mm_reports add constraint mm_reports_match_unico unique (match_id, reporter_id, reported_id);
create index mm_reports_reporter_dia on public.mm_reports (reporter_id, created_at);
create index mm_reports_pendientes on public.mm_reports (reported_id) where status = 'pending';

-- 2. Quién puede reportar en una partida --------------------------------------------------------------------------------
-- La partida y sus juegos vinculados (una serie de torneo o PCW tiene las stats en sus mixes).
-- null si quien consulta no la jugó, si no terminó o si pasaron 72 h.
create function public.match_report_state(p_match uuid) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare
  v_me uuid := (select id from players where user_id = auth.uid());
  v_until timestamptz;
begin
  if v_me is null then return null; end if;
  select max(coalesce(played_at, starts_at)) + interval '72 hours' into v_until
    from matches where (id = p_match or parent_match_id = p_match) and status = 'finished';
  if v_until is null or v_until < now() then return null; end if;
  if not exists (select 1 from match_player_stats s join matches m on m.id = s.match_id
                  where (m.id = p_match or m.parent_match_id = p_match) and s.player_id = v_me) then
    return null;
  end if;
  return jsonb_build_object(
    'until', v_until,
    'targets', (select coalesce(jsonb_agg(distinct p.id), '[]') from match_player_stats s
                  join matches m on m.id = s.match_id join players p on p.id = s.player_id
                 where (m.id = p_match or m.parent_match_id = p_match) and p.user_id is not null and p.id <> v_me),
    'done', (select coalesce(jsonb_agg(distinct p.id), '[]') from mm_reports r join players p on p.user_id = r.reported_id
              where r.reporter_id = auth.uid()
                and (r.match_id = p_match or r.lobby_id in (select id from mm_lobbies where match_id = p_match
                                                             or match_id = (select parent_match_id from matches where id = p_match)))));
end $$;
comment on function public.match_report_state(uuid) is
  'Para la página de una partida: hasta cuándo se puede reportar, a quiénes (fichas con cuenta) y a quiénes ya reportó quien consulta (replanteo 176)';

create function public.mm_report_match(p_match uuid, p_player uuid, p_reason text, p_note text default null) returns void
  language plpgsql security definer set search_path = public as $$
declare
  v_state jsonb := match_report_state(p_match);
  v_user uuid := (select user_id from players where id = p_player);
begin
  if v_state is null then
    raise exception 'Solo se reporta a alguien con quien jugaste esa partida, hasta 72 h después de que terminó';
  end if;
  if not (v_state -> 'targets') ? p_player::text then
    raise exception 'Ese jugador no jugó esa partida o no tiene cuenta en la web';
  end if;
  if (select count(*) from mm_reports where reporter_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Llegaste al límite de 20 reportes por día';
  end if;
  -- Si la partida salió de una sala del matchmaking (la sala apunta a la serie mm, padre del mapa jugado), va con
  -- esa sala: no se reporta dos veces lo mismo.
  insert into mm_reports (lobby_id, match_id, reporter_id, reported_id, reason, note)
  values ((select id from mm_lobbies where match_id = p_match or match_id = (select parent_match_id from matches where id = p_match) limit 1), p_match, auth.uid(), v_user, p_reason, nullif(trim(p_note), ''));
exception when unique_violation then
  raise exception 'Ya reportaste a ese jugador en esta partida';
end $$;
revoke execute on function public.match_report_state(uuid) from public, anon;
revoke execute on function public.mm_report_match(uuid, uuid, text, text) from public, anon;
grant execute on function public.match_report_state(uuid) to authenticated;
grant execute on function public.mm_report_match(uuid, uuid, text, text) to authenticated;

-- 3. Moderadores y admins ven y resuelven los reportes de jugadores (antes, solo admin: replanteo 68) -------------------
select pg_temp.reemplazar('public.mm_admin_resolve_report(uuid,text,integer)', array[
  ['if not is_admin() then raise exception ''Solo un admin puede resolver reportes'' using errcode = ''42501''; end if;',
   'if not is_moderator() then raise exception ''Solo moderadores y admins'' using errcode = ''42501''; end if; -- (replanteo 176)']
]);
select pg_temp.reemplazar('public.mm_admin_lists(text,text)', array[
  ['if p_what = ''reports'' and not is_admin() then raise exception ''Solo un admin ve los reportes'' using errcode = ''42501''; end if;
  ', ''],
  ['''reported_user_id'', r.reported_id)',
   '''reported_user_id'', r.reported_id,
        ''match_id'', coalesce(r.match_id, (select match_id from mm_lobbies where id = r.lobby_id)),
        ''match_kind'', (select kind from matches where id = coalesce(r.match_id, (select match_id from mm_lobbies where id = r.lobby_id))))'] -- (replanteo 176)
]);

-- 4. Destinatarios del soporte -----------------------------------------------------------------------------------------
create function public.notify_support_ids() returns uuid[]
  language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(id), '{}') from profiles where role in ('admin', 'moderator', 'support') $$;
revoke all on function public.notify_support_ids() from public, anon, authenticated;

-- 5. Avisos ------------------------------------------------------------------------------------------------------------
select pg_temp.reemplazar('public.notification_category(text)', array[
  ['    when p_type in (''friend_request'', ''friend_accepted'') then ''friends'' -- (replanteo 85)',
   '    when p_type in (''admin_player_report'', ''admin_comment_report'', ''admin_tierlist_report'', ''admin_media_report'') then ''admin'' -- (replanteo 176)
    when p_type in (''friend_request'', ''friend_accepted'') then ''friends'' -- (replanteo 85)']
]);

-- Un aviso por cosa reportada: se manda con el primer reporte abierto y se resuelve al cerrar el último.
create function public.tg_reports_notify() returns trigger
  language plpgsql security definer set search_path = public as $$
declare v_type text; v_ref text; v_to uuid[]; v_data jsonb; v_open boolean;
begin
  if tg_op = 'UPDATE' and old.status is not distinct from new.status then return null; end if;
  if tg_table_name = 'mm_reports' then
    v_type := 'admin_player_report'; v_ref := v_type || ':' || new.reported_id; v_to := notify_staff_ids();
  elsif tg_table_name = 'profile_comment_reports' then
    v_type := 'admin_comment_report'; v_ref := v_type || ':' || new.comment_id; v_to := notify_support_ids();
  elsif tg_table_name = 'tierlist_reports' then
    v_type := 'admin_tierlist_report'; v_ref := v_type || ':' || coalesce(new.comment_id, new.tierlist_id, new.id); v_to := notify_support_ids();
  else
    v_type := 'admin_media_report'; v_ref := v_type || ':' || md5(new.url); v_to := notify_support_ids();
  end if;
  -- Dos reportes (o dos resoluciones) a la vez de la misma cosa no ven lo del otro sin esto.
  perform pg_advisory_xact_lock(hashtext(v_ref));
  if tg_table_name = 'mm_reports' then
    v_open := exists (select 1 from mm_reports where reported_id = new.reported_id and status = 'pending');
    v_data := jsonb_build_object('player', (select player_ref(id) from players where user_id = new.reported_id), 'reason', new.reason,
                                 'match_id', coalesce(new.match_id, (select match_id from mm_lobbies where id = new.lobby_id)));
  elsif tg_table_name = 'profile_comment_reports' then
    v_open := exists (select 1 from profile_comment_reports where comment_id = new.comment_id and status = 'open');
    v_data := jsonb_build_object('reason', new.reason,
                                 'author', (select player_ref(p.id) from profile_comments c join players p on p.user_id = c.author where c.id = new.comment_id));
  elsif tg_table_name = 'tierlist_reports' then
    v_open := exists (select 1 from tierlist_reports where status = 'open'
                       and coalesce(comment_id, tierlist_id, id) = coalesce(new.comment_id, new.tierlist_id, new.id));
    v_data := jsonb_build_object('reason', new.reason, 'target', new.target, 'author', player_ref(new.author));
  else
    v_open := exists (select 1 from profile_media_reports where url = new.url and status = 'open');
    v_data := jsonb_build_object('reason', new.reason, 'kind', new.kind,
                                 'player', (select player_ref(id) from players where user_id = new.target));
  end if;
  if not v_open then
    perform notifications_resolve(v_ref, 'accepted');
  elsif not exists (select 1 from notifications where ref = v_ref and resolution is null) then
    perform notify(v_to, v_type, v_data, v_ref);
  end if;
  return null;
end $$;
revoke all on function public.tg_reports_notify() from public, anon, authenticated;

create trigger mm_reports_notify after insert or update of status on public.mm_reports
  for each row execute function public.tg_reports_notify();
create trigger profile_comment_reports_notify after insert or update of status on public.profile_comment_reports
  for each row execute function public.tg_reports_notify();
create trigger tierlist_reports_notify after insert or update of status on public.tierlist_reports
  for each row execute function public.tg_reports_notify();
create trigger profile_media_reports_notify after insert or update of status on public.profile_media_reports
  for each row execute function public.tg_reports_notify();

notify pgrst, 'reload schema';

commit;
