-- Prueba del replanteo 175 (arreglos de la primera tanda de QA), en una transacción con rollback (no deja nada).
-- Uso (copia local, con la 173 y la 175 aplicadas):
--   ( echo 'begin;'; echo 'set local lock_timeout = ''3s'';';
--     cat docs/bitacora/2026-12-05-arreglos-qa/pruebas/prueba_175.sql ) \
--   | docker exec -i supabase_db_v34frag-api psql -U postgres -v ON_ERROR_STOP=1 -At
-- Termina con rollback. Imprime una línea por comprobación ("ok …" o "FALLA …") y el total.
\set ON_ERROR_STOP 1

create temp table t175 (n serial, ok boolean, what text);
create function pg_temp.check(p_ok boolean, p_what text) returns void language sql as $$
  insert into t175(ok, what) values (coalesce(p_ok, false), p_what) $$;
create function pg_temp.como(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims', case when p_user is null then '' else json_build_object('sub', p_user, 'role', 'authenticated')::text end, true) $$;
create function pg_temp.err(p_sql text) returns text language plpgsql as $$
begin
  execute p_sql;
  return null;
exception when others then
  return sqlstate || ' ' || sqlerrm;
end $$;

do $$
declare
  adm uuid := (select id from profiles where role = 'admin' and exists (select 1 from players pl where pl.user_id = profiles.id) order by id limit 1);
  adm2 uuid := (select id from profiles where role = 'admin' and exists (select 1 from players pl where pl.user_id = profiles.id) order by id offset 1 limit 1);
  modr uuid := (select id from profiles where role = 'moderator' and exists (select 1 from players pl where pl.user_id = profiles.id) order by id limit 1);
  sup uuid := (select id from profiles where role = 'support' and exists (select 1 from players pl where pl.user_id = profiles.id) order by id limit 1);
  org uuid := (select id from profiles where role = 'organizer' and exists (select 1 from players pl where pl.user_id = profiles.id) order by id limit 1);
  ev uuid; ev2 uuid; b uuid; e text; v jsonb; d event_drafts%rowtype; me uuid; t1 uuid; t2 uuid; m uuid; n int;
  ev3 uuid; bp uuid; cp uuid; dt uuid;
begin
  -- 1. Baneos
  perform pg_temp.como(modr);
  e := pg_temp.err(format('select ban_create(null, %L, ''other'', ''QA 175'', %L)', '76561190000017501', now() + interval '2 years'));
  perform pg_temp.check(e like '42501%un año%', 'un moderador no banea por dos años: ' || coalesce(e, 'pasó'));
  e := pg_temp.err(format('select ban_create(null, %L, ''other'', ''QA 175'', %L)', '76561190000017501', '9999-12-31'));
  perform pg_temp.check(e like '42501%', 'ni hasta el 9999');
  b := ban_create(null, '76561190000017502', 'other', 'QA 175', now() + interval '30 days');
  perform pg_temp.check(b is not null, 'sí por 30 días');
  e := pg_temp.err(format('select ban_update(%L, null, null, %L)', b, now() + interval '400 days'));
  perform pg_temp.check(e like '42501%', 'y no lo alarga a más de un año');
  e := pg_temp.err('select ban_create(null, null, null, null, now() + interval ''1 day'')');
  perform pg_temp.check(e like '%Elige una ficha%', 'mensaje en tuteo: ' || coalesce(e, ''));
  perform pg_temp.como(adm);
  perform pg_temp.check(pg_temp.err(format('select ban_create(null, %L, ''other'', ''QA 175'', %L)', '76561190000017503', now() + interval '2 years')) is null,
                        'un admin sí banea por dos años');
  perform pg_temp.como(sup);
  e := pg_temp.err(format('select ban_create(null, %L, ''other'', ''QA 175'', %L)', '76561190000017504',
                          now() + make_interval(mins => (select support_ban_max_minutes from site_config where id = 1) + 1)));
  perform pg_temp.check(e like '42501%', 'el soporte no pasa sus minutos ni por uno: ' || coalesce(e, 'pasó'));
  e := pg_temp.err(format('select ban_create(null, %L, ''other'', ''QA 175'', %L)', (76561190000100000 + floor(random() * 99999)::bigint)::text,
                          now() + make_interval(mins => (select support_ban_max_minutes from site_config where id = 1))));
  perform pg_temp.check(e is null, 'y llega justo a sus minutos: ' || coalesce(e, 'ok'));

  -- 2. Draft: un moderador anotado no lo gestiona
  perform pg_temp.como(adm);
  insert into events(name, template, team_source, subs_max, game_mode) values ('Prueba 175', 'single', 'draft', 1, '5v5') returning id into ev;
  perform draft_configure(ev, 'live', 8, now() + interval '1 hour');
  select p.id into me from players p where p.user_id = modr;
  if me is null then
    perform pg_temp.check(false, 'el moderador no tiene ficha: no se prueba el draft');
  else
    insert into event_draft_entries(event_id, player_id, status) values (ev, me, 'accepted')
      on conflict (event_id, player_id) do update set status = 'accepted';
    perform pg_temp.como(modr);
    v := draft_state(ev);
    perform pg_temp.check((v->>'manager')::boolean is false, 'el moderador anotado no es gestor del draft');
    perform pg_temp.check(v->'invitees' = 'null'::jsonb or v->'invitees' is null, 'ni ve la lista de invitados');
    perform pg_temp.check(pg_temp.err(format('select draft_preview(%L)', ev)) like '42501%', 'ni la vista previa con las categorías');
    perform pg_temp.check((select draft_signed_up from event_list where id = ev) = 1 and (select team_source from event_list where id = ev) = 'draft',
                          'la lista de torneos cuenta los anotados del draft');
    update event_draft_entries set status = 'declined' where event_id = ev and player_id = me;
    perform pg_temp.check((draft_state(ev)->>'manager')::boolean, 'si no está anotado, sí lo gestiona');
  end if;
  -- un admin anotado lo sigue gestionando (Daniel, 2026-12-05)
  perform pg_temp.como(adm);
  select p.id into me from players p where p.user_id = adm;
  if me is null then
    perform pg_temp.check(false, 'el admin no tiene ficha: no se prueba el admin anotado');
  else
    insert into event_draft_entries(event_id, player_id, status) values (ev, me, 'accepted')
      on conflict (event_id, player_id) do update set status = 'accepted';
    perform pg_temp.check((draft_state(ev)->>'manager')::boolean, 'el admin anotado sigue gestionando el draft');
    perform pg_temp.check(pg_temp.err(format('select draft_preview(%L)', ev)) is null, 'y ve la vista previa');
    delete from event_draft_entries where event_id = ev and player_id = me;
  end if;
  update event_drafts set status = 'preparing' where event_id = ev;
  e := pg_temp.err(format('select draft_extend_signup(%L, %L)', ev, now() + interval '2 days'));
  perform pg_temp.check(e like '%todavía no está abierta%', 'alargar antes de abrir no dice "ya cerró": ' || coalesce(e, 'pasó'));

  -- 2b. El máximo de equipos se cambia después del cierre, hasta que aceptan los capitanes (Daniel, 2026-12-05)
  perform pg_temp.como(adm);
  insert into events(name, template, team_source, subs_max, game_mode) values ('Prueba 175 draft', 'single', 'draft', 1, '5v5') returning id into ev2;
  perform draft_configure(ev2, 'turns', 8, now() + interval '1 hour');
  update event_drafts set status = 'signup' where event_id = ev2;
  insert into event_draft_entries(event_id, player_id, status)
  select ev2, p.id, 'accepted' from players p where p.user_id is not null and not draft_banned(p.id) order by p.id limit 20
  on conflict (event_id, player_id) do update set status = 'accepted';
  perform draft_close_signup(ev2);
  perform pg_temp.check((select teams from event_drafts where event_id = ev2) = 4, 'con 20 anotados y máximo 8 salen 4 equipos');
  perform draft_configure(ev2, p_max_teams => 3);
  perform pg_temp.check((select teams from event_drafts where event_id = ev2) = 3
                        and (select count(*) from event_draft_pool where event_id = ev2 and pot = 'captain') = 3,
                        'después del cierre, bajar el máximo a 3 deja 3 equipos y 3 capitanes (sin bajar a la potencia de 2)');
  perform draft_configure(ev2, p_max_teams => 4);
  perform pg_temp.check((select teams from event_drafts where event_id = ev2) = 4
                        and (select count(*) from event_draft_pool where event_id = ev2 and pot = 'captain') = 4, 'y subirlo a 4 vuelve a 4');
  e := pg_temp.err(format('select draft_configure(%L, p_max_teams => 8)', ev2));
  perform pg_temp.check(e like '%salen 4 equipos igual%', 'con 20 anotados, 8 no suma equipos y lo dice: ' || coalesce(e, 'pasó'));
  e := pg_temp.err(format('select draft_configure(%L, p_pot_size => 4)', ev2));
  perform pg_temp.check(e like '%bombos se cambia hasta el cierre%', 'los bombos siguen fijos después del cierre: ' || coalesce(e, 'pasó'));
  perform draft_invite_captains(ev2);
  perform draft_configure(ev2, p_max_teams => 2);
  perform pg_temp.check((select count(*) from event_draft_captains where event_id = ev2) = 2, 'con los capitanes invitados, bajar a 2 retira dos invitaciones');
  perform draft_configure(ev2, p_max_teams => 4);
  perform pg_temp.check((select count(*) from event_draft_captains where event_id = ev2 and status = 'invited') = 4, 'y subir a 4 invita a dos más');
  -- (2026-12-06) un baneado no se fija como capitán
  select p.player_id into bp from event_draft_pool p where p.event_id = ev2 and p.pot <> 'captain' order by p.place limit 1;
  perform ban_create(bp, null, 'other', 'QA 175 cap', now() + interval '1 hour');
  e := pg_temp.err(format('select draft_set_category(%L, %L, ''captain'')', ev2, bp));
  perform pg_temp.check(e like 'V3901%baneado%', 'un baneado no se fija como capitán: ' || coalesce(e, 'pasó'));
  update bans set lifted_at = now() where description = 'QA 175 cap' and lifted_at is null;
  update event_draft_captains set status = 'accepted' where event_id = ev2
     and player_id in (select player_id from event_draft_captains where event_id = ev2 order by player_id limit 3);
  e := pg_temp.err(format('select draft_configure(%L, p_max_teams => 2)', ev2));
  perform pg_temp.check(e like '%capitanes que ya aceptaron%', 'no baja de los capitanes que ya aceptaron: ' || coalesce(e, 'pasó'));
  update event_drafts set status = 'ready' where event_id = ev2;
  e := pg_temp.err(format('select draft_configure(%L, p_max_teams => 8)', ev2));
  perform pg_temp.check(e like '%hasta que aceptan todos los capitanes%', 'con todos los capitanes, ya no se cambia: ' || coalesce(e, 'pasó'));

  -- 8. Segunda tanda de QA del draft
  -- 8a. Administración › Equipos: un moderador lee la lista (antes, 403 por team_name_reports)
  perform pg_temp.como(modr);
  perform set_config('role', 'authenticated', true);
  e := pg_temp.err('select count(*) from admin_team_list');
  perform set_config('role', 'postgres', true);
  perform pg_temp.check(e is null, 'un moderador lee admin_team_list: ' || coalesce(e, 'ok'));

  -- 8b, 8c, 8d, 8e, 8f y 8g sobre un draft nuevo
  perform pg_temp.como(adm);
  insert into events(name, template, team_source, subs_max, game_mode) values ('Prueba 175 baneos', 'single', 'draft', 0, '5v5') returning id into ev3;
  perform draft_configure(ev3, 'turns', 4, now() + interval '1 hour');
  update event_drafts set status = 'signup' where event_id = ev3;
  insert into event_draft_entries(event_id, player_id, status)
  select ev3, el.player_id, 'accepted' from draft_eligible() el
   where el.user_id is distinct from modr order by el.player_id limit 12
  on conflict (event_id, player_id) do update set status = 'accepted';
  -- el staff anotado no gestiona el torneo (salvo un admin)
  select p.id into me from players p where p.user_id = modr;
  if me is not null then
    insert into event_draft_entries(event_id, player_id, status) values (ev3, me, 'accepted')
      on conflict (event_id, player_id) do update set status = 'accepted';
    perform pg_temp.como(modr);
    perform pg_temp.check(not can_manage_event(ev3), 'el moderador anotado no gestiona el torneo');
    perform pg_temp.como(adm);
    delete from event_draft_entries where event_id = ev3 and player_id = me;
    perform pg_temp.como(modr);
    perform pg_temp.check(can_manage_event(ev3), 'sin anotarse, sí lo gestiona');
  end if;
  perform pg_temp.como(adm);
  e := pg_temp.err(format('update events set team_source = ''signup'' where id = %L', ev3));
  perform pg_temp.check(e like '%se elige al crear%', 'cómo se arman los equipos no se cambia después: ' || coalesce(e, 'pasó'));
  -- 8k. la hora del draft es futura y se puede quitar
  e := pg_temp.err(format('select draft_configure(%L, p_scheduled_at => now() - interval ''1 hour'')', ev3));
  perform pg_temp.check(e like '%futuro%', 'la hora del draft no acepta el pasado: ' || coalesce(e, 'pasó'));
  perform draft_configure(ev3, p_scheduled_at => now() + interval '2 days');
  perform draft_configure(ev3, p_scheduled_at => '-infinity');
  perform pg_temp.check((select scheduled_at from event_drafts where event_id = ev3) is null, 'la hora del draft se quita');
  -- "No juego" sin invitación no guarda nada
  perform pg_temp.como((select p.user_id from players p where p.user_id is not null
                         and not exists (select 1 from event_draft_entries x where x.event_id = ev3 and x.player_id = p.id) limit 1));
  perform draft_signup(ev3, false);
  perform pg_temp.check(not exists (select 1 from event_draft_entries x where x.event_id = ev3 and x.player_id = draft_my_player()),
                        '"No juego" sin invitación no queda guardado');
  perform pg_temp.como(adm);
  -- el baneo no toca la inscripción, impide anotarse y deja afuera al cierre
  select player_id into bp from event_draft_entries where event_id = ev3 and status = 'accepted' order by player_id limit 1;
  perform ban_create(bp, null, 'other', 'QA 175', now() + interval '1 hour');
  perform draft_sync_invites(ev3);
  perform pg_temp.check((select status from event_draft_entries where event_id = ev3 and player_id = bp) = 'accepted',
                        'un baneo no saca al anotado durante la inscripción');
  perform pg_temp.como((select user_id from players where id = bp));
  e := pg_temp.err(format('select draft_signup(%L, true)', ev3));
  perform pg_temp.check(e like '42501%baneado%', 'el baneado no se anota y se le dice por qué: ' || coalesce(e, 'pasó'));
  perform pg_temp.check((draft_state(ev3)->'me'->>'banned')::boolean, 'el estado le dice que está baneado');
  perform pg_temp.como(adm);
  perform draft_close_signup(ev3);
  perform pg_temp.check((select status from event_draft_entries where event_id = ev3 and player_id = bp) = 'dropped'
                        and not exists (select 1 from event_draft_pool where event_id = ev3 and player_id = bp),
                        'al cierre, el baneado queda fuera');
  perform pg_temp.check(exists (select 1 from notifications where ref = 'draft_dropped:' || ev3 || ':' || bp and data->>'reason' = 'ban'),
                        'y le llega el aviso con el motivo');
  -- un capitán baneado no acepta
  perform draft_invite_captains(ev3);
  select player_id into cp from event_draft_captains where event_id = ev3 order by player_id limit 1;
  perform ban_create(cp, null, 'other', 'QA 175', now() + interval '1 hour');
  perform pg_temp.check((select (x->>'banned')::boolean from jsonb_array_elements(draft_preview(ev3)->'players') x where x->>'player_id' = cp::text),
                        'la vista previa marca al capitán baneado');
  perform pg_temp.como((select user_id from players where id = cp));
  e := pg_temp.err(format('select draft_captain_answer(%L, true)', ev3));
  perform pg_temp.check(e like '42501%baneado%', 'un capitán baneado no acepta: ' || coalesce(e, 'pasó'));
  perform pg_temp.como(adm);
  perform pg_temp.check((select (x->>'banned')::boolean from jsonb_array_elements(draft_state(ev3)->'pool') x where x->>'player_id' = cp::text)
                        and not (select (x->>'banned')::boolean from jsonb_array_elements(draft_state(ev3)->'pool') x where x->>'player_id' <> cp::text limit 1),
                        'el tablero (pool del estado) marca al baneado y solo a él');
  -- cancelar con el draft en curso lo cierra y retira los avisos de capitán
  perform pg_temp.como(adm);
  update events set status = 'cancelled' where id = ev3;
  perform pg_temp.check((select status from event_drafts where event_id = ev3) = 'closed', 'cancelar el torneo cierra el draft');
  perform pg_temp.check(not exists (select 1 from notifications where ref like 'draft_captain:' || ev3 || ':%' and resolution is null),
                        'y retira los avisos de capitán abiertos');
  perform pg_temp.check(pg_temp.err(format('select draft_pause(%L)', ev3)) is not null, 'y ya no se pausa');
  -- el soporte quita el logo de un equipo de draft; borrar el torneo borra sus equipos de draft
  insert into teams(name, tag, owner_id, captain_id, kind, draft_event_id, founded_at, logo_url)
  values ('QA 175 draft ' || substr(md5(random()::text), 1, 6), 'Q175', adm, adm, 'draft', ev3, now(), 'https://example.invalid/l.png')
  returning id into dt;
  perform pg_temp.como(sup);
  e := pg_temp.err(format('select team_staff_remove_logo(%L, ''QA 175 logo'')', dt));
  perform pg_temp.check(e is null and (select logo_url from teams where id = dt) is null, 'el soporte quita el logo de un equipo de draft: ' || coalesce(e, 'ok'));
  perform pg_temp.como(adm);
  delete from events where id = ev3;
  perform pg_temp.check(not exists (select 1 from teams where id = dt), 'borrar el torneo borra sus equipos de draft');
  -- el plantel de un equipo de draft sale de sus elegidos (antes, "Roster 0/10")
  perform pg_temp.check(not exists (select 1 from event_draft_picks k where k.team_id is not null
                                     and not exists (select 1 from team_members_view v where v.team_id = k.team_id and v.player_id = k.player_id)),
                        'team_members_view trae a los elegidos de cada equipo de draft');
  -- un equipo de draft no busca jugadores, y nadie reporta el nombre de su propio equipo
  select id into dt from teams where kind = 'draft' and captain_id is not null and dissolved_at is null limit 1;
  e := pg_temp.err(format('select team_update(%L, array[''player''])', dt));
  perform pg_temp.check(e like '%no busca jugadores%', 'un equipo de draft no busca jugadores: ' || coalesce(e, 'pasó'));
  perform pg_temp.como((select captain_id from teams where id = dt));
  e := pg_temp.err(format('select team_name_report(%L, ''other'', null)', dt));
  perform pg_temp.check(e like '%Es tu equipo%', 'el capitán no reporta el nombre de su equipo: ' || coalesce(e, 'pasó'));
  perform pg_temp.como(adm);
  -- la columna manual no se lee directo
  perform set_config('role', 'anon', true);
  e := pg_temp.err('select manual from event_draft_pool limit 1');
  perform set_config('role', 'postgres', true);
  perform pg_temp.check(e like '42501%', 'la columna manual de event_draft_pool no es pública: ' || coalesce(e, 'pasó'));

  perform pg_temp.como(adm);
  -- borrar un torneo con draft avisa a los anotados; uno ya cancelado no avisa otra vez
  select count(distinct p.user_id) into n from event_draft_entries x join players p on p.id = x.player_id
   where x.event_id = ev2 and x.status = 'accepted' and p.user_id is not null;
  delete from events where id = ev2;
  perform pg_temp.check(n > 0 and (select count(distinct user_id) from notifications where type = 'event_cancelled' and data->'event'->>'id' = ev2::text) = n,
                        'borrar un torneo con draft avisa a los ' || n || ' anotados');
  perform pg_temp.check(not exists (select 1 from notifications where type = 'event_cancelled' and data->'event'->>'id' = ev3::text
                                     group by user_id having count(*) > 1),
                        'borrar un torneo ya cancelado no repite el aviso');
  -- el historial registra los renombres de un equipo de draft
  select id into t1 from teams where kind = 'draft' and dissolved_at is null limit 1;
  update teams set name = 'QA 175 hist ' || substr(md5(random()::text), 1, 6) where id = t1;
  perform pg_temp.check(exists (select 1 from team_audit where team_id = t1 and action = 'renamed'), 'el historial registra el renombre de un equipo de draft');
  -- un moderador no modera el equipo en el que juega (Daniel, 2026-12-06)
  insert into teams(name, tag, owner_id, captain_id, kind, founded_at)
  values ('QA 175 mod ' || substr(md5(random()::text), 1, 6), 'Q175M', modr, modr, 'official', now()) returning id into dt;
  insert into team_members(team_id, player_id, joined_at) values (dt, (select id from players where user_id = modr limit 1), now());
  perform pg_temp.como(org);
  b := team_name_report(dt, 'other', null);
  perform pg_temp.check(not exists (select 1 from notifications where ref = 'admin_team_name_report:' || b and user_id = modr)
                        and exists (select 1 from notifications where ref = 'admin_team_name_report:' || b and user_id = adm),
                        'el aviso del reporte no le llega al moderador que juega en el equipo; al admin sí');
  perform pg_temp.como(modr);
  perform pg_temp.check(not exists (select 1 from jsonb_array_elements(team_name_reports_list('open', null, 100, 0)->'items') x where x->>'id' = b::text),
                        'el moderador no ve el reporte de su equipo (ni quién lo hizo)');
  e := pg_temp.err(format('select team_name_report_resolve(%L, ''dismissed'')', b));
  perform pg_temp.check(e like '42501%Juegas%', 'ni lo resuelve: ' || coalesce(e, 'pasó'));
  perform pg_temp.como(adm);
  perform pg_temp.check(exists (select 1 from jsonb_array_elements(team_name_reports_list('open', null, 100, 0)->'items') x where x->>'id' = b::text),
                        'un admin sí lo ve');

  -- 3. Fechas y cupo
  perform pg_temp.como(adm);
  e := pg_temp.err($q$insert into events(name, template, game_mode, starts_on, ends_on) values ('Prueba 175 b', 'single', '5v5', current_date + 10, current_date + 2)$q$);
  perform pg_temp.check(e like '%terminar antes de empezar%', 'fin antes del inicio: ' || coalesce(e, 'pasó'));
  e := pg_temp.err($q$insert into events(name, template, game_mode, starts_on, registration_closes_at) values ('Prueba 175 c', 'single', '5v5', current_date + 2, now() + interval '5 days')$q$);
  perform pg_temp.check(e like '%cerrar antes de que empiece%', 'cierre después del inicio: ' || coalesce(e, 'pasó'));
  e := pg_temp.err($q$insert into events(name, template, game_mode, registration_closes_at) values ('Prueba 175 d', 'single', '5v5', now() - interval '1 day')$q$);
  perform pg_temp.check(e like '%tiene que ser futuro%', 'cierre en el pasado: ' || coalesce(e, 'pasó'));
  e := pg_temp.err($q$insert into events(name, template, game_mode, config, max_teams) values ('Prueba 175 e', 'swiss', '5v5', '{"size": 8, "stages": 1}', 5)$q$);
  perform pg_temp.check(e like '%suizo se juega con 8%', 'suizo de 8 con cupo 5: ' || coalesce(e, 'pasó'));
  e := pg_temp.err($q$insert into events(name, template, game_mode, config, max_teams) values ('Prueba 175 f', 'groups', '5v5', '{"groups": 4, "advance": 2}', 3)$q$);
  perform pg_temp.check(e like '%hacen falta al menos 12%', '4 grupos con cupo 3: ' || coalesce(e, 'pasó'));
  insert into events(name, template, game_mode, config, max_teams, starts_on, ends_on, registration_closes_at)
    values ('Prueba 175 g', 'swiss', '5v5', '{"size": 8, "stages": 1}', 8, current_date + 5, current_date + 6, now() + interval '1 day') returning id into ev2;
  perform pg_temp.check(ev2 is not null, 'un suizo de 8 con cupo 8 y fechas bien sí');

  -- 4. Iniciar una partida de un torneo pendiente
  perform pg_temp.check(pg_get_functiondef('public.match_start(uuid,uuid,integer)'::regprocedure) like '%todavía no está aprobado%',
                        'match_start mira la aprobación');
  perform pg_temp.check(pg_temp.err(format('select match_start(%L, null, 10)', gen_random_uuid())) like 'P0002%', 'una partida que no existe es 404');

  -- 5. Avisos: el "por aprobar" resuelto y los de un torneo borrado
  perform pg_temp.como(org);
  insert into events(name, template, game_mode) values ('Prueba 175 h', 'single', '5v5') returning id into ev2;
  select count(*) into n from notifications where type = 'admin_event_review' and data->'event'->>'id' = ev2::text;
  perform pg_temp.check(n > 0, format('el torneo del organizador avisa a %s del staff', n));
  perform pg_temp.como(adm);
  perform event_review(ev2, true, null);
  perform pg_temp.check(not exists (select 1 from notifications where type = 'admin_event_review' and data->'event'->>'id' = ev2::text
                                     and (resolution is distinct from 'accepted' or read_at is null)),
                        'aprobado: el "por aprobar" queda aprobado y leído para todos');
  perform pg_temp.check(exists (select 1 from notifications where data->'event'->>'id' = ev2::text), 'el torneo tiene avisos');
  delete from events where id = ev2;
  perform pg_temp.check(not exists (select 1 from notifications where data->'event'->>'id' = ev2::text and type <> 'event_cancelled'),
                        'borrado el torneo, sus avisos se van');

  -- 6. Imágenes denunciadas
  perform pg_temp.como(sup);
  perform pg_temp.check(pg_temp.err('select * from profile_media_reports_admin(''open'', null, null, ''desc'', 1, 0)') is null,
                        'el soporte lista las imágenes denunciadas');
  perform pg_temp.como(null);
  perform pg_temp.check(pg_temp.err('select * from profile_media_reports_admin(''open'', null, null, ''desc'', 1, 0)') like '42501%',
                        'sin sesión, no');
  perform pg_temp.check(pg_get_functiondef('public.staff_remove_photo(uuid,text)'::regprocedure) like '%avatar_custom%',
                        'quitar foto mira el avatar propio');
end $$;

select case when ok then 'ok   ' else 'FALLA' end || ' ' || n || '. ' || what from t175 order by n;
select format('%s de %s bien', count(*) filter (where ok), count(*)) from t175;
rollback;
