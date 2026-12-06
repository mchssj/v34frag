-- Inversa del replanteo 175 (arreglos de la primera tanda de QA, docs/bitacora/2026-12-05-arreglos-qa).
-- Deja las funciones como antes (los fragmentos al revés), las políticas del draft con can_manage_event y borra lo nuevo.
begin;

do $$
begin
  if to_regprocedure('public.draft_manager(uuid)') is null then raise exception 'inversa 175: el replanteo 175 no está aplicado'; end if;
end $$;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := pg_get_functiondef(fn); i int; a text; b text;
begin
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then
      raise exception 'inversa 175: en % no se encontró: %', fn, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

select pg_temp.reemplazar('public.ban_create(uuid,text,text,text,timestamp with time zone)', array[
  [$b$raise exception 'Elige una ficha o un SteamID, uno de los dos'; end if;$b$,
   $a$raise exception 'Elegí una ficha o un SteamID, uno de los dos'; end if;$a$],
  [$b$if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser futuro'; end if;
  -- (replanteo 175) con "Hasta una fecha" un moderador ponía el 9999: un permanente de hecho
  if p_expires > now() + interval '365 days' and not is_admin() then
    raise exception 'Un moderador banea hasta un año: para más, pídeselo a un admin' using errcode = '42501';
  end if;$b$,
   $a$if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser futuro'; end if;$a$],
  [$b$raise exception 'Elige un motivo o escribe una descripción';$b$,
   $a$raise exception 'Elegí un motivo o escribí una descripción';$a$],
  [$b$if p_expires > now() + make_interval(mins => s.support_ban_max_minutes, secs => 30) then   -- (replanteo 175) sin el minuto de más$b$,
   $a$if p_expires > now() + make_interval(mins => s.support_ban_max_minutes + 1) then$a$]
]);

select pg_temp.reemplazar('public.ban_update(uuid,text,text,timestamp with time zone,boolean)', array[
  [$b$raise exception 'Elige un vencimiento o permanente, no los dos'; end if;$b$,
   $a$raise exception 'Elegí un vencimiento o permanente, no los dos'; end if;$a$],
  [$b$if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser futuro'; end if;
  if p_expires > now() + interval '365 days' and not is_admin() then   -- (replanteo 175)
    raise exception 'Un moderador banea hasta un año: para más, pídeselo a un admin' using errcode = '42501';
  end if;$b$,
   $a$if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser futuro'; end if;$a$],
  [$b$raise exception 'Elige un motivo o escribe una descripción';$b$,
   $a$raise exception 'Elegí un motivo o escribí una descripción';$a$],
  [$b$if p_expires > b.created_at + make_interval(mins => v_max, secs => 30) then   -- (replanteo 175)$b$,
   $a$if p_expires > b.created_at + make_interval(mins => v_max + 1) then$a$]
]);

select pg_temp.reemplazar('public.event_unregister(uuid,uuid)', array[
  [$b$if e.team_source = 'draft' and not draft_manager(p_event) then   -- (replanteo 175)$b$,
   $a$if e.team_source = 'draft' and not can_manage_event(p_event) then$a$]
]);

select pg_temp.reemplazar('public.draft_team_count(uuid,integer)', array[
  [$b$  -- (replanteo 175) sin bajar a la potencia de 2: en eliminación, la llave completa con byes.
$b$,
   $a$  if e.template in ('single', 'double') then
    n := 1 << floor(log(2, n))::int;
  end if;
$a$]
]);

select pg_temp.reemplazar('public.draft_configure(uuid,text,integer,timestamp with time zone,integer,integer,integer,integer,timestamp with time zone)', array[
  [$b$  -- (replanteo 175) la hora del draft es futura; '-infinity' la quita (la API lo manda con scheduled_at null)
  if p_scheduled_at is not null and p_scheduled_at <> '-infinity' and p_scheduled_at <= now() then
    raise exception 'La hora del draft tiene que ser en el futuro' using errcode = 'V3901';
  end if;
  if p_signup_closes_at is not null and p_signup_closes_at <= now() then$b$,
   $a$  if p_signup_closes_at is not null and p_signup_closes_at <= now() then$a$],
  [$b$    scheduled_at = case when p_scheduled_at = '-infinity' then null else coalesce(p_scheduled_at, scheduled_at) end,$b$,
   $a$    scheduled_at = coalesce(p_scheduled_at, scheduled_at),$a$],
  [$b$draft_manager(p_event) /* replanteo 175 */$b$,
   $a$can_manage_event(p_event)$a$],
  [$b$  if p_pot_size is not null and p_pot_size is distinct from d.pot_size and st not in ('preparing', 'signup', 'short') then
    raise exception 'El tamaño de los bombos se cambia hasta el cierre de la inscripción' using errcode = 'V3901';
  end if;
  -- (replanteo 175) el máximo de equipos, hasta que aceptan todos los capitanes
  if p_max_teams is not null and p_max_teams is distinct from d.max_teams and st not in ('preparing', 'signup', 'short', 'built', 'captains') then
    raise exception 'El máximo de equipos se cambia hasta que aceptan todos los capitanes' using errcode = 'V3901';
  end if;$b$,
   $a$  if (p_max_teams is not null and p_max_teams is distinct from d.max_teams or p_pot_size is not null and p_pot_size is distinct from d.pot_size)
     and st not in ('preparing', 'signup', 'short') then
    raise exception 'El máximo de equipos y el tamaño de los bombos se cambian hasta el cierre de la inscripción' using errcode = 'V3901';
  end if;$a$],
  [$b$  if st in ('built', 'captains') and p_max_teams is not null and p_max_teams is distinct from d.max_teams then
    perform draft_resize(p_event);   -- (replanteo 175)
  end if;
  perform draft_open(p_event);$b$,
   $a$  perform draft_open(p_event);$a$]
]);

select pg_temp.reemplazar('public.draft_extend_signup(uuid,timestamp with time zone)', array[
  [$b$draft_manager(p_event) /* replanteo 175 */$b$,
   $a$can_manage_event(p_event)$a$],
  [$b$  if not found or d.status not in ('signup', 'short') then
    raise exception '%', case when d.status = 'preparing' then 'La inscripción todavía no está abierta'
                              else 'La inscripción ya cerró' end using errcode = 'V3901';
  end if;$b$,
   $a$  if not found or d.status not in ('signup', 'short') then raise exception 'La inscripción ya cerró' using errcode = 'V3901'; end if;$a$]
]);

select pg_temp.reemplazar('public.match_start(uuid,uuid,integer)', array[
  [$b$if m.id is null then raise exception 'No existe esa partida' using errcode = 'P0002'; end if;$b$,
   $a$if m.id is null then raise exception 'No existe esa partida'; end if;$a$],
  [$b$raise exception 'Un torneo histórico no se juega en el servidor'; end if; -- (replanteo 80)
  if (select approval from events where id = m.event_id) <> 'approved' then   -- (replanteo 175)
    raise exception 'El torneo todavía no está aprobado: sus partidas no se inician' using errcode = 'V3901';
  end if;$b$,
   $a$raise exception 'Un torneo histórico no se juega en el servidor'; end if; -- (replanteo 80)$a$],
  [$b$elige otro o espera a que se libere$b$,
   $a$elegí otro o esperá a que se libere$a$],
  [$b$  if not exists (select 1 from game_servers where id = p_server) then   -- (replanteo 175) decía "ya no está libre"
    raise exception 'No existe ese servidor' using errcode = 'P0002';
  end if;
  if not server_is_free(p_server, 'official') then$b$,
   $a$  if not server_is_free(p_server, 'official') then$a$]
]);

select pg_temp.reemplazar('public.event_create_historic_team(uuid,text,text)', array[
  [$b$  select * into e from events where id = p_event;
  if not found or not event_visible(p_event) then raise exception 'No existe ese torneo' using errcode = 'P0002'; end if;   -- (replanteo 175)$b$,
   $a$  select * into e from events where id = p_event;
  if not found then raise exception 'No existe ese torneo' using errcode = 'P0002'; end if;$a$]
]);

select pg_temp.reemplazar('public.event_resubmit(uuid)', array[
  [$b$  if not found or not event_visible(p_event) then raise exception 'No existe ese torneo' using errcode = 'P0002'; end if;   -- (replanteo 175)$b$,
   $a$  if not found then raise exception 'No existe ese torneo' using errcode = 'P0002'; end if;$a$]
]);

select pg_temp.reemplazar('public.match_booking(uuid)', array[
  [$b$  if m.id is null or m.kind not in ('official', 'pcw') then return null; end if;
  if m.event_id is not null and not event_visible(m.event_id) then return null; end if;   -- (replanteo 175)$b$,
   $a$  if m.id is null or m.kind not in ('official', 'pcw') then return null; end if;$a$],
  [$b$    'can_start', m.kind = 'official' and v_manage and (select approval from events where id = m.event_id) = 'approved'
                 and m.team1 is not null$b$,
   $a$    'can_start', m.kind = 'official' and v_manage and m.team1 is not null$a$]
]);

select pg_temp.reemplazar('public.event_review(uuid,boolean,text)', array[
  [$b$Para rechazarlo escribe el motivo$b$,
   $a$Para rechazarlo escribí el motivo$a$],
  [$b$  -- (replanteo 175) el "por aprobar" de los demás queda resuelto
  update notifications set resolution = case when p_approve then 'accepted' else 'rejected' end, read_at = coalesce(read_at, now())
   where type = 'admin_event_review' and resolution is null and data->'event'->>'id' = p_event::text;
  perform notify(array[e.organizer_id], 'event_reviewed',$b$,
   $a$  perform notify(array[e.organizer_id], 'event_reviewed',$a$]
]);

select pg_temp.reemplazar('public.profile_media_reports_admin(text,text,text,text,integer,integer)', array[
  [$b$if not coalesce(is_support(), false) then raise exception 'Solo soporte, moderadores y admins' using errcode = '42501'; end if;   -- (replanteo 175)$b$,
   $a$if not coalesce(is_moderator(), false) then raise exception 'Solo moderadores y admins' using errcode = '42501'; end if;$a$]
]);

select pg_temp.reemplazar('public.profile_media_report_resolve(uuid,text)', array[
  [$b$if not coalesce(is_support(), false) then raise exception 'Solo soporte, moderadores y admins' using errcode = '42501'; end if;   -- (replanteo 175)$b$,
   $a$if not coalesce(is_moderator(), false) then raise exception 'Solo moderadores y admins' using errcode = '42501'; end if;$a$],
  [$b$  if p_action = 'remove' then   -- (replanteo 175) queda en Actividad del soporte
    perform support_log(case when r.kind = 'cover' then 'cover_remove' else 'photo_remove' end,
                        jsonb_build_object('user_id', r.target, 'kind', r.kind, 'url', r.url, 'report_id', r.id),
                        left('Denuncia: ' || media_report_reason_label(r.reason), 300));
  end if;
  update profile_media_reports set status = case$b$,
   $a$  update profile_media_reports set status = case$a$]
]);

select pg_temp.reemplazar('public.staff_remove_photo(uuid,text)', array[
  [$b$declare v_reason text := btrim(coalesce(p_reason, '')); p players; v_avatar text; v_custom uuid; o custom_cosmetics;$b$,
   $a$declare v_reason text := btrim(coalesce(p_reason, '')); p players; v_avatar text;$a$],
  [$b$  -- (replanteo 175) el avatar propio equipado (VIP) es el que se ve: también se quita
  if p.user_id is not null then
    select avatar_custom into v_custom from user_cosmetics where user_id = p.user_id;
  end if;
  if p.photo_url is null and v_avatar is null and v_custom is null then$b$,
   $a$  if p.photo_url is null and v_avatar is null then$a$],
  [$b$  if v_custom is not null then
    perform pg_advisory_xact_lock(hashtext('shop:' || p.user_id::text));
    o := custom_cosmetic_clear(v_custom, 'removed', auth.uid());
  end if;
  perform notify(array[p.user_id], 'avatar_removed',$b$,
   $a$  perform notify(array[p.user_id], 'avatar_removed',$a$],
  [$b$'avatar_url', v_avatar, 'custom_url', o.url), v_reason);$b$,
   $a$'avatar_url', v_avatar), v_reason);$a$],
  [$b$return jsonb_build_object('photo_url', p.photo_url, 'avatar_url', coalesce(v_avatar, o.url));$b$,
   $a$return jsonb_build_object('photo_url', p.photo_url, 'avatar_url', v_avatar);$a$]
]);

select pg_temp.reemplazar('public.can_manage_event(uuid)', array[
  [$b$  select (is_moderator() or exists ($b$,
   $a$  select is_moderator() or exists ($a$],
  [$b$and not e.testing))   -- (replanteo 80) testing
     -- (replanteo 175) quien está anotado para jugar el draft del torneo no lo gestiona, salvo un admin
     and (coalesce(is_admin(), false) or not exists (
       select 1 from event_draft_entries x where x.event_id = p_event and x.status = 'accepted' and x.player_id = draft_my_player()))$b$,
   $a$and not e.testing)   -- (replanteo 80) testing$a$]
]);

select pg_temp.reemplazar('public.tg_events_draft()', array[
  [$b$  if tg_op = 'UPDATE' and new.team_source is distinct from old.team_source then   -- (replanteo 175)
    raise exception 'Cómo se arman los equipos se elige al crear el torneo: después no se cambia' using errcode = 'V3901';
  end if;$b$,
   $a$  if tg_op = 'UPDATE' and new.team_source is distinct from old.team_source
     and (exists (select 1 from event_drafts where event_id = new.id and status <> 'preparing')
          or exists (select 1 from tournament_registrations where event_id = new.id)) then
    raise exception 'Cómo se arman los equipos no se cambia con la inscripción abierta o con equipos inscritos' using errcode = 'V3901';
  end if;$a$]
]);

select pg_temp.reemplazar('public.team_staff_remove_logo(uuid,text)', array[
  [$b$raise exception 'Tienes que iniciar sesión' /* replanteo 175 */$b$,
   $a$raise exception 'Tenés que iniciar sesión'$a$],
  [$b$select * into t from teams where id = p_team and kind in ('official', 'draft') for update;$b$,
   $a$select * into t from teams where id = p_team and kind = 'official' for update;$a$]
]);

select pg_temp.reemplazar('public.draft_sync_invites(uuid)', array[
  [$b$declare el uuid[]; nuevos uuid[]; fuera uuid[]; todos uuid[];   -- (replanteo 175)$b$,
   $a$declare el uuid[]; nuevos uuid[]; fuera uuid[];$a$],
  [$b$  -- (replanteo 175) se invita a los del ranking sin baneo; se saca solo a quien salió del ranking, no al baneado.
  select coalesce(array_agg(s.player_id) filter (where not draft_banned(s.player_id)), '{}'), coalesce(array_agg(s.player_id), '{}')
    into el, todos
    from season_live_standings s join players p on p.id = s.player_id
   where s.eligible and p.user_id is not null;$b$,
   $a$  select coalesce(array_agg(player_id), '{}') into el from draft_eligible();$a$],
  [$b$where x.event_id = p_event and x.status in ('invited', 'accepted') and not (x.player_id = any(todos))$b$,
   $a$where x.event_id = p_event and x.status in ('invited', 'accepted') and not (x.player_id = any(el))$a$]
]);

select pg_temp.reemplazar('public.draft_signup(uuid,boolean)', array[
  [$b$  -- (replanteo 175) "No juego" sin invitación no guarda nada
  if not p_accept and not exists (select 1 from event_draft_entries where event_id = p_event and player_id = v_player) then
    return v_st;
  end if;
  insert into event_draft_entries(event_id, player_id, status, answered_at) values (p_event, v_player, v_st, now())$b$,
   $a$  insert into event_draft_entries(event_id, player_id, status, answered_at) values (p_event, v_player, v_st, now())$a$],
  [$b$  if p_accept and draft_banned(v_player) then   -- (replanteo 175)
    raise exception 'Estás baneado: no te puedes anotar mientras dure el baneo' using errcode = '42501';
  end if;
  if p_accept and not exists (select 1 from draft_eligible() where player_id = v_player) then$b$,
   $a$  if p_accept and not exists (select 1 from draft_eligible() where player_id = v_player) then$a$]
]);

select pg_temp.reemplazar('public.draft_do_close(uuid)', array[
  [$b$  if d.status <> 'signup' then return d.status; end if;
  perform draft_drop_banned(p_event);   -- (replanteo 175)$b$,
   $a$  if d.status <> 'signup' then return d.status; end if;$a$]
]);

select pg_temp.reemplazar('public.draft_captain_answer(uuid,boolean)', array[
  [$b$  if p_accept and draft_banned(v_player) then   -- (replanteo 175)
    raise exception 'Estás baneado: no puedes aceptar ser capitán mientras dure el baneo. Si no llegas, recházalo' using errcode = '42501';
  end if;
  if p_accept then
    update event_draft_captains$b$,
   $a$  if p_accept then
    update event_draft_captains$a$]
]);

select pg_temp.reemplazar('public.draft_pick(uuid,uuid)', array[
  [$b$  if found and d.status = 'paused' then raise exception 'El draft está en pausa' using errcode = 'V3901'; end if;   -- (replanteo 175)
  if not found or d.status <> 'picking' then raise exception 'El draft no está corriendo' using errcode = 'V3901'; end if;$b$,
   $a$  if not found or d.status <> 'picking' then raise exception 'El draft no está corriendo' using errcode = 'V3901'; end if;$a$],
  [$b$  if draft_banned(p_player) then   -- (replanteo 175)
    raise exception 'Ese jugador está baneado: elige a otro' using errcode = 'V3901';
  end if;
  if exists (select 1 from event_draft_picks where event_id = p_event and player_id = p_player) then$b$,
   $a$  if exists (select 1 from event_draft_picks where event_id = p_event and player_id = p_player) then$a$]
]);

select pg_temp.reemplazar('public.draft_pick_sub(uuid,uuid)', array[
  [$b$  if draft_banned(p_player) then   -- (replanteo 175)
    raise exception 'Ese jugador está baneado: elige a otro' using errcode = 'V3901';
  end if;
  select pl.nick into v_by from event_draft_picks k$b$,
   $a$  select pl.nick into v_by from event_draft_picks k$a$]
]);

select pg_temp.reemplazar('public.draft_tick(uuid)', array[
  [$b$      v_pick := draft_auto_pick(d.event_id, ti.pot);   -- (replanteo 175)
      if v_pick is null then perform draft_next_turn(d.event_id); else perform draft_apply_pick(d.event_id, v_pick, true); end if;$b$,
   $a$      select p.player_id into v_pick from event_draft_pool p
       where p.event_id = d.event_id and p.pot = ti.pot
         and not exists (select 1 from event_draft_picks k where k.event_id = d.event_id and k.player_id = p.player_id)
       order by random() limit 1;
      perform draft_apply_pick(d.event_id, v_pick, true);$a$]
]);

select pg_temp.reemplazar('public.draft_next_turn(uuid)', array[
  [$b$declare d event_drafts%rowtype; ti record; cap event_draft_captains%rowtype; v_pick uuid;$b$,
   $a$declare d event_drafts%rowtype; ti record; cap event_draft_captains%rowtype;$a$],
  [$b$  update event_drafts set turn_ends_at = now() + make_interval(secs => turn_seconds) where event_id = p_event;
  if not exists (select 1 from event_draft_pool p where p.event_id = p_event and p.pot = ti.pot and not draft_banned(p.player_id)
                    and not exists (select 1 from event_draft_picks k where k.event_id = p_event and k.player_id = p.player_id)) then
    v_pick := draft_auto_pick(p_event, ti.pot);   -- (replanteo 175)
    if v_pick is null then perform draft_next_turn(p_event); else perform draft_apply_pick(p_event, v_pick, true); end if;
    return;
  end if;$b$,
   $a$  update event_drafts set turn_ends_at = now() + make_interval(secs => turn_seconds) where event_id = p_event;$a$]
]);

select pg_temp.reemplazar('public.draft_preview(uuid)', array[
  [$b$draft_manager(p_event) /* replanteo 175 */$b$,
   $a$can_manage_event(p_event)$a$],
  [$b$'mixes', s.mixes, 'manual', false, 'banned', draft_banned(s.player_id) /* replanteo 175 */,$b$,
   $a$'mixes', s.mixes, 'manual', false,$a$],
  [$b$'manual', p.manual, 'banned', draft_banned(p.player_id), 'category', p.pot,$b$,
   $a$'manual', p.manual, 'category', p.pot,$a$]
]);

select pg_temp.reemplazar('public.draft_state(uuid)', array[
  [$b$'turn', least(d.turn, 4 * d.teams), 'total_turns', 4 * d.teams,$b$,
   $a$'turn', d.turn, 'total_turns', 4 * d.teams,$a$],
  [$b$draft_manager(p_event) /* replanteo 175 */$b$,
   $a$can_manage_event(p_event)$a$],
  [$b$'eligible', coalesce(v_el.eligible, false) and not draft_banned(v_me), 'banned', draft_banned(v_me) /* replanteo 175 */,$b$,
   $a$'eligible', coalesce(v_el.eligible, false) and not draft_banned(v_me),$a$],
  [$b$'team_id', k.team_id, 'sub', k.sub, 'banned', draft_banned(p.player_id) /* replanteo 175 */) order by p.place)$b$,
   $a$'team_id', k.team_id, 'sub', k.sub) order by p.place)$a$]
]);

select pg_temp.reemplazar('public.tg_notify_registrations()', array[
  [$b$'registered', tg_op = 'INSERT',
                                    'draft', exists (select 1 from events where id = r.event_id and team_source = 'draft')));   -- (replanteo 175)$b$,
   $a$'registered', tg_op = 'INSERT'));$a$]
]);

select pg_temp.reemplazar('public.draft_add_sub(uuid,uuid,uuid)', array[
  [$b$draft_manager(p_event) /* replanteo 175 */$b$,
   $a$can_manage_event(p_event)$a$],
  [$b$    raise exception 'El equipo ya tiene %, el máximo del torneo',
      case when e.subs_max = 1 then '1 suplente' else e.subs_max || ' suplentes' end using errcode = 'V3901';$b$,
   $a$    raise exception 'El equipo ya tiene % suplentes, el máximo del torneo', e.subs_max using errcode = 'V3901';$a$],
  [$b$    raise exception 'Ese jugador no está entre los libres' using errcode = 'V3901';
  end if;
  if draft_banned(p_player) then   -- (replanteo 175)
    raise exception 'Ese jugador está baneado: elige a otro' using errcode = 'V3901';
  end if;$b$,
   $a$    raise exception 'Ese jugador no está entre los libres' using errcode = 'V3901';
  end if;$a$]
]);

select pg_temp.reemplazar('public.draft_set_category(uuid,uuid,text)', array[
  [$b$draft_manager(p_event) /* replanteo 175 */$b$,
   $a$can_manage_event(p_event)$a$],
  [$b$  if p_category is not null and exists (select 1 from event_draft_overrides where event_id = p_event and player_id = p_player and category = p_category) then
    return;
  end if;
  if p_category is null then
    if not exists$b$,
   $a$  if p_category is null then
    if not exists$a$],
  [$b$    raise exception 'Rechazó ser capitán (o no respondió a tiempo)' using errcode = 'V3901';
  end if;
  if p_category = 'captain' and draft_banned(p_player) then   -- (replanteo 175)
    raise exception 'Ese jugador está baneado: no puede ser capitán' using errcode = 'V3901';
  end if;$b$,
   $a$    raise exception 'Rechazó ser capitán (o no respondió a tiempo)' using errcode = 'V3901';
  end if;$a$]
]);

select pg_temp.reemplazar('public.team_update(uuid,text[])', array[
  [$b$raise exception 'Tienes que iniciar sesión'; end if;
  if exists (select 1 from teams where id = p_team and kind = 'draft') then   -- (replanteo 175)
    raise exception 'Un equipo de draft no busca jugadores: lo arma el draft' using errcode = 'V3901';
  end if;$b$,
   $a$raise exception 'Tenés que iniciar sesión'; end if;$a$]
]);

select pg_temp.reemplazar('public.team_rename(uuid,text,text)', array[
  [$b$raise exception 'Tienes que iniciar sesión'; end if;   -- (replanteo 175)$b$,
   $a$raise exception 'Tenés que iniciar sesión'; end if;$a$]
]);

select pg_temp.reemplazar('public.draft_apply_pick(uuid,uuid,boolean)', array[
  [$b$  update notifications set resolution = case when p_auto then 'expired' else 'accepted' end   -- (replanteo 175)
   where ref = 'draft_your_turn:' || p_event || ':' || d.turn and resolution is null;
  perform draft_next_turn(p_event);$b$,
   $a$  perform draft_next_turn(p_event);$a$]
]);

select pg_temp.reemplazar('public.draft_finish(uuid)', array[
  [$b$  if not found then return; end if;
  update notifications set resolution = 'expired'   -- (replanteo 175)
   where resolution is null and (ref = 'draft_subs_open:' || p_event or ref like 'draft_your_turn:' || p_event || ':%');$b$,
   $a$  if not found then return; end if;$a$]
]);

select pg_temp.reemplazar('public.tg_notify_events()', array[
  [$b$    if old.historic or old.testing or old.approval <> 'approved' or old.status in ('cancelled', 'finished') then return old; end if;   -- (replanteo 175)$b$,
   $a$    if old.historic or old.testing or old.approval <> 'approved' then return old; end if;$a$],
  [$b$    perform notify(array(select unnest(side_users(team_id, old.id)) from tournament_registrations where event_id = old.id
                         union
                         select p.user_id from event_draft_entries x join players p on p.id = x.player_id   -- (replanteo 175)
                          where x.event_id = old.id and x.status = 'accepted' and p.user_id is not null),$b$,
   $a$    perform notify(array(select unnest(side_users(team_id, old.id)) from tournament_registrations where event_id = old.id),$a$]
]);

select pg_temp.reemplazar('public.tg_team_audit_teams()', array[
  [$b$  if new.kind not in ('official', 'draft') then return null; end if;   -- (replanteo 175)$b$,
   $a$  if new.kind <> 'official' then return null; end if;$a$]
]);

select pg_temp.reemplazar('public.team_name_reports_list(text,text,integer,integer)', array[
  [$b$     where (p_status is null or r.status = p_status)
       and (is_admin() or not auth.uid() = any(team_player_users(r.team_id)))   -- (replanteo 175)$b$,
   $a$     where (p_status is null or r.status = p_status)$a$]
]);

select pg_temp.reemplazar('public.team_name_report_resolve(uuid,text)', array[
  [$b$  if not found then raise exception 'No existe ese reporte' using errcode = 'P0002'; end if;
  if not is_admin() and auth.uid() = any(team_player_users(r.team_id)) then   -- (replanteo 175)
    raise exception 'Juegas en ese equipo: lo resuelve otro moderador o un admin' using errcode = '42501';
  end if;$b$,
   $a$  if not found then raise exception 'No existe ese reporte' using errcode = 'P0002'; end if;$a$]
]);

select pg_temp.reemplazar('public.team_staff_begin(uuid,text,boolean)', array[
  [$b$  if t.kind = 'draft' and not is_admin() and auth.uid() = any(team_player_users(t.id)) then   -- (replanteo 175)
    raise exception 'Juegas en ese equipo: lo modera otro moderador o un admin' using errcode = '42501';
  end if;
  if char_length(v_reason) > 300 then raise exception 'El motivo tiene hasta 300 caracteres'; end if;$b$,
   $a$  if char_length(v_reason) > 300 then raise exception 'El motivo tiene hasta 300 caracteres'; end if;$a$]
]);

select pg_temp.reemplazar('public.team_name_report(uuid,text,text)', array[
  [$b$  if t.captain_id = auth.uid()
     or exists (select 1 from team_members_view v join players pl on pl.id = v.player_id
                 where v.team_id = p_team and v.active and pl.user_id = auth.uid()) then   -- (replanteo 175)
    raise exception 'Es tu equipo: si el nombre no te gusta, pídele al capitán que lo cambie' using errcode = 'V3901';
  end if;
  if p_reason not in ('offensive', 'impersonation', 'other') then raise exception 'Motivo desconocido'; end if;$b$,
   $a$  if p_reason not in ('offensive', 'impersonation', 'other') then raise exception 'Motivo desconocido'; end if;$a$],
  [$b$    perform notify(array(select x from unnest(notify_staff_ids()) x   -- (replanteo 175) sin el staff que juega en el equipo
                          where not (x = any(team_player_users(p_team)) and (select role from profiles where id = x) <> 'admin')),
                   'admin_team_name_report',$b$,
   $a$    perform notify(notify_staff_ids(), 'admin_team_name_report',$a$]
]);

do $$
declare f text;
begin
  foreach f in array array['draft_close(uuid)', 'draft_close_signup(uuid)',
    'draft_invite_captains(uuid)', 'draft_pause(uuid)',
    'draft_resume(uuid)', 'draft_start(uuid)'] loop
    perform pg_temp.reemplazar(('public.' || f)::regprocedure,
      array[['draft_manager(p_event) /* replanteo 175 */', 'can_manage_event(p_event)']]);
  end loop;
end $$;

alter policy event_draft_entries_ver on public.event_draft_entries using (
  event_visible(event_id) and (status = 'accepted' or can_manage_event(event_id)
    or player_id in (select players.id from players where players.user_id = auth.uid())));
alter policy event_draft_pool_ver on public.event_draft_pool using (
  event_visible(event_id) and (can_manage_event(event_id)
    or exists (select 1 from event_drafts d where d.event_id = event_draft_pool.event_id
                and d.status in ('ready', 'picking', 'paused', 'subs', 'closed'))));
alter policy event_draft_captains_ver on public.event_draft_captains using (
  event_visible(event_id) and (status = 'accepted' or can_manage_event(event_id)
    or player_id in (select players.id from players where players.user_id = auth.uid())));
alter policy event_draft_overrides_ver on public.event_draft_overrides using (can_manage_event(event_id));
alter policy event_draft_override_log_ver on public.event_draft_override_log using (can_manage_event(event_id));

-- 8. Segunda tanda de QA del draft: la vista de equipos con el conteo directo, la columna manual legible y sin los triggers.
do $$
declare d text := pg_get_viewdef('public.admin_team_list'::regclass, true); n text;
begin
  n := replace(d, 'team_name_reports_open(t.id)',
               '( SELECT count(*)::integer AS count FROM team_name_reports nr WHERE nr.team_id = t.id AND nr.status = ''open''::text)');
  if n = d then raise exception 'inversa 175: admin_team_list no usa team_name_reports_open'; end if;
  execute 'create or replace view public.admin_team_list with (security_invoker = true) as ' || n;
end $$;
grant select on public.event_draft_pool to anon, authenticated;
do $$
declare d text := pg_get_viewdef('public.team_members_view'::regclass, true); i int := position(E'\nUNION ALL' in d);
begin
  if i = 0 then raise exception 'inversa 175: team_members_view no tiene el plantel del draft'; end if;
  drop view public.team_members_view;
  execute 'create view public.team_members_view with (security_invoker = true) as ' || left(d, i - 1);
  grant all on public.team_members_view to anon, authenticated, service_role;
end $$;
drop trigger events_gone_draft_teams on public.events;
drop trigger events_cancel_draft on public.events;
drop function public.tg_events_gone_draft_teams(), public.tg_events_cancel_draft(), public.draft_drop_banned(uuid), public.draft_auto_pick(uuid, text), public.team_player_users(uuid),
  public.team_name_reports_open(uuid);

-- event_list sin las columnas del draft: se rehace (create or replace no saca columnas), con sus permisos.
do $$
declare v text := rtrim(pg_get_viewdef('public.event_list'::regclass, true), ';');
        i int := position(E',\n    e.team_source,' in v);
begin
  if i = 0 then raise exception 'inversa 175: event_list no tiene las columnas del draft'; end if;
  v := left(v, i - 1) || E'\n   FROM events e\n     LEFT JOIN teams c ON c.id = e.champion';
  drop view public.event_list;
  execute 'create view public.event_list with (security_invoker = true) as ' || v;
  grant all on public.event_list to anon, authenticated, service_role;
end $$;

drop trigger events_zz_check on public.events;
drop trigger events_gone_notifications on public.events;
drop trigger matches_gone_notifications on public.matches;
drop function public.tg_events_check(), public.tg_events_gone_notifications(), public.tg_matches_gone_notifications(),
  public.draft_manager(uuid), public.draft_resize(uuid);

commit;
