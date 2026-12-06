-- 175: arreglos de la primera tanda de QA por rol (bitácora docs/bitacora/2026-12-05-arreglos-qa/, Daniel 2026-12-05).
--
--   1. Baneos: quien no es admin banea hasta un año (con "Hasta una fecha" se podía poner el 9999, un permanente de
--      hecho); el soporte, hasta sus minutos exactos (antes toleraba uno más); mensajes en tuteo.
--   2. Draft: quien está anotado como jugador no lo gestiona, salvo un admin (draft_manager): no ve las categorías
--      privadas ni se mueve de categoría.
--      El máximo de equipos se cambia hasta que aceptan todos los capitanes (draft_resize rearma el draft cerrado).
--      Los equipos respetan el máximo también en eliminación (byes en la llave, sin bajar a la potencia de 2).
--   3. Torneos: la fecha de fin no va antes del inicio, las inscripciones no cierran después de que empieza ni (al
--      crearlo o cambiarlas) en el pasado, y el cupo tiene que calzar con el formato (suizo y grupos).
--   4. Iniciar una partida pide el torneo aprobado; "No existe esa partida" es un 404. Un torneo oculto responde como uno
--      que no existe (equipos históricos, volver a enviar, la reserva de sus partidas).
--   5. Avisos: al borrar un torneo o una partida se borran sus avisos (salvo el de cancelado y el de mix borrado); al
--      aprobar o rechazar un torneo, el aviso "por aprobar" queda resuelto y leído para todos los que lo recibieron.
--   6. Imágenes denunciadas: también las resuelve el soporte (como comentarios y tierlists); "Quitar foto" saca
--      también el avatar propio equipado, que es el que se ve. event_list suma team_source y los datos del draft.
-- Va después de la 174 (y de la 173). Inversa: docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/175_arreglos_qa.sql.
begin;

do $$
begin
  if to_regprocedure('public.draft_manager(uuid)') is not null then
    raise exception 'replanteo 175: ya se aplicó (draft_manager existe)';
  end if;
  if to_regprocedure('public.draft_state(uuid)') is null or to_regprocedure('public.profile_media_report_resolve(uuid,text)') is null then
    raise exception 'replanteo 175: falta la 173 (draft) o las imágenes denunciadas';
  end if;
end $$;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := pg_get_functiondef(fn); i int; a text; b text;
begin
  if position('replanteo 175' in d) > 0 then
    raise exception 'replanteo 175: % ya está aplicado', fn;
  end if;
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then
      raise exception 'replanteo 175: en % no se encontró: %', fn, left(a, 80);
    end if;
    if position(a in substr(d, position(a in d) + 1)) > 0 then
      raise exception 'replanteo 175: el fragmento aparece más de una vez en %: %', fn, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

-- =====================================================================================================
-- 1. Baneos
-- =====================================================================================================
select pg_temp.reemplazar('public.ban_create(uuid,text,text,text,timestamp with time zone)', array[
  [$a$raise exception 'Elegí una ficha o un SteamID, uno de los dos'; end if;$a$,
   $b$raise exception 'Elige una ficha o un SteamID, uno de los dos'; end if;$b$],
  [$a$if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser futuro'; end if;$a$,
   $b$if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser futuro'; end if;
  -- (replanteo 175) con "Hasta una fecha" un moderador ponía el 9999: un permanente de hecho
  if p_expires > now() + interval '365 days' and not is_admin() then
    raise exception 'Un moderador banea hasta un año: para más, pídeselo a un admin' using errcode = '42501';
  end if;$b$],
  [$a$raise exception 'Elegí un motivo o escribí una descripción';$a$,
   $b$raise exception 'Elige un motivo o escribe una descripción';$b$],
  [$a$if p_expires > now() + make_interval(mins => s.support_ban_max_minutes + 1) then$a$,
   $b$if p_expires > now() + make_interval(mins => s.support_ban_max_minutes, secs => 30) then   -- (replanteo 175) sin el minuto de más$b$]
]);

select pg_temp.reemplazar('public.ban_update(uuid,text,text,timestamp with time zone,boolean)', array[
  [$a$raise exception 'Elegí un vencimiento o permanente, no los dos'; end if;$a$,
   $b$raise exception 'Elige un vencimiento o permanente, no los dos'; end if;$b$],
  [$a$if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser futuro'; end if;$a$,
   $b$if p_expires is not null and p_expires <= now() then raise exception 'El vencimiento tiene que ser futuro'; end if;
  if p_expires > now() + interval '365 days' and not is_admin() then   -- (replanteo 175)
    raise exception 'Un moderador banea hasta un año: para más, pídeselo a un admin' using errcode = '42501';
  end if;$b$],
  [$a$raise exception 'Elegí un motivo o escribí una descripción';$a$,
   $b$raise exception 'Elige un motivo o escribe una descripción';$b$],
  [$a$if p_expires > b.created_at + make_interval(mins => v_max + 1) then$a$,
   $b$if p_expires > b.created_at + make_interval(mins => v_max, secs => 30) then   -- (replanteo 175)$b$]
]);

-- =====================================================================================================
-- 2. Draft: quien está anotado no lo gestiona (salvo un admin)
-- =====================================================================================================
create function public.draft_manager(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  -- (replanteo 175) gestiona el draft quien gestiona el torneo y no está anotado para jugarlo: un moderador o un
  -- organizador anotado lo ve como un jugador (sin las categorías privadas) y no se mueve de categoría. Un admin lo
  -- gestiona igual, aunque juegue (Daniel, 2026-12-05).
  select coalesce(can_manage_event(p_event), false)
     and (is_admin()
          or not exists (select 1 from event_draft_entries x
                          where x.event_id = p_event and x.status = 'accepted' and x.player_id = draft_my_player()))
$$;
comment on function public.draft_manager(uuid) is 'Gestiona el draft: can_manage_event y, salvo un admin, no anotado como jugador. Replanteo 175';

do $$
declare f text;
begin
  foreach f in array array['draft_close(uuid)', 'draft_close_signup(uuid)',
    'draft_invite_captains(uuid)', 'draft_pause(uuid)',
    'draft_resume(uuid)', 'draft_start(uuid)'] loop
    perform pg_temp.reemplazar(('public.' || f)::regprocedure,
      array[['can_manage_event(p_event)', 'draft_manager(p_event) /* replanteo 175 */']]);
  end loop;
end $$;

-- Un staff anotado y capitán tampoco da de baja su equipo del draft.
select pg_temp.reemplazar('public.event_unregister(uuid,uuid)', array[
  [$a$if e.team_source = 'draft' and not can_manage_event(p_event) then$a$,
   $b$if e.team_source = 'draft' and not draft_manager(p_event) then   -- (replanteo 175)$b$]
]);

-- El máximo de equipos se cambia también después del cierre, hasta que aceptan todos los capitanes (Daniel, 2026-12-05):
-- con la inscripción cerrada, recalcula los equipos con los anotados, reacomoda las categorías e invita (o retira) capitanes.
create function public.draft_resize(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare d event_drafts%rowtype; c int; n int; v_fixed int;
begin
  select * into d from event_drafts where event_id = p_event for update;
  select count(*) into c from event_draft_pool where event_id = p_event;
  n := draft_team_count(p_event, c);
  if n < 2 then
    raise exception 'Con % anotados y ese máximo no se arman equipos', c using errcode = 'V3901';
  end if;
  if n = d.teams then
    raise exception 'Con % anotados salen % equipos igual: hacen falta 5 anotados por equipo', c, n
      using errcode = 'V3901';
  end if;
  select count(*) into v_fixed from event_draft_pool p
   where p.event_id = p_event and p.pot = 'captain'
     and (p.manual or exists (select 1 from event_draft_captains x where x.event_id = p_event and x.player_id = p.player_id
                                and x.status = 'accepted'));
  if v_fixed > n then
    raise exception 'Hay % capitanes que ya aceptaron o que pusiste a mano: para bajar a % equipos, devuelve alguno al del puntaje primero', v_fixed, n
      using errcode = 'V3901';
  end if;
  update event_drafts set teams = n, updated_at = now() where event_id = p_event;
  perform draft_assign(p_event);
  if d.status = 'captains' then perform draft_sync_captains(p_event); end if;
end $$;
comment on function public.draft_resize(uuid) is 'Rearma un draft ya cerrado con su nuevo máximo de equipos (lo llama draft_configure). Replanteo 175';

-- Los equipos del draft respetan el máximo también en eliminación: la llave completa con byes (Daniel, 2026-12-05).
-- Antes bajaban a la potencia de 2 (con 63 anotados y máximo 10 salían 8).
select pg_temp.reemplazar('public.draft_team_count(uuid,integer)', array[
  [$a$  if e.template in ('single', 'double') then
    n := 1 << floor(log(2, n))::int;
  end if;
$a$, $b$  -- (replanteo 175) sin bajar a la potencia de 2: en eliminación, la llave completa con byes.
$b$]
]);

select pg_temp.reemplazar('public.draft_configure(uuid,text,integer,timestamp with time zone,integer,integer,integer,integer,timestamp with time zone)', array[
  [$a$  if p_signup_closes_at is not null and p_signup_closes_at <= now() then$a$, $b$  -- (replanteo 175) la hora del draft es futura; '-infinity' la quita (la API lo manda con scheduled_at null)
  if p_scheduled_at is not null and p_scheduled_at <> '-infinity' and p_scheduled_at <= now() then
    raise exception 'La hora del draft tiene que ser en el futuro' using errcode = 'V3901';
  end if;
  if p_signup_closes_at is not null and p_signup_closes_at <= now() then$b$],
  [$a$    scheduled_at = coalesce(p_scheduled_at, scheduled_at),$a$, $b$    scheduled_at = case when p_scheduled_at = '-infinity' then null else coalesce(p_scheduled_at, scheduled_at) end,$b$],
  [$a$can_manage_event(p_event)$a$, $b$draft_manager(p_event) /* replanteo 175 */$b$],
  [$a$  if (p_max_teams is not null and p_max_teams is distinct from d.max_teams or p_pot_size is not null and p_pot_size is distinct from d.pot_size)
     and st not in ('preparing', 'signup', 'short') then
    raise exception 'El máximo de equipos y el tamaño de los bombos se cambian hasta el cierre de la inscripción' using errcode = 'V3901';
  end if;$a$,
   $b$  if p_pot_size is not null and p_pot_size is distinct from d.pot_size and st not in ('preparing', 'signup', 'short') then
    raise exception 'El tamaño de los bombos se cambia hasta el cierre de la inscripción' using errcode = 'V3901';
  end if;
  -- (replanteo 175) el máximo de equipos, hasta que aceptan todos los capitanes
  if p_max_teams is not null and p_max_teams is distinct from d.max_teams and st not in ('preparing', 'signup', 'short', 'built', 'captains') then
    raise exception 'El máximo de equipos se cambia hasta que aceptan todos los capitanes' using errcode = 'V3901';
  end if;$b$],
  [$a$  perform draft_open(p_event);$a$,
   $b$  if st in ('built', 'captains') and p_max_teams is not null and p_max_teams is distinct from d.max_teams then
    perform draft_resize(p_event);   -- (replanteo 175)
  end if;
  perform draft_open(p_event);$b$]
]);

-- Alargar la inscripción antes de que se abra decía "ya cerró".
select pg_temp.reemplazar('public.draft_extend_signup(uuid,timestamp with time zone)', array[
  [$a$can_manage_event(p_event)$a$, $b$draft_manager(p_event) /* replanteo 175 */$b$],
  [$a$  if not found or d.status not in ('signup', 'short') then raise exception 'La inscripción ya cerró' using errcode = 'V3901'; end if;$a$,
   $b$  if not found or d.status not in ('signup', 'short') then
    raise exception '%', case when d.status = 'preparing' then 'La inscripción todavía no está abierta'
                              else 'La inscripción ya cerró' end using errcode = 'V3901';
  end if;$b$]
]);

alter policy event_draft_entries_ver on public.event_draft_entries using (
  event_visible(event_id) and (status = 'accepted' or draft_manager(event_id)
    or player_id in (select players.id from players where players.user_id = auth.uid())));
alter policy event_draft_pool_ver on public.event_draft_pool using (
  event_visible(event_id) and (draft_manager(event_id)
    or exists (select 1 from event_drafts d where d.event_id = event_draft_pool.event_id
                and d.status in ('ready', 'picking', 'paused', 'subs', 'closed'))));
alter policy event_draft_captains_ver on public.event_draft_captains using (
  event_visible(event_id) and (status = 'accepted' or draft_manager(event_id)
    or player_id in (select players.id from players where players.user_id = auth.uid())));
alter policy event_draft_overrides_ver on public.event_draft_overrides using (draft_manager(event_id));
alter policy event_draft_override_log_ver on public.event_draft_override_log using (draft_manager(event_id));

-- =====================================================================================================
-- 3. Torneos: fechas y cupo
-- =====================================================================================================
create function public.tg_events_check() returns trigger language plpgsql set search_path = public as $$
declare need int; g int; adv int;
begin
  -- (replanteo 175) corre después de events_guard (orden alfabético), con la config ya completa. Las fechas se miran
  -- al crear y cuando cambian, para no trabar los cambios de estado de torneos viejos.
  if tg_op = 'INSERT' or (new.starts_on, new.ends_on, new.registration_closes_at)
                         is distinct from (old.starts_on, old.ends_on, old.registration_closes_at) then
    if new.starts_on is not null and new.ends_on is not null and new.ends_on < new.starts_on then
      raise exception 'El torneo no puede terminar antes de empezar';
    end if;
    if not new.historic and new.registration_closes_at is not null then
      if new.starts_on is not null
         and new.registration_closes_at >= ((new.starts_on + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires') then
        raise exception 'Las inscripciones tienen que cerrar antes de que empiece el torneo';
      end if;
      if (tg_op = 'INSERT' or new.registration_closes_at is distinct from old.registration_closes_at)
         and new.registration_closes_at <= now() then
        raise exception 'El cierre de las inscripciones tiene que ser futuro';
      end if;
    end if;
  end if;
  -- El cupo tiene que alcanzar para el formato (en el de draft lo arma el draft).
  if new.max_teams is not null and new.team_source = 'signup'
     and (tg_op = 'INSERT' or (new.template, new.config, new.max_teams) is distinct from (old.template, old.config, old.max_teams)) then
    if new.max_teams < 2 then raise exception 'El cupo es de al menos 2 equipos'; end if;
    if new.template = 'swiss' then
      need := (new.config->>'size')::int + ((new.config->>'stages')::int - 1) * (new.config->>'size')::int / 2;
      if new.max_teams <> need then
        raise exception 'Este suizo se juega con % equipos: el cupo tiene que ser %', need, need;
      end if;
    elsif new.template in ('groups', 'groups_double') then
      g := (new.config->>'groups')::int; adv := (new.config->>'advance')::int;
      if new.max_teams < g * greatest(2, adv + 1) then
        raise exception 'Con % grupos de los que clasifican % hacen falta al menos % equipos: sube el cupo o cambia el formato',
          g, adv, g * greatest(2, adv + 1);
      end if;
    end if;
  end if;
  return new;
end $$;
create trigger events_zz_check before insert or update on public.events for each row execute function public.tg_events_check();

-- =====================================================================================================
-- 4. Iniciar una partida
-- =====================================================================================================
select pg_temp.reemplazar('public.match_start(uuid,uuid,integer)', array[
  [$a$if m.id is null then raise exception 'No existe esa partida'; end if;$a$,
   $b$if m.id is null then raise exception 'No existe esa partida' using errcode = 'P0002'; end if;$b$],
  [$a$raise exception 'Un torneo histórico no se juega en el servidor'; end if; -- (replanteo 80)$a$,
   $b$raise exception 'Un torneo histórico no se juega en el servidor'; end if; -- (replanteo 80)
  if (select approval from events where id = m.event_id) <> 'approved' then   -- (replanteo 175)
    raise exception 'El torneo todavía no está aprobado: sus partidas no se inician' using errcode = 'V3901';
  end if;$b$],
  [$a$elegí otro o esperá a que se libere$a$, $b$elige otro o espera a que se libere$b$],
  [$a$  if not server_is_free(p_server, 'official') then$a$,
   $b$  if not exists (select 1 from game_servers where id = p_server) then   -- (replanteo 175) decía "ya no está libre"
    raise exception 'No existe ese servidor' using errcode = 'P0002';
  end if;
  if not server_is_free(p_server, 'official') then$b$]
]);

-- Un torneo oculto (pendiente de otro, en testing) responde como uno que no existe; su reserva tampoco se ve, y la web
-- no ofrece iniciar las partidas de uno sin aprobar.
select pg_temp.reemplazar('public.event_create_historic_team(uuid,text,text)', array[
  [$a$  select * into e from events where id = p_event;
  if not found then raise exception 'No existe ese torneo' using errcode = 'P0002'; end if;$a$,
   $b$  select * into e from events where id = p_event;
  if not found or not event_visible(p_event) then raise exception 'No existe ese torneo' using errcode = 'P0002'; end if;   -- (replanteo 175)$b$]
]);
select pg_temp.reemplazar('public.event_resubmit(uuid)', array[
  [$a$  if not found then raise exception 'No existe ese torneo' using errcode = 'P0002'; end if;$a$,
   $b$  if not found or not event_visible(p_event) then raise exception 'No existe ese torneo' using errcode = 'P0002'; end if;   -- (replanteo 175)$b$]
]);
select pg_temp.reemplazar('public.match_booking(uuid)', array[
  [$a$  if m.id is null or m.kind not in ('official', 'pcw') then return null; end if;$a$,
   $b$  if m.id is null or m.kind not in ('official', 'pcw') then return null; end if;
  if m.event_id is not null and not event_visible(m.event_id) then return null; end if;   -- (replanteo 175)$b$],
  [$a$    'can_start', m.kind = 'official' and v_manage and m.team1 is not null$a$,
   $b$    'can_start', m.kind = 'official' and v_manage and (select approval from events where id = m.event_id) = 'approved'
                 and m.team1 is not null$b$]
]);

-- =====================================================================================================
-- 5. Avisos de lo que se borra, y el "por aprobar" resuelto
-- =====================================================================================================
create function public.tg_events_gone_notifications() returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- (replanteo 175) un torneo borrado no deja avisos que llevan a "no existe"; queda el de cancelado (sin link)
  delete from notifications n using gone g
   where n.data->'event'->>'id' = g.id::text and n.type <> 'event_cancelled';
  return null;
end $$;
create trigger events_gone_notifications after delete on public.events
  referencing old table as gone for each statement execute function public.tg_events_gone_notifications();

create function public.tg_matches_gone_notifications() returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- (replanteo 175) lo mismo con las partidas y los mixes borrados; queda el aviso de mix borrado
  delete from notifications n using gone g
   where n.data->>'match_id' = g.id::text and n.type <> 'mix_deleted';
  return null;
end $$;
create trigger matches_gone_notifications after delete on public.matches
  referencing old table as gone for each statement execute function public.tg_matches_gone_notifications();

-- Los que ya quedaron huérfanos, una vez.
delete from notifications n
 where n.type <> 'event_cancelled' and n.data->'event'->>'id' is not null
   and not exists (select 1 from events e where e.id::text = n.data->'event'->>'id');
delete from notifications n
 where n.type <> 'mix_deleted' and n.data->>'match_id' is not null
   and not exists (select 1 from matches m where m.id::text = n.data->>'match_id');

select pg_temp.reemplazar('public.event_review(uuid,boolean,text)', array[
  [$a$Para rechazarlo escribí el motivo$a$, $b$Para rechazarlo escribe el motivo$b$],
  [$a$  perform notify(array[e.organizer_id], 'event_reviewed',$a$,
   $b$  -- (replanteo 175) el "por aprobar" de los demás queda resuelto
  update notifications set resolution = case when p_approve then 'accepted' else 'rejected' end, read_at = coalesce(read_at, now())
   where type = 'admin_event_review' and resolution is null and data->'event'->>'id' = p_event::text;
  perform notify(array[e.organizer_id], 'event_reviewed',$b$]
]);

-- =====================================================================================================
-- 6. Imágenes denunciadas y quitar foto
-- =====================================================================================================
select pg_temp.reemplazar('public.profile_media_reports_admin(text,text,text,text,integer,integer)', array[
  [$a$if not coalesce(is_moderator(), false) then raise exception 'Solo moderadores y admins' using errcode = '42501'; end if;$a$,
   $b$if not coalesce(is_support(), false) then raise exception 'Solo soporte, moderadores y admins' using errcode = '42501'; end if;   -- (replanteo 175)$b$]
]);
select pg_temp.reemplazar('public.profile_media_report_resolve(uuid,text)', array[
  [$a$if not coalesce(is_moderator(), false) then raise exception 'Solo moderadores y admins' using errcode = '42501'; end if;$a$,
   $b$if not coalesce(is_support(), false) then raise exception 'Solo soporte, moderadores y admins' using errcode = '42501'; end if;   -- (replanteo 175)$b$],
  [$a$  update profile_media_reports set status = case$a$,
   $b$  if p_action = 'remove' then   -- (replanteo 175) queda en Actividad del soporte
    perform support_log(case when r.kind = 'cover' then 'cover_remove' else 'photo_remove' end,
                        jsonb_build_object('user_id', r.target, 'kind', r.kind, 'url', r.url, 'report_id', r.id),
                        left('Denuncia: ' || media_report_reason_label(r.reason), 300));
  end if;
  update profile_media_reports set status = case$b$]
]);

select pg_temp.reemplazar('public.staff_remove_photo(uuid,text)', array[
  [$a$declare v_reason text := btrim(coalesce(p_reason, '')); p players; v_avatar text;$a$,
   $b$declare v_reason text := btrim(coalesce(p_reason, '')); p players; v_avatar text; v_custom uuid; o custom_cosmetics;$b$],
  [$a$  if p.photo_url is null and v_avatar is null then$a$,
   $b$  -- (replanteo 175) el avatar propio equipado (VIP) es el que se ve: también se quita
  if p.user_id is not null then
    select avatar_custom into v_custom from user_cosmetics where user_id = p.user_id;
  end if;
  if p.photo_url is null and v_avatar is null and v_custom is null then$b$],
  [$a$  perform notify(array[p.user_id], 'avatar_removed',$a$,
   $b$  if v_custom is not null then
    perform pg_advisory_xact_lock(hashtext('shop:' || p.user_id::text));
    o := custom_cosmetic_clear(v_custom, 'removed', auth.uid());
  end if;
  perform notify(array[p.user_id], 'avatar_removed',$b$],
  [$a$'avatar_url', v_avatar), v_reason);$a$,
   $b$'avatar_url', v_avatar, 'custom_url', o.url), v_reason);$b$],
  [$a$return jsonb_build_object('photo_url', p.photo_url, 'avatar_url', v_avatar);$a$,
   $b$return jsonb_build_object('photo_url', p.photo_url, 'avatar_url', coalesce(v_avatar, o.url));$b$]
]);

-- =====================================================================================================
-- 6b. La lista de torneos sabe si es de draft: anotados, estado y equipos (la web decía "0 equipos" con 61 anotados)
-- =====================================================================================================
do $$
declare v text := rtrim(pg_get_viewdef('public.event_list'::regclass, true), ';');
        a text := E'\n   FROM events e\n     LEFT JOIN teams c ON c.id = e.champion';
begin
  if position(a in v) = 0 then raise exception 'replanteo 175: event_list no termina como se esperaba'; end if;
  v := replace(v, a, E',\n    e.team_source,\n    d.status AS draft_status,\n    d.teams AS draft_teams,\n    d.max_teams AS draft_max_teams,\n'
    || E'    (( SELECT count(*) AS count\n           FROM event_draft_entries x\n          WHERE x.event_id = e.id AND x.status = ''accepted''::text))::integer AS draft_signed_up'
    -- (QA 2026-12-06) para ordenar por fecha: sin inicio, el cierre del draft o de la inscripción (antes iban al final)
    || E',
    COALESCE(e.starts_on, d.signup_closes_at::date, e.registration_closes_at::date) AS sort_date'
    || a || E'\n     LEFT JOIN event_drafts d ON d.event_id = e.id');
  execute 'create or replace view public.event_list with (security_invoker = true) as ' || v;
end $$;

-- =====================================================================================================
-- 8. Segunda tanda de QA, solo del draft (docs/qa/reportes/2026-12-05-draft-resumen.md; decisiones de Daniel, 2026-12-05)
-- =====================================================================================================
-- 8a. Administración › Equipos daba 403 a todos: admin_team_list (security_invoker) contaba team_name_reports, que
--     nadie lee directo. El conteo pasa a una función (solo para moderadores y admins).
create function public.team_name_reports_open(p_team uuid) returns integer
  language sql stable security definer set search_path = public as $$
  select case when coalesce(is_moderator(), false) then
    (select count(*)::int from team_name_reports nr where nr.team_id = p_team and nr.status = 'open') end $$;
comment on function public.team_name_reports_open(uuid) is 'Reportes abiertos del nombre de un equipo, para admin_team_list (null si no es staff). Replanteo 175';

do $$
declare d text := pg_get_viewdef('public.admin_team_list'::regclass, true); n text;
begin
  n := regexp_replace(d, $re$\(\s*SELECT count\(\*\)::integer AS count\s+FROM team_name_reports nr\s+WHERE nr\.team_id = t\.id AND nr\.status = 'open'::text\)$re$,
                      'team_name_reports_open(t.id)');
  if n = d then raise exception 'replanteo 175: admin_team_list cambió de forma'; end if;
  execute 'create or replace view public.admin_team_list with (security_invoker = true) as ' || n;
end $$;

-- 8b. El staff anotado para jugar no gestiona el torneo, salvo un admin (antes solo quedaba afuera del draft: seguía
--     cargando siembra, resultados y W.O. de su propio equipo).
select pg_temp.reemplazar('public.can_manage_event(uuid)', array[
  [$a$  select is_moderator() or exists ($a$, $b$  select (is_moderator() or exists ($b$],
  [$a$and not e.testing)   -- (replanteo 80) testing$a$,
   $b$and not e.testing))   -- (replanteo 80) testing
     -- (replanteo 175) quien está anotado para jugar el draft del torneo no lo gestiona, salvo un admin
     and (coalesce(is_admin(), false) or not exists (
       select 1 from event_draft_entries x where x.event_id = p_event and x.status = 'accepted' and x.player_id = draft_my_player()))$b$]
]);

-- 8c. Cómo se arman los equipos se elige al crear el torneo: antes un PATCH sacaba el draft de un torneo de un admin
--     (dejando la fila huérfana) o pasaba a draft el de un organizador (que terminaba gestionándolo).
select pg_temp.reemplazar('public.tg_events_draft()', array[
  [$a$  if tg_op = 'UPDATE' and new.team_source is distinct from old.team_source
     and (exists (select 1 from event_drafts where event_id = new.id and status <> 'preparing')
          or exists (select 1 from tournament_registrations where event_id = new.id)) then
    raise exception 'Cómo se arman los equipos no se cambia con la inscripción abierta o con equipos inscritos' using errcode = 'V3901';
  end if;$a$,
   $b$  if tg_op = 'UPDATE' and new.team_source is distinct from old.team_source then   -- (replanteo 175)
    raise exception 'Cómo se arman los equipos se elige al crear el torneo: después no se cambia' using errcode = 'V3901';
  end if;$b$]
]);

-- 8d. El soporte quita el logo también de un equipo de draft (la web le mostraba el botón y fallaba).
select pg_temp.reemplazar('public.team_staff_remove_logo(uuid,text)', array[
  [$a$raise exception 'Tenés que iniciar sesión'$a$, $b$raise exception 'Tienes que iniciar sesión' /* replanteo 175 */$b$],
  [$a$select * into t from teams where id = p_team and kind = 'official' for update;$a$,
   $b$select * into t from teams where id = p_team and kind in ('official', 'draft') for update;$b$]
]);

-- 8e. Borrar un torneo con draft borra sus equipos de draft: su torneo era lo único que jugaban (las partidas se van con
--     él). Antes quedaban vivos, sin torneo, ocupando el nombre ("Equipo bant1 10") y con sus reportes abiertos.
create function public.tg_events_gone_draft_teams() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  delete from notifications n
   where n.type = 'admin_team_name_report'
     and (n.data->'team'->>'id')::uuid in (select id from teams where kind = 'draft' and draft_event_id is null);
  delete from teams where kind = 'draft' and draft_event_id is null;
  return null;
end $$;
create trigger events_gone_draft_teams after delete on public.events
  for each statement execute function public.tg_events_gone_draft_teams();
-- Los que ya quedaron sueltos (solo en copias de prueba: la 173 no se desplegó sin la 175).
delete from notifications n
 where n.type = 'admin_team_name_report'
   and (n.data->'team'->>'id')::uuid in (select id from teams where kind = 'draft' and draft_event_id is null);
delete from teams where kind = 'draft' and draft_event_id is null;

-- 8f. Cancelar un torneo con el draft en curso: el draft se cierra (deja de correr el reloj y de responder pausar o
--     elegir), se retiran los avisos abiertos y les llega el aviso a los anotados (antes, a nadie).
create function public.tg_events_cancel_draft() returns trigger
  language plpgsql security definer set search_path = public as $$
declare v_st text;
begin
  select status into v_st from event_drafts where event_id = new.id for update;
  if not found or v_st = 'closed' then return null; end if;
  update event_drafts set status = 'closed', turn_ends_at = null, subs_ends_at = null, paused_at = null, updated_at = now()
   where event_id = new.id;
  update notifications set resolution = 'cancelled'
   where resolution is null
     and (ref like 'draft_invite:' || new.id || ':%' or ref like 'draft_captain:' || new.id || ':%'
          or ref like 'draft_your_turn:' || new.id || ':%');
  if not event_quiet(new.id) then
    perform notify(array(select p.user_id from event_draft_entries x join players p on p.id = x.player_id
                          where x.event_id = new.id and x.status = 'accepted' and p.user_id is not null),
                   'event_cancelled', jsonb_build_object('event', event_ref(new.id)));
  end if;
  return null;
end $$;
create trigger events_cancel_draft after update of status on public.events
  for each row when (new.status = 'cancelled' and old.status is distinct from 'cancelled' and new.team_source = 'draft')
  execute function public.tg_events_cancel_draft();

-- 8g. Baneos y draft, una sola regla (Daniel, 2026-12-05): el baneo no toca la inscripción; al cierre, los baneados
--     quedan fuera; después del cierre, un baneado no acepta ser capitán ni puede ser elegido (la vista previa lo marca
--     y el organizador decide). Antes, en la inscripción el baneo lo sacaba ("Saliste del ranking") y al levantarse
--     volvía como invitado; después del cierre no pasaba nada.
select pg_temp.reemplazar('public.draft_sync_invites(uuid)', array[
  [$a$declare el uuid[]; nuevos uuid[]; fuera uuid[];$a$, $b$declare el uuid[]; nuevos uuid[]; fuera uuid[]; todos uuid[];   -- (replanteo 175)$b$],
  [$a$  select coalesce(array_agg(player_id), '{}') into el from draft_eligible();$a$,
   $b$  -- (replanteo 175) se invita a los del ranking sin baneo; se saca solo a quien salió del ranking, no al baneado.
  select coalesce(array_agg(s.player_id) filter (where not draft_banned(s.player_id)), '{}'), coalesce(array_agg(s.player_id), '{}')
    into el, todos
    from season_live_standings s join players p on p.id = s.player_id
   where s.eligible and p.user_id is not null;$b$],
  [$a$where x.event_id = p_event and x.status in ('invited', 'accepted') and not (x.player_id = any(el))$a$,
   $b$where x.event_id = p_event and x.status in ('invited', 'accepted') and not (x.player_id = any(todos))$b$]
]);

select pg_temp.reemplazar('public.draft_signup(uuid,boolean)', array[
  [$a$  insert into event_draft_entries(event_id, player_id, status, answered_at) values (p_event, v_player, v_st, now())$a$, $b$  -- (replanteo 175) "No juego" sin invitación no guarda nada
  if not p_accept and not exists (select 1 from event_draft_entries where event_id = p_event and player_id = v_player) then
    return v_st;
  end if;
  insert into event_draft_entries(event_id, player_id, status, answered_at) values (p_event, v_player, v_st, now())$b$],
  [$a$  if p_accept and not exists (select 1 from draft_eligible() where player_id = v_player) then$a$,
   $b$  if p_accept and draft_banned(v_player) then   -- (replanteo 175)
    raise exception 'Estás baneado: no te puedes anotar mientras dure el baneo' using errcode = '42501';
  end if;
  if p_accept and not exists (select 1 from draft_eligible() where player_id = v_player) then$b$]
]);

-- Al cierre, los anotados que están baneados quedan fuera (con su aviso).
create function public.draft_drop_banned(p_event uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in update event_draft_entries x set status = 'dropped', answered_at = now()
            where x.event_id = p_event and x.status = 'accepted' and draft_banned(x.player_id)
           returning x.player_id loop
    perform notify(array[(select user_id from players where id = r.player_id)], 'draft_dropped',
                   jsonb_build_object('event', draft_event_json(p_event), 'reason', 'ban'),
                   'draft_dropped:' || p_event || ':' || r.player_id, true);
  end loop;
end $$;
comment on function public.draft_drop_banned(uuid) is 'Saca del draft, al cierre, a los anotados baneados. Replanteo 175';

select pg_temp.reemplazar('public.draft_do_close(uuid)', array[
  [$a$  if d.status <> 'signup' then return d.status; end if;$a$,
   $b$  if d.status <> 'signup' then return d.status; end if;
  perform draft_drop_banned(p_event);   -- (replanteo 175)$b$]
]);

select pg_temp.reemplazar('public.draft_captain_answer(uuid,boolean)', array[
  [$a$  if p_accept then
    update event_draft_captains$a$,
   $b$  if p_accept and draft_banned(v_player) then   -- (replanteo 175)
    raise exception 'Estás baneado: no puedes aceptar ser capitán mientras dure el baneo. Si no llegas, recházalo' using errcode = '42501';
  end if;
  if p_accept then
    update event_draft_captains$b$]
]);

select pg_temp.reemplazar('public.draft_pick(uuid,uuid)', array[
  [$a$  if not found or d.status <> 'picking' then raise exception 'El draft no está corriendo' using errcode = 'V3901'; end if;$a$, $b$  if found and d.status = 'paused' then raise exception 'El draft está en pausa' using errcode = 'V3901'; end if;   -- (replanteo 175)
  if not found or d.status <> 'picking' then raise exception 'El draft no está corriendo' using errcode = 'V3901'; end if;$b$],
  [$a$  if exists (select 1 from event_draft_picks where event_id = p_event and player_id = p_player) then$a$,
   $b$  if draft_banned(p_player) then   -- (replanteo 175)
    raise exception 'Ese jugador está baneado: elige a otro' using errcode = 'V3901';
  end if;
  if exists (select 1 from event_draft_picks where event_id = p_event and player_id = p_player) then$b$]
]);

select pg_temp.reemplazar('public.draft_pick_sub(uuid,uuid)', array[
  [$a$  select pl.nick into v_by from event_draft_picks k$a$,
   $b$  if draft_banned(p_player) then   -- (replanteo 175)
    raise exception 'Ese jugador está baneado: elige a otro' using errcode = 'V3901';
  end if;
  select pl.nick into v_by from event_draft_picks k$b$]
]);

-- Un baneado nunca entra por el reloj (Daniel, 2026-12-06). Al azar, un no baneado del bombo de la ronda; si no queda
-- ninguno, del otro bombo o de los libres; si no queda nadie, el lugar queda vacío y el turno pasa.
create function public.draft_auto_pick(p_event uuid, p_pot text) returns uuid
language sql stable security definer set search_path = public as $$
  select p.player_id from event_draft_pool p
   where p.event_id = p_event and p.pot <> 'captain' and not draft_banned(p.player_id)
     and not exists (select 1 from event_draft_picks k where k.event_id = p_event and k.player_id = p.player_id)
   order by p.pot <> p_pot, random() limit 1
$$;
comment on function public.draft_auto_pick(uuid, text) is 'El jugador que elige el reloj: no baneado, del bombo de la ronda o, si no queda, de los demás. Replanteo 175';

select pg_temp.reemplazar('public.draft_tick(uuid)', array[
  [$a$      select p.player_id into v_pick from event_draft_pool p
       where p.event_id = d.event_id and p.pot = ti.pot
         and not exists (select 1 from event_draft_picks k where k.event_id = d.event_id and k.player_id = p.player_id)
       order by random() limit 1;
      perform draft_apply_pick(d.event_id, v_pick, true);$a$,
   $b$      v_pick := draft_auto_pick(d.event_id, ti.pot);   -- (replanteo 175)
      if v_pick is null then perform draft_next_turn(d.event_id); else perform draft_apply_pick(d.event_id, v_pick, true); end if;$b$]
]);

-- Si al empezar el turno el bombo solo tiene baneados, el capitán no tiene a quién elegir: el reloj elige en el acto.
select pg_temp.reemplazar('public.draft_next_turn(uuid)', array[
  [$a$declare d event_drafts%rowtype; ti record; cap event_draft_captains%rowtype;$a$,
   $b$declare d event_drafts%rowtype; ti record; cap event_draft_captains%rowtype; v_pick uuid;$b$],
  [$a$  update event_drafts set turn_ends_at = now() + make_interval(secs => turn_seconds) where event_id = p_event;$a$,
   $b$  update event_drafts set turn_ends_at = now() + make_interval(secs => turn_seconds) where event_id = p_event;
  if not exists (select 1 from event_draft_pool p where p.event_id = p_event and p.pot = ti.pot and not draft_banned(p.player_id)
                    and not exists (select 1 from event_draft_picks k where k.event_id = p_event and k.player_id = p.player_id)) then
    v_pick := draft_auto_pick(p_event, ti.pot);   -- (replanteo 175)
    if v_pick is null then perform draft_next_turn(p_event); else perform draft_apply_pick(p_event, v_pick, true); end if;
    return;
  end if;$b$]
]);

-- La vista previa marca a los baneados, y el estado le dice al jugador si está baneado (decía "tienes que estar en el ranking").
select pg_temp.reemplazar('public.draft_preview(uuid)', array[
  [$a$can_manage_event(p_event)$a$, $b$draft_manager(p_event) /* replanteo 175 */$b$],
  [$a$'mixes', s.mixes, 'manual', false,$a$, $b$'mixes', s.mixes, 'manual', false, 'banned', draft_banned(s.player_id) /* replanteo 175 */,$b$],
  [$a$'manual', p.manual, 'category', p.pot,$a$, $b$'manual', p.manual, 'banned', draft_banned(p.player_id), 'category', p.pot,$b$]
]);

select pg_temp.reemplazar('public.draft_state(uuid)', array[
  [$a$'turn', d.turn, 'total_turns', 4 * d.teams,$a$, $b$'turn', least(d.turn, 4 * d.teams), 'total_turns', 4 * d.teams,$b$],
  [$a$can_manage_event(p_event)$a$, $b$draft_manager(p_event) /* replanteo 175 */$b$],
  [$a$'eligible', coalesce(v_el.eligible, false) and not draft_banned(v_me),$a$,
   $b$'eligible', coalesce(v_el.eligible, false) and not draft_banned(v_me), 'banned', draft_banned(v_me) /* replanteo 175 */,$b$],
  -- el tablero marca a los baneados: no se eligen (los baneos ya son públicos en el perfil)
  [$a$'team_id', k.team_id, 'sub', k.sub) order by p.place)$a$,
   $b$'team_id', k.team_id, 'sub', k.sub, 'banned', draft_banned(p.player_id) /* replanteo 175 */) order by p.place)$b$]
]);

-- 8h. Quién movió a quién de bombo es del staff: la columna manual de event_draft_pool deja de leerse directo
--     (la clave pública la mostraba). La marca "A mano" de los capitanes sigue en draft_state.
revoke select on public.event_draft_pool from anon, authenticated;
grant select (event_id, player_id, elo, rating, rating_adj, mixes, score, place, pot) on public.event_draft_pool to anon, authenticated;

-- 8i. El aviso de inscripción dice si lo inscribió el draft (decía "Lo hizo el organizador del torneo").
select pg_temp.reemplazar('public.tg_notify_registrations()', array[
  [$a$'registered', tg_op = 'INSERT'));$a$,
   $b$'registered', tg_op = 'INSERT',
                                    'draft', exists (select 1 from events where id = r.event_id and team_source = 'draft')));   -- (replanteo 175)$b$]
]);

-- 8j. El plantel de un equipo de draft son su capitán y sus elegidos (la página del equipo mostraba "Roster 0/10"). Se suman
--     a team_members_view; las demás consultas de la vista filtran team_kind = 'official', así que solo cambia el plantel.
do $$
declare d text := rtrim(pg_get_viewdef('public.team_members_view'::regclass, true), E'; \n');
begin
  if position('event_draft' in d) > 0 then raise exception 'replanteo 175: team_members_view ya tiene el plantel del draft'; end if;
  execute 'create or replace view public.team_members_view with (security_invoker = true) as ' || d || $v$
UNION ALL
 SELECT r.team_id, t.name AS team_name, t.tag AS team_tag, t.kind AS team_kind, r.player_id, p.nick AS alias,
    COALESCE(p.photo_url, ( SELECT d.avatar_url FROM profile_details d WHERE d.user_id = p.user_id)) AS photo_url,
    p.steam_id IS NOT NULL AS has_steam, e.elo, r.role, r.joined_at, NULL::timestamp with time zone AS left_at, true AS active,
    r.is_captain, ( SELECT d.game_role FROM profile_details d WHERE d.user_id = p.user_id) AS game_role, t.logo_url AS team_logo_url
   FROM ( SELECT c.team_id, c.player_id, 'player'::text AS role, c.answered_at AS joined_at, true AS is_captain
           FROM event_draft_captains c
          WHERE c.status = 'accepted' AND c.team_id IS NOT NULL
        UNION ALL
         SELECT k.team_id, k.player_id, CASE WHEN k.sub THEN 'sub'::text ELSE 'player'::text END, k.created_at, false
           FROM event_draft_picks k
          WHERE k.team_id IS NOT NULL) r
     JOIN teams t ON t.id = r.team_id AND t.kind = 'draft'::text
     JOIN players p ON p.id = r.player_id
     LEFT JOIN player_elo e ON e.steam_id = p.steam_id$v$;
end $$;

-- 8k. Lo bajo de la segunda tanda de QA del draft.
select pg_temp.reemplazar('public.draft_add_sub(uuid,uuid,uuid)', array[
  [$a$can_manage_event(p_event)$a$, $b$draft_manager(p_event) /* replanteo 175 */$b$],
  [$a$    raise exception 'El equipo ya tiene % suplentes, el máximo del torneo', e.subs_max using errcode = 'V3901';$a$,
   $b$    raise exception 'El equipo ya tiene %, el máximo del torneo',
      case when e.subs_max = 1 then '1 suplente' else e.subs_max || ' suplentes' end using errcode = 'V3901';$b$],
  -- sumar un libre también es elegirlo: un baneado no entra
  [$a$    raise exception 'Ese jugador no está entre los libres' using errcode = 'V3901';
  end if;$a$,
   $b$    raise exception 'Ese jugador no está entre los libres' using errcode = 'V3901';
  end if;
  if draft_banned(p_player) then   -- (replanteo 175)
    raise exception 'Ese jugador está baneado: elige a otro' using errcode = 'V3901';
  end if;$b$]
]);

-- Fijar a alguien en la categoría donde ya está fijado no cambia nada: no se anota en el registro.
select pg_temp.reemplazar('public.draft_set_category(uuid,uuid,text)', array[
  [$a$can_manage_event(p_event)$a$, $b$draft_manager(p_event) /* replanteo 175 */$b$],
  [$a$  if p_category is null then
    if not exists$a$,
   $b$  if p_category is not null and exists (select 1 from event_draft_overrides where event_id = p_event and player_id = p_player and category = p_category) then
    return;
  end if;
  if p_category is null then
    if not exists$b$],
  -- un baneado no se fija como capitán: no podría aceptar
  [$a$    raise exception 'Rechazó ser capitán (o no respondió a tiempo)' using errcode = 'V3901';
  end if;$a$,
   $b$    raise exception 'Rechazó ser capitán (o no respondió a tiempo)' using errcode = 'V3901';
  end if;
  if p_category = 'captain' and draft_banned(p_player) then   -- (replanteo 175)
    raise exception 'Ese jugador está baneado: no puede ser capitán' using errcode = 'V3901';
  end if;$b$]
]);

-- Un equipo de draft no busca jugadores (el capitán recibía "Solo el capitán o un admin…"); tuteo.
select pg_temp.reemplazar('public.team_update(uuid,text[])', array[
  [$a$raise exception 'Tenés que iniciar sesión'; end if;$a$,
   $b$raise exception 'Tienes que iniciar sesión'; end if;
  if exists (select 1 from teams where id = p_team and kind = 'draft') then   -- (replanteo 175)
    raise exception 'Un equipo de draft no busca jugadores: lo arma el draft' using errcode = 'V3901';
  end if;$b$]
]);
select pg_temp.reemplazar('public.team_rename(uuid,text,text)', array[
  [$a$raise exception 'Tenés que iniciar sesión'; end if;$a$, $b$raise exception 'Tienes que iniciar sesión'; end if;   -- (replanteo 175)$b$]
]);

-- Pendientes no sigue con "Te toca elegir" ni "Fase de suplentes" cuando ya pasaron: se resuelven al elegir y al cerrar.
select pg_temp.reemplazar('public.draft_apply_pick(uuid,uuid,boolean)', array[
  [$a$  perform draft_next_turn(p_event);$a$,
   $b$  update notifications set resolution = case when p_auto then 'expired' else 'accepted' end   -- (replanteo 175)
   where ref = 'draft_your_turn:' || p_event || ':' || d.turn and resolution is null;
  perform draft_next_turn(p_event);$b$]
]);

select pg_temp.reemplazar('public.draft_finish(uuid)', array[
  [$a$  if not found then return; end if;$a$,
   $b$  if not found then return; end if;
  update notifications set resolution = 'expired'   -- (replanteo 175)
   where resolution is null and (ref = 'draft_subs_open:' || p_event or ref like 'draft_your_turn:' || p_event || ':%');$b$]
]);

-- Borrar un torneo con draft avisa también a los anotados (antes, solo a los equipos inscritos, que en un draft
-- existen recién al cerrarlo), como cancelarlo.
select pg_temp.reemplazar('public.tg_notify_events()', array[
  -- un torneo ya cancelado o terminado no avisa "cancelado" otra vez al borrarlo
  [$a$    if old.historic or old.testing or old.approval <> 'approved' then return old; end if;$a$,
   $b$    if old.historic or old.testing or old.approval <> 'approved' or old.status in ('cancelled', 'finished') then return old; end if;   -- (replanteo 175)$b$],
  [$a$    perform notify(array(select unnest(side_users(team_id, old.id)) from tournament_registrations where event_id = old.id),$a$,
   $b$    perform notify(array(select unnest(side_users(team_id, old.id)) from tournament_registrations where event_id = old.id
                         union
                         select p.user_id from event_draft_entries x join players p on p.id = x.player_id   -- (replanteo 175)
                          where x.event_id = old.id and x.status = 'accepted' and p.user_id is not null),$b$]
]);

-- El historial de Moderar equipos registra también los equipos de draft (renombres, logo, capitán).
select pg_temp.reemplazar('public.tg_team_audit_teams()', array[
  [$a$  if new.kind <> 'official' then return null; end if;$a$,
   $b$  if new.kind not in ('official', 'draft') then return null; end if;   -- (replanteo 175)$b$]
]);

-- Un moderador que juega en un equipo no lo modera (Daniel, 2026-12-06, como el staff anotado en un draft): no ve ni
-- resuelve los reportes del nombre de ese equipo (tampoco quién reportó), no le llegan sus avisos y, si es de draft, no
-- le aplica las acciones de Moderar equipos (lo renombra como capitán). Un admin sí.
create function public.team_player_users(p_team uuid) returns uuid[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct pl.user_id) filter (where pl.user_id is not null), '{}')
    from team_members_view v join players pl on pl.id = v.player_id
   where v.team_id = p_team and v.active
$$;
comment on function public.team_player_users(uuid) is 'Las cuentas de los que juegan hoy en el equipo. Replanteo 175';

select pg_temp.reemplazar('public.team_name_reports_list(text,text,integer,integer)', array[
  [$a$     where (p_status is null or r.status = p_status)$a$,
   $b$     where (p_status is null or r.status = p_status)
       and (is_admin() or not auth.uid() = any(team_player_users(r.team_id)))   -- (replanteo 175)$b$]
]);

select pg_temp.reemplazar('public.team_name_report_resolve(uuid,text)', array[
  [$a$  if not found then raise exception 'No existe ese reporte' using errcode = 'P0002'; end if;$a$,
   $b$  if not found then raise exception 'No existe ese reporte' using errcode = 'P0002'; end if;
  if not is_admin() and auth.uid() = any(team_player_users(r.team_id)) then   -- (replanteo 175)
    raise exception 'Juegas en ese equipo: lo resuelve otro moderador o un admin' using errcode = '42501';
  end if;$b$]
]);

select pg_temp.reemplazar('public.team_staff_begin(uuid,text,boolean)', array[
  [$a$  if char_length(v_reason) > 300 then raise exception 'El motivo tiene hasta 300 caracteres'; end if;$a$,
   $b$  if t.kind = 'draft' and not is_admin() and auth.uid() = any(team_player_users(t.id)) then   -- (replanteo 175)
    raise exception 'Juegas en ese equipo: lo modera otro moderador o un admin' using errcode = '42501';
  end if;
  if char_length(v_reason) > 300 then raise exception 'El motivo tiene hasta 300 caracteres'; end if;$b$]
]);

-- Nadie reporta el nombre de un equipo en el que juega.
select pg_temp.reemplazar('public.team_name_report(uuid,text,text)', array[
  [$a$  if p_reason not in ('offensive', 'impersonation', 'other') then raise exception 'Motivo desconocido'; end if;$a$,
   $b$  if t.captain_id = auth.uid()
     or exists (select 1 from team_members_view v join players pl on pl.id = v.player_id
                 where v.team_id = p_team and v.active and pl.user_id = auth.uid()) then   -- (replanteo 175)
    raise exception 'Es tu equipo: si el nombre no te gusta, pídele al capitán que lo cambie' using errcode = 'V3901';
  end if;
  if p_reason not in ('offensive', 'impersonation', 'other') then raise exception 'Motivo desconocido'; end if;$b$],
  [$a$    perform notify(notify_staff_ids(), 'admin_team_name_report',$a$,
   $b$    perform notify(array(select x from unnest(notify_staff_ids()) x   -- (replanteo 175) sin el staff que juega en el equipo
                          where not (x = any(team_player_users(p_team)) and (select role from profiles where id = x) <> 'admin')),
                   'admin_team_name_report',$b$]
]);

-- =====================================================================================================
-- 7. Permisos
-- =====================================================================================================
revoke all on function public.draft_resize(uuid) from public, anon, authenticated;
revoke all on function public.draft_drop_banned(uuid), public.draft_auto_pick(uuid, text), public.team_player_users(uuid), public.tg_events_gone_draft_teams(), public.tg_events_cancel_draft()
  from public, anon, authenticated;
revoke all on function public.team_name_reports_open(uuid) from public;
grant execute on function public.team_name_reports_open(uuid) to authenticated, service_role;
revoke all on function public.draft_manager(uuid) from public;
grant execute on function public.draft_manager(uuid) to anon, authenticated, service_role;   -- las políticas del draft la usan también sin sesión
revoke all on function public.tg_events_check(), public.tg_events_gone_notifications(), public.tg_matches_gone_notifications()
  from public, anon, authenticated;

commit;
