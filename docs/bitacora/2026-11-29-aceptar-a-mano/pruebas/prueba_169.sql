-- Prueba del replanteo 169, en una transacción que termina en rollback. Como postgres (o supabase_admin).
-- Uso: { echo '\set ON_ERROR_STOP 1'; echo 'begin;'; grep -vE '^(begin|commit);' supabase/replanteo/169_mm_aceptar_a_mano.sql;
--        cat docs/bitacora/2026-11-29-aceptar-a-mano/pruebas/prueba_169.sql; } | psql ...
-- Usa dos jugadores sin sala abierta y un admin de la base, y deja todo como estaba.
do $$
declare
  u1 record; u2 record; v_admin uuid; v_user uuid; v_lobby uuid; r record; v_mode text;
begin
  -- La historia: nada del VIP automático ni de los reemplazos.
  assert not exists (select 1 from mm_lobby_players lp join mm_lobbies l on l.id = lp.lobby_id
                      where lp.accept_ms is not null and (lp.accepted_at = l.created_at or lp.replaces_user_id is not null)),
         '0 la historia deja afuera al VIP automático y a los reemplazos';
  assert (select count(*) from mm_lobby_players where accept_ms is not null) > 0
      or not exists (select 1 from mm_lobby_players where accepted_at is not null), '0b la historia se rellenó';

  select pr.id as user_id, pl.id as player_id into u1 from profiles pr join players pl on pl.user_id = pr.id
   where mm_active_lobby(pr.id) is null order by pr.id limit 1;
  select pr.id as user_id, pl.id as player_id into u2 from profiles pr join players pl on pl.user_id = pr.id
   where mm_active_lobby(pr.id) is null and pr.id <> u1.user_id order by pr.id limit 1;
  select id into v_admin from profiles where role = 'admin' limit 1;
  select id into v_user from profiles where role = 'user' and id not in (u1.user_id, u2.user_id) limit 1;
  assert u1.user_id is not null and u2.user_id is not null and v_admin is not null and v_user is not null, '1 faltan cuentas';
  select code into v_mode from game_modes order by code limit 1;

  -- Sin el VIP automático para estos dos (si lo tuvieran, el trigger del 89 los aceptaría al entrar).
  insert into mm_lobbies (mode, accept_deadline, created_at) values (v_mode, now() + interval '20 s', now() - interval '300 ms')
    returning id into v_lobby;
  insert into mm_lobby_players (lobby_id, user_id, player_id, team, elo, joined_at)
    values (v_lobby, u1.user_id, u1.player_id, 1, 1000, now()), (v_lobby, u2.user_id, u2.player_id, 2, 1000, now());
  update mm_lobby_players set accepted_at = null where lobby_id = v_lobby;

  -- A los 300 ms: no cuenta, queda anotado, sin error.
  perform set_config('request.jwt.claims', json_build_object('sub', u1.user_id, 'role', 'authenticated')::text, true);
  perform mm_accept();
  select * into r from mm_lobby_players where lobby_id = v_lobby and user_id = u1.user_id;
  assert r.accepted_at is null, '2 antes de 800 ms no acepta';
  assert r.accept_too_fast = 1 and r.accept_ms is null, '2b queda anotado: ' || r.accept_too_fast;
  perform mm_accept();
  assert (select accept_too_fast from mm_lobby_players where lobby_id = v_lobby and user_id = u1.user_id) = 2, '2c suma cada intento';

  -- A los 2,5 s: acepta y guarda cuánto tardó.
  update mm_lobbies set created_at = now() - interval '2500 ms' where id = v_lobby;
  perform mm_accept();
  select * into r from mm_lobby_players where lobby_id = v_lobby and user_id = u1.user_id;
  assert r.accepted_at is not null, '3 acepta';
  assert r.accept_ms between 2400 and 2600, '3b accept_ms: ' || r.accept_ms;
  assert (select status from mm_lobbies where id = v_lobby) = 'accepting', '3c falta el otro: no arranca el veto';

  -- Volver a tocar no cambia nada (ni el tiempo ni los intentos).
  update mm_lobbies set created_at = now() - interval '9 s' where id = v_lobby;
  perform mm_accept();
  select * into r from mm_lobby_players where lobby_id = v_lobby and user_id = u1.user_id;
  assert r.accept_ms between 2400 and 2600 and r.accept_too_fast = 2, '4 tocar de nuevo no cambia el tiempo';

  -- Un usuario común no ve la lista.
  perform set_config('request.jwt.claims', json_build_object('sub', v_user, 'role', 'authenticated')::text, true);
  begin
    perform * from mm_admin_accept_times(30);
    assert false, '5 un usuario común no lista';
  exception when sqlstate '42501' then null;
  end;

  -- El admin ve al jugador con la señal muy_rapido.
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  select * into r from mm_admin_accept_times(30) x where x.user_id = u1.user_id;
  assert r.user_id is not null, '6 aparece en la lista';
  assert r.too_fast >= 2 and 'muy_rapido' = any (r.signals) and r.has_signals, '6b señal muy_rapido: ' || r.signals::text;
  assert r.accepts >= 1 and r.last_at is not null, '6c cuenta la aceptación';
  assert not exists (select 1 from mm_admin_accept_times(30) x where x.user_id = u2.user_id and x.accepts > 0
                      and x.last_at > now() - interval '1 minute'), '6d el que no aceptó no suma';
  assert (select count(*) from mm_admin_accept_times(7)) <= (select count(*) from mm_admin_accept_times(90)), '6e el período filtra';

  raise notice 'prueba_169: todo bien (%, % filas en 90 días)', v_lobby, (select count(*) from mm_admin_accept_times(90));
end $$;
rollback;
