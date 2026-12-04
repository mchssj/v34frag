-- Prueba del replanteo 172 y su inversa, en una sola transacción con rollback (no deja nada).
-- Uso (copia local): primero la inversa sin begin/commit en el contenedor, para que no confirme la transacción:
--   grep -v '^begin;$\|^commit;$' docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/172_mm_capitan_en_el_servidor.sql \
--     | docker exec -i supabase_db_v34frag-api sh -c 'cat > /tmp/inversa_172.sql'
--   ( echo 'begin;'; echo 'set local lock_timeout = ''3s'';';
--     grep -v '^begin;$\|^commit;$' supabase/replanteo/172_mm_capitan_en_el_servidor.sql;
--     cat docs/bitacora/2026-12-03-capitan-del-veto-elige-lado/pruebas/prueba_172.sql ) \
--   | docker exec -i supabase_db_v34frag-api psql -U postgres -v ON_ERROR_STOP=1 -At
-- Toma la última sala terminada con capitanes, la vuelve 'assigned' en su servidor con un token de prueba y compara
-- cap1/cap2 de csstv_mm_poll con los SteamID del is_captain de cada equipo. Después, el capitán reemplazado y la inversa.
\set ON_ERROR_STOP 1

create temp table t172 as
select l.id as lobby, l.server_id as server
  from mm_lobbies l
 where l.status = 'finished' and l.server_id is not null and l.match_id is not null
   and (select count(*) from mm_lobby_players lp where lp.lobby_id = l.id and lp.is_captain) = 2
   -- Nunca un servidor con una sala o una reserva en curso (en producción puede haber mixes en vivo).
   and not exists (select 1 from mm_lobbies o where o.server_id = l.server_id and o.status in ('assigned', 'connecting', 'live'))
   and not exists (select 1 from match_bookings b where b.server_id = l.server_id and b.status in ('assigned', 'live', 'between', 'lost'))
 order by l.created_at desc limit 1;

do $$
declare
  r record := (select t from t172 t);
  v text; esperado text; k int; n int := 0;
  fallas text[] := '{}';
begin
  if r is null then raise exception 'prueba 172: no hay una sala terminada con dos capitanes'; end if;
  -- El servidor libre de otras salas y reservas, con un token conocido y sin IP ni vencimiento.
  update mm_lobbies set status = 'finished' where server_id = (r).server and status in ('assigned', 'connecting', 'live');
  update match_bookings set status = 'finished' where server_id = (r).server and status in ('assigned', 'live', 'between', 'lost');
  update game_servers set token_hash = encode(sha256(convert_to('prueba172', 'UTF8')), 'hex'), active = true,
         allowed_ip = null, license_expires_at = null where id = (r).server;
  update mm_lobbies set status = 'assigned' where id = (r).lobby;

  v := csstv_mm_poll('prueba172', 'prueba', null);
  for k in 1 .. 2 loop
    select string_agg(csstv_steam2(x.steam_id), ',') into esperado
      from mm_lobby_players lp join player_steam_all x on x.player_id = lp.player_id
     where lp.lobby_id = (r).lobby and lp.team = k and lp.is_captain;
    n := n + 1;
    if position(E'\ncap' || k || '=' || coalesce(esperado, '') || E'\n' in v || E'\n') = 0 then
      fallas := fallas || format('cap%s: esperado %s, respuesta: %s', k, esperado, v);
    end if;
  end loop;
  raise notice 'respuesta: %', replace(v, E'\n', ' | ');

  -- Capitán del equipo 1 reemplazado: cap1 vacío, cap2 igual.
  insert into mm_replacements (lobby_id, team, replaced_user_id, source, status, token_hash, expires_at)
  select (r).lobby, 1, lp.user_id, 'vote', 'taken', 'prueba172', now() + interval '1 hour'
    from mm_lobby_players lp where lp.lobby_id = (r).lobby and lp.team = 1 and lp.is_captain;
  v := csstv_mm_poll('prueba172', 'prueba', null);
  n := n + 1;
  if position(E'\ncap1=\n' in v || E'\n') = 0 then fallas := fallas || ('cap1 no quedó vacío con el capitán reemplazado: ' || v); end if;
  n := n + 1;
  if position(E'\ncap2=\n' in v || E'\n') > 0 then fallas := fallas || ('cap2 quedó vacío: ' || v); end if;

  -- Sala sin capitanes marcados: los dos vacíos (y la respuesta sigue siendo válida).
  update mm_lobby_players set is_captain = false where lobby_id = (r).lobby;
  v := csstv_mm_poll('prueba172', 'prueba', null);
  n := n + 1;
  if position(E'\ncap1=\ncap2=\n' in v || E'\n') = 0 then fallas := fallas || ('sin capitanes: ' || v); end if;

  if cardinality(fallas) > 0 then raise exception 'prueba 172: % de % fallaron: %', cardinality(fallas), n, array_to_string(fallas, ' || '); end if;
  raise notice 'prueba 172: % de % bien', n, n;
end $$;

-- Inversa: saca cap1/cap2 y la función queda sin la marca.
\i /tmp/inversa_172.sql
do $$
declare d text := pg_get_functiondef('public.csstv_mm_poll(text,text,text)'::regprocedure);
begin
  if position('replanteo 172' in d) > 0 or position('cap1=' in d) > 0 then raise exception 'inversa 172: quedó el cap1'; end if;
  if position('forfeit=' in d) = 0 then raise exception 'inversa 172: se perdió el forfeit'; end if;
  raise notice 'inversa 172: bien';
end $$;

rollback;
