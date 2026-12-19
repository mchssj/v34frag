-- Pruebas del replanteo 191 en la copia local, con el 191 aplicado. No deja nada: termina en rollback.
begin;
create function pg_temp.ok(t text, c boolean) returns void language plpgsql as $$
begin raise notice '%  %', case when c then 'OK ' else 'MAL' end, t; end $$;
do $$
declare s jsonb; l jsonb; me uuid; n34 int; ids uuid[]; v_lobby uuid;
begin
  set local session_replication_role = replica;
  delete from mm_queue;
  update mm_lobbies set status = 'cancelled' where status not in ('finished', 'cancelled');
  -- 60 en v34 y 2 en CS:GO, que entraron después.
  insert into mm_queue (user_id, player_id, mode, elo, joined_at)
    select user_id, id, '5v5', 1000, now() - interval '2 hours' + n * interval '1 second'
      from (select user_id, id, row_number() over (order by id) n from players where user_id is not null) x where n <= 60;
  get diagnostics n34 = row_count;
  insert into mm_queue (user_id, player_id, mode, elo, joined_at)
    select user_id, id, 'csgo_5v5', 3000, now() from (select user_id, id, row_number() over (order by id) n from players where user_id is not null) x where n in (61, 62);
  select array_agg(user_id) into ids from mm_queue where mode = 'csgo_5v5';
  perform pg_temp.ok('hay datos: ' || n34 || ' en v34 y 2 en CS:GO', n34 = 60 and array_length(ids, 1) = 2);
  me := ids[1];
  s := mm_summary();
  perform pg_temp.ok('aviso: buscan por juego', (s #>> '{queue_by_game,v34,size}')::int = 60 and (s #>> '{queue_by_game,csgo,size}')::int = 2);
  perform pg_temp.ok('aviso: activos por juego', (s #>> '{queue_by_game,v34,active_players}')::int = 60 and (s #>> '{queue_by_game,csgo,active_players}')::int = 2);
  perform pg_temp.ok('aviso: CSSO viene en 0', (s #>> '{queue_by_game,csso,size}')::int = 0);
  perform pg_temp.ok('aviso: los niveles suman lo de su juego',
    (select sum((x->>'count')::int) from jsonb_array_elements(s #> '{queue_by_game,csgo,levels}') x) = 2);
  perform pg_temp.ok('aviso: los totales de siempre no cambian', (s->>'size')::int = 62 and (s->>'active_players')::int = 62);
  perform pg_temp.ok('aviso: servidores por juego', s #> '{servers,by_game}' is not null
    and (select sum((v->>'total')::int) from jsonb_each(s #> '{servers,by_game}') e(k, v)) = (s #>> '{servers,total}')::int);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', me, 'role', 'authenticated')::text, true);
  l := mm_my_live(false, 'csgo');
  perform pg_temp.ok('Jugar: lo mismo que el aviso', l->'queue_by_game' = s->'queue_by_game' and l #> '{servers,by_game}' = s #> '{servers,by_game}');
  perform pg_temp.ok('Jugar: los 2 de CS:GO están en la lista aunque v34 pase de 50',
    (select count(*) from jsonb_array_elements(l #> '{queue_activity,players}') x where x->>'mode' = 'csgo_5v5') = 2
    and (select count(*) from jsonb_array_elements(l #> '{queue_activity,players}') x where x->>'mode' = '5v5') = 50);
  perform pg_temp.ok('el aviso entra en pg_notify', octet_length(s::text) < 7000);
  -- Una sala en vivo de CS:GO cuenta solo en CS:GO.
  select id into v_lobby from mm_lobbies where status in ('finished', 'cancelled') and exists (select 1 from mm_lobby_players where lobby_id = mm_lobbies.id) limit 1;
  update mm_lobbies set mode = 'csgo_5v5', status = 'live' where id = v_lobby;
  s := mm_queue_by_game();
  perform pg_temp.ok('sala en vivo: solo en su juego', (s #>> '{csgo,live_matches}')::int = 1 and (s #>> '{v34,live_matches}')::int = 0
    and (s #>> '{csgo,active_players}')::int > 2 and (s #>> '{v34,active_players}')::int = 60);
end $$;
select pg_temp.ok('permisos: solo la API y la base', not has_function_privilege('anon', 'public.mm_queue_by_game()', 'execute') and not has_function_privilege('authenticated', 'public.mm_queue_by_game()', 'execute'));
rollback;
