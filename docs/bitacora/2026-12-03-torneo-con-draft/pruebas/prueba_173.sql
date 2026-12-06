-- Prueba del replanteo 173: un draft completo con los jugadores del ranking, en una transacción con rollback (no deja nada).
-- Uso (copia local), con el replanteo en la misma transacción:
--   ( echo 'begin;'; echo 'set local lock_timeout = ''3s'';';
--     grep -v '^begin;$\|^commit;$' supabase/replanteo/173_torneo_con_draft.sql | tr -d '\r';
--     cat docs/bitacora/2026-12-03-torneo-con-draft/pruebas/prueba_173.sql ) \
--   | docker exec -i supabase_db_v34frag-api psql -U postgres -v ON_ERROR_STOP=1 -At
-- Termina con rollback. Imprime una línea por comprobación ("ok …" o "FALLA …") y el total.
\set ON_ERROR_STOP 1

create temp table t173 (n serial, ok boolean, what text);
create function pg_temp.check(p_ok boolean, p_what text) returns void language sql as $$
  insert into t173(ok, what) values (coalesce(p_ok, false), p_what) $$;
-- Actuar como una cuenta (null: sin sesión).
create function pg_temp.como(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims', case when p_user is null then '' else json_build_object('sub', p_user, 'role', 'authenticated')::text end, true) $$;
-- El mensaje de error de una llamada, o null si no falla.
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
  ev uuid; d event_drafts%rowtype; v jsonb; n int; m int; x record; u uuid; y uuid; caps uuid[]; e text; t uuid; i int;
  nm text := 'Prueba Draft ' || substr(md5(random()::text), 1, 6);   -- único: la copia local puede tener equipos de pruebas a mano
begin
  -- 1. Crear el torneo (como admin: nace aprobado) y configurar el draft: abre la inscripción e invita.
  perform pg_temp.como(adm);
  insert into events(name, template, team_source, subs_max, game_mode) values ('Prueba 173', 'single', 'draft', 1, '5v5') returning id into ev;
  perform draft_configure(ev, 'live', 4, now() + interval '1 hour');   -- (175) máximo 4: los equipos ya no bajan a la potencia de 2
  select * into d from event_drafts where event_id = ev;
  perform pg_temp.check(d.status = 'signup', 'la inscripción se abre al configurar un torneo aprobado');
  select count(*) into n from event_draft_entries where event_id = ev;
  select count(*) into m from draft_eligible();
  perform pg_temp.check(n = m and n >= 34, format('invitados todos los del ranking (%s de %s)', n, m));
  perform pg_temp.check((select count(*) from notifications where type = 'draft_invite' and ref like 'draft_invite:' || ev || ':%') = n,
                        'un aviso draft_invite por invitado');
  perform pg_temp.check(pg_temp.err(format('select event_register(%L, (select id from teams where kind = ''official'' limit 1), ''{}'', ''{}'')', ev)) like 'V3901%',
                        'no se inscriben equipos a mano en un torneo con draft');

  -- 2. Se anotan 34 (como cada uno); uno dice que no.
  for x in select e2.player_id, p.user_id from event_draft_entries e2 join players p on p.id = e2.player_id
            where e2.event_id = ev and p.user_id is distinct from adm order by p.nick limit 35 loop   -- (175) el admin que gestiona no se anota
    perform pg_temp.como(x.user_id);
    i := coalesce(i, 0) + 1;
    perform draft_signup(ev, i <= 34);
  end loop;
  perform pg_temp.check((select count(*) from event_draft_entries where event_id = ev and status = 'accepted') = 34, '34 anotados');
  perform pg_temp.check((select count(*) from event_draft_entries where event_id = ev and status = 'declined') = 1, 'uno no juega');
  perform pg_temp.check((select count(*) from notifications where ref like 'draft_invite:' || ev || ':%' and resolution = 'accepted') = 34,
                        'la invitación queda aceptada en la campana');
  -- Uno que no está en el ranking no se anota.
  perform pg_temp.como((select p.user_id from players p where p.user_id is not null
                         and not exists (select 1 from draft_eligible() el where el.player_id = p.id) limit 1));
  perform pg_temp.check(pg_temp.err(format('select draft_signup(%L, true)', ev)) like 'V3901%ranking%', 'sin ranking no se anota');

  -- 3. Vista previa en vivo: 34 ÷ 5 = 6, con máximo 4.
  perform pg_temp.como(adm);
  v := draft_preview(ev);
  perform pg_temp.check((v->>'teams')::int = 4 and (v->>'pot_each')::int = 3, format('vista previa: %s equipos, %s por bombo', v->>'teams', v->>'pot_each'));
  perform pg_temp.como(null);
  perform pg_temp.check(pg_temp.err(format('select draft_preview(%L)', ev)) like '42501%', 'la vista previa es solo para quien gestiona');

  -- 4. Cierre: foto y categorías.
  perform pg_temp.como(adm);
  perform pg_temp.check(draft_close_signup(ev) = 'built', 'cierre: armado');
  select string_agg(pot || '=' || c, ' ' order by pot) into e from (select pot, count(*) c from event_draft_pool where event_id = ev group by pot) z;
  perform pg_temp.check(e = 'captain=4 free=10 pot1=12 pot2=12' or e = 'captain=4 free=6 pot1=12 pot2=12',
                        'categorías: ' || e);
  perform pg_temp.check(not exists (select 1 from event_draft_pool a join event_draft_pool b on a.event_id = b.event_id
                                     where a.event_id = ev and a.place < b.place and a.score < b.score), 'el puesto sigue el puntaje');
  perform pg_temp.check(pg_temp.err(format('select draft_signup(%L, false)', ev)) like 'V3404%', 'después del cierre no se baja solo');

  -- 5. Mover de categoría: el último de malos a intermedios; baja el último sin fijar de intermedios.
  select player_id into u from event_draft_pool where event_id = ev and pot = 'pot2' order by place desc limit 1;
  select player_id into y from event_draft_pool where event_id = ev and pot = 'pot1' order by place desc limit 1;
  perform draft_set_category(ev, u, 'pot1');
  perform pg_temp.check((select pot from event_draft_pool where event_id = ev and player_id = u) = 'pot1'
                        and (select manual from event_draft_pool where event_id = ev and player_id = u), 'el movido queda en intermedios y fijo');
  perform pg_temp.check((select pot from event_draft_pool where event_id = ev and player_id = y) = 'pot2', 'baja el último sin fijar de intermedios');
  perform pg_temp.check((select count(*) from event_draft_pool where event_id = ev and pot = 'pot1') = 12, 'intermedios sigue con 12');
  perform draft_set_category(ev, u, null);
  perform pg_temp.check((select pot from event_draft_pool where event_id = ev and player_id = u) = 'pot2'
                        and (select pot from event_draft_pool where event_id = ev and player_id = y) = 'pot1', 'volver al del puntaje deshace el cambio');
  perform pg_temp.check((select count(*) from event_draft_override_log where event_id = ev) = 2, 'los dos cambios quedan en el registro');
  -- Capitanes llenos de fijados: el quinto se rechaza.
  for x in select player_id from event_draft_pool where event_id = ev and pot = 'pot1' order by place limit 4 loop
    perform draft_set_category(ev, x.player_id, 'captain');
  end loop;
  select player_id into u from event_draft_pool where event_id = ev and pot = 'pot1' order by place limit 1;
  perform pg_temp.check(pg_temp.err(format('select draft_set_category(%L, %L, ''captain'')', ev, u)) like 'V3901%', 'categoría llena de fijados: rechazado');
  for x in select player_id from event_draft_overrides where event_id = ev loop
    perform draft_set_category(ev, x.player_id, null);
  end loop;
  perform pg_temp.check((select count(*) from event_draft_pool where event_id = ev and manual) = 0, 'sin fijados');

  -- 6. Capitanes: uno rechaza y sube el siguiente; los demás aceptan; listo con 4 equipos.
  perform draft_invite_captains(ev);
  select array_agg(player_id order by place) into caps from event_draft_pool where event_id = ev and pot = 'captain';
  perform pg_temp.check((select count(*) from event_draft_captains where event_id = ev and status = 'invited') = 4, '4 avisos de capitán');
  perform pg_temp.como((select user_id from players where id = caps[2]));
  perform draft_captain_answer(ev, false);
  perform pg_temp.check((select pot from event_draft_pool where event_id = ev and player_id = caps[2]) = 'pot1', 'el que rechaza queda de jugador');
  perform pg_temp.check((select count(*) from event_draft_captains where event_id = ev and status = 'invited') = 4, 'sube el siguiente con su aviso');
  for x in select c.player_id, p.user_id from event_draft_captains c join players p on p.id = c.player_id
            where c.event_id = ev and c.status = 'invited' loop
    perform pg_temp.como(x.user_id);
    perform draft_captain_answer(ev, true);
  end loop;
  select * into d from event_drafts where event_id = ev;
  perform pg_temp.check(d.status = 'ready', 'con los 4 aceptados: listo');
  perform pg_temp.check((select count(*) from teams where draft_event_id = ev and kind = 'draft') = 4, '4 equipos de draft');
  perform pg_temp.check((select p.score from event_draft_captains c join event_draft_pool p using (event_id, player_id) where c.event_id = ev and c.pick_order = 1)
                        = (select min(p.score) from event_draft_captains c join event_draft_pool p using (event_id, player_id) where c.event_id = ev and c.status = 'accepted'),
                        'elige primero el capitán de menor puntaje');

  perform pg_temp.como(adm);
  perform pg_temp.check(pg_temp.err(format('select event_generate(%L)', ev)) is not null, 'el fixture no se genera antes de cerrar el draft');
  -- La guarda propia del 173 (un draft sin cerrar con equipos inscritos a mano no se puede dar, pero por si acaso).
  perform pg_temp.check(pg_temp.err(format('update events set status = ''in_progress'' where id = %L', ev)) like 'V3901%draft%', 'guarda: no pasa a en curso con el draft abierto');

  -- 7. Nombre: el capitán lo cambia sin esperar; no uno de un equipo oficial activo.
  select c.team_id, p.user_id into t, u from event_draft_captains c join players p on p.id = c.player_id where c.event_id = ev and c.pick_order = 1;
  perform pg_temp.como(u);
  perform team_rename(t, nm, 'PDF');
  perform team_rename(t, nm || ' 2', 'PDF');
  perform pg_temp.check((select name from teams where id = t) = nm || ' 2', 'el capitán cambia el nombre dos veces seguidas');
  perform pg_temp.check(pg_temp.err(format('select team_rename(%L, %L, ''XX'')', t,
                          (select name from teams where kind = 'official' and dissolved_at is null limit 1))) like 'V3901%', 'nombre de un oficial: rechazado');
  perform pg_temp.como(adm);
  perform pg_temp.check(team_name_taken(lower(nm) || ' 2', null), 'el nombre de draft activo cuenta como usado');
  perform pg_temp.check(pg_temp.err(format('select team_create(%L, ''PD2'')', nm || ' 2')) like 'V3901%', 'no se crea un oficial con ese nombre');

  -- 8. Draft: turno del capitán 1; bombo equivocado, turno ajeno, elección y turnos vencidos.
  perform draft_start(ev);
  select * into d from event_drafts where event_id = ev;
  perform pg_temp.check(d.status = 'picking' and d.turn = 1 and d.turn_ends_at > now(), 'empieza en el turno 1 con reloj');
  perform pg_temp.como(u);
  perform pg_temp.check(pg_temp.err(format('select draft_pick(%L, (select player_id from event_draft_pool where event_id = %L and pot = ''pot2'' limit 1))', ev, ev))
                        like 'V3901%bombo%', 'no elige del bombo 2 en la ronda 1');
  select player_id into y from event_draft_pool where event_id = ev and pot = 'pot1' order by place limit 1;
  perform draft_pick(ev, y);
  perform pg_temp.check((select team_id from event_draft_picks where event_id = ev and player_id = y) = t, 'elige del bombo 1');
  perform pg_temp.check(exists (select 1 from notifications where type = 'draft_picked' and ref = 'draft_picked:' || ev || ':' || y), 'aviso al elegido');
  perform pg_temp.check(pg_temp.err(format('select draft_pick(%L, (select player_id from event_draft_pool where event_id = %L and pot = ''pot1'' order by place desc limit 1))', ev, ev))
                        like 'V3901%turno%', 'no elige fuera de su turno');
  perform pg_temp.como(adm);
  perform draft_pause(ev);
  perform pg_temp.check((select status from event_drafts where event_id = ev) = 'paused', 'pausa');
  perform draft_resume(ev);
  perform pg_temp.como(null);
  for i in 2 .. 16 loop
    -- (replanteo 175) antes del turno 15, se banea a todos los que quedan en el bombo 2: el 15 (vencido) y el 16 (en el acto)
    -- eligen a un no baneado de otra categoría, nunca a un baneado.
    if i = 15 and to_regprocedure('public.draft_auto_pick(uuid,text)') is not null then
      perform pg_temp.como(adm);
      perform ban_create(p.player_id, null, 'other', 'QA 175 turno', now() + interval '1 hour') from event_draft_pool p
       where p.event_id = ev and p.pot = 'pot2' and not exists (select 1 from event_draft_picks k where k.event_id = ev and k.player_id = p.player_id);
      perform pg_temp.como(null);
    end if;
    update event_drafts set turn_ends_at = now() - interval '1 second' where event_id = ev;
    perform draft_tick(ev);
    if i = 15 and to_regprocedure('public.draft_auto_pick(uuid,text)') is not null then
      perform pg_temp.check((select count(*) from event_draft_picks where event_id = ev and not sub) = 16
                            and (select status from event_drafts where event_id = ev) = 'subs',
                            'con la 175: el turno sin elegibles se resuelve en el acto, sin esperar el reloj');
      perform pg_temp.check(not exists (select 1 from event_draft_picks k where k.event_id = ev and draft_banned(k.player_id))
                            and exists (select 1 from event_draft_picks k join event_draft_pool p on p.event_id = k.event_id and p.player_id = k.player_id
                                         where k.event_id = ev and k.turn = 16 and p.pot <> 'pot2'),
                            'con la 175: el reloj nunca elige a un baneado; sin elegibles en el bombo, elige de otra categoría');
      update bans set lifted_at = now() where description = 'QA 175 turno' and lifted_at is null;
    end if;
  end loop;
  perform pg_temp.check((select count(*) from event_draft_picks where event_id = ev and not sub) = 16 and
                        (select count(*) from event_draft_picks where event_id = ev and auto) = 15, '16 elecciones, 15 al azar por el reloj');
  perform pg_temp.check(not exists (select 1 from event_draft_captains c where c.event_id = ev and c.status = 'accepted' and
          ((select count(*) from event_draft_picks k where k.event_id = ev and k.captain_id = c.player_id and k.pot = 'pot1' and not k.sub) <> 2
        or (select count(*) from event_draft_picks k where k.event_id = ev and k.captain_id = c.player_id and k.pot = 'pot2' and not k.sub) <> 2)),
        'cada equipo tiene 2 del bombo 1 y 2 del bombo 2');
  perform pg_temp.check(not exists (select 1 from event_draft_picks k join event_draft_captains c on c.event_id = k.event_id and c.player_id = k.captain_id
                                     cross join lateral draft_turn_info(4, k.turn) ti where k.event_id = ev and not k.sub and ti.pick_order <> c.pick_order),
                        'serpiente: cada turno lo eligió el capitán que tocaba');
  select * into d from event_drafts where event_id = ev;
  perform pg_temp.check(d.status = 'subs' and d.subs_ends_at > now(), 'fase de suplentes abierta');
  perform pg_temp.check((select count(*) from notifications where type = 'draft_subs_open' and ref = 'draft_subs_open:' || ev) = 4, 'aviso a los 4 capitanes');

  -- 9. Suplentes: el primero se lo queda.
  select player_id into y from draft_free_players(ev) player_id limit 1;
  perform pg_temp.como(u);
  perform draft_pick_sub(ev, y);
  perform pg_temp.como((select p.user_id from event_draft_captains c join players p on p.id = c.player_id where c.event_id = ev and c.pick_order = 2));
  perform pg_temp.check(pg_temp.err(format('select draft_pick_sub(%L, %L)', ev, y)) like 'V3901%Ya lo eligió%', 'el segundo que lo elige: "Ya lo eligió"');
  perform pg_temp.como(u);
  perform pg_temp.check(pg_temp.err(format('select draft_pick_sub(%L, (select player_id from draft_free_players(%L) player_id limit 1))', ev, ev)) like 'V3901%', 'con subs_max lleno no elige otro');
  -- Vence el plazo: se cierra e inscribe.
  perform pg_temp.como(null);
  update event_drafts set subs_ends_at = now() - interval '1 second' where event_id = ev;
  perform draft_tick(ev);
  perform pg_temp.check((select status from event_drafts where event_id = ev) = 'closed', 'al vencer la fase de suplentes, cerrado');
  if to_regprocedure('public.draft_auto_pick(uuid,text)') is not null then
    perform pg_temp.check(not exists (select 1 from notifications where resolution is null and (ref = 'draft_subs_open:' || ev or ref like 'draft_your_turn:' || ev || ':%')),
                          'con la 175: al cerrar, Pendientes ya no muestra la fase de suplentes ni turnos');
  end if;
  perform pg_temp.check((select count(*) from tournament_registrations where event_id = ev) = 4, '4 equipos inscritos');
  perform pg_temp.check((select count(*) from tournament_registration_players where event_id = ev and role = 'active') = 20
                        and (select count(*) from tournament_registration_players where event_id = ev and role = 'sub') = 1, '20 activos y 1 suplente');
  perform pg_temp.check(cardinality((select seeds from events where id = ev)) = 4, 'siembra con los 4');

  -- 10. El organizador suma un libre a un equipo sin suplente.
  perform pg_temp.como(adm);
  select team_id into t from event_draft_captains where event_id = ev and pick_order = 3;
  -- (replanteo 175) un baneado no se suma
  if to_regprocedure('public.draft_manager(uuid)') is not null then
    select player_id into y from draft_free_players(ev) player_id offset 1 limit 1;
    perform ban_create(y, null, 'other', 'QA 175', now() + interval '1 hour');
    perform pg_temp.check(pg_temp.err(format('select draft_add_sub(%L, %L, %L)', ev, t, y)) like 'V3901%baneado%', 'con la 175, un baneado no se suma de suplente');
  end if;
  select player_id into y from draft_free_players(ev) player_id limit 1;
  perform draft_add_sub(ev, t, y);
  perform pg_temp.check(exists (select 1 from tournament_registration_players where event_id = ev and team_id = t and player_id = y and role = 'sub'), 'libre sumado de suplente');

  perform pg_temp.check(not exists (select 1 from notifications where type = 'event_lineup' and data->'event'->>'id' = ev::text),
                        'a los del draft no les llega event_lineup (ya les avisó el draft)');
  -- un capitán que no es admin (un admin anotado sigue gestionando el draft: replanteo 175)
  select c.team_id, p.user_id into t, u from event_draft_captains c join players p on p.id = c.player_id
    left join profiles r on r.id = p.user_id
   where c.event_id = ev and c.team_id is not null and coalesce(r.role, 'user') <> 'admin' order by c.pick_order limit 1;
  perform pg_temp.como(u);
  perform pg_temp.check(pg_temp.err(format('select event_unregister(%L, %L)', ev, t))
                        like '42501%', 'el capitán no da de baja su equipo del draft');
  perform pg_temp.como(adm);

  -- El torneo sigue como cualquiera: el fixture se genera.
  perform event_generate(ev);
  perform pg_temp.check((select status from events where id = ev) = 'in_progress'
                        and (select count(*) from matches where event_id = ev) >= 2, 'con el draft cerrado, el fixture se genera');

  -- 11. Estado público sin sesión.
  perform pg_temp.como(null);
  v := draft_state(ev);
  perform pg_temp.check(v->>'status' = 'closed' and jsonb_array_length(v->'captains') = 4 and jsonb_array_length(v->'picks') = 18, 'draft_state sin sesión');

  -- 12. Reportar el nombre y resolverlo.
  perform pg_temp.como((select user_id from players where id = caps[2]));
  y := team_name_report(t, 'offensive', 'prueba');
  perform pg_temp.check(pg_temp.err(format('select team_name_report(%L, ''other'')', t)) like 'V3901%', 'no se reporta dos veces el mismo nombre');
  perform pg_temp.como(adm);
  perform pg_temp.check((team_name_reports_list('open', null, 20, 0)->>'total')::int >= 1, 'el reporte sale en la lista');
  perform pg_temp.check((select name_reports_open from admin_team_list where id = t) = 1, 'Moderar equipos ve el equipo de draft con su reporte');
  perform team_staff_rename(t, nm || ' moderado', 'NM', 'prueba');
  perform pg_temp.check((select status from team_name_reports where id = y) = 'renamed', 'al cambiar el nombre, el reporte queda como cambiado');

  -- 13. Sin cupo: un torneo con menos de 10 anotados.
  perform pg_temp.check(pg_temp.err($q$insert into events(name, template, team_source, subs_max, game_mode) values ('Prueba 173 g', 'groups', 'draft', 1, '5v5')$q$)
                        like 'V3901%eliminación directa o doble%', 'con draft no se juega en grupos');
  insert into events(name, template, team_source, subs_max, game_mode) values ('Prueba 173 b', 'double', 'draft', 1, '5v5') returning id into ev;
  perform draft_configure(ev, 'turns', 8, now() + interval '1 hour');
  perform pg_temp.check((select turn_seconds from event_drafts where event_id = ev) = 14400, 'por turnos: 4 h por defecto');
  perform pg_temp.check(draft_close_signup(ev) = 'short', 'sin anotados: sin cupo');
  perform draft_extend_signup(ev, now() + interval '2 hours');
  perform pg_temp.check((select status from event_drafts where event_id = ev) = 'signup', 'alargar vuelve a abrir');
  -- 14. Al borrar el torneo, sus avisos del draft dejan de estar pendientes.
  perform pg_temp.check(exists (select 1 from notifications where ref like 'draft\_invite:' || ev || ':%' and resolution is null), 'el torneo b invitó');
  delete from events where id = ev;
  perform pg_temp.check(not exists (select 1 from notifications where ref like 'draft\_%:' || ev || '%' and resolution is null),
                        'borrado el torneo, sus invitaciones quedan canceladas');
end $$;

select case when ok then 'ok   ' else 'FALLA' end || ' ' || n || '. ' || what from t173 order by n;
select format('%s de %s bien', count(*) filter (where ok), count(*)) from t173;
rollback;
