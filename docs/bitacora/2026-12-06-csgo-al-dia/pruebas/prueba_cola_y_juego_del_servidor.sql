-- Arreglos de la QA del 2026-12-11 en el replanteo 178: la cola por juego, el nombre del modo en el mensaje y el juego de un
-- servidor junto con lo demás en un solo update. Con el 178 al 182 aplicados. No deja nada: termina en rollback.
begin;
do $$
declare
  yo uuid := (select p.user_id from players p join profiles f on f.id = p.user_id where p.user_id is not null and p.steam_id is not null limit 1);
  srv uuid; con_partidas uuid; grupo uuid; m text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', yo, 'role', 'authenticated')::text, true);
  update mm_config set open = true, max_party_size = 5;
  update mm_mode_settings set enabled = true where mode in ('5v5', 'csgo_5v5', 'csgo_2v2');
  delete from mm_queue; delete from mm_party_members;
  update game_servers set mm_enabled = false where game = 'csgo';

  -- 1. Sin servidores de CS:GO no se entra a la cola, aunque haya de v34.
  assert exists (select 1 from game_servers where game = 'v34' and mm_enabled and active), 'la copia no tiene servidores de v34';
  begin perform mm_join('csgo_5v5'); assert false, 'entró sin servidores';
  exception when raise_exception then get stacked diagnostics m = message_text; end;
  assert m = 'Todavía no hay servidores de CS:GO', m;

  -- 2. La región también es la de los servidores de ese juego.
  insert into game_servers (name, token_hash, game, mm_enabled, active, region) values ('QA prueba 1211', 'qa-1211', 'csgo', true, true, 'Chile') returning id into srv;
  begin perform mm_join('csgo_5v5', 'Sudamerica'); assert false, 'entró a una región sin servidores de CS:GO';
  exception when raise_exception then get stacked diagnostics m = message_text; end;
  assert m = 'No hay servidores en esa región', m;

  -- 3. Con un servidor de CS:GO, esas dos puertas se abren (lo que siga es de la cuenta: anticheat, SteamID…).
  begin perform mm_join('csgo_5v5', 'Chile'); m := 'entró';
  exception when raise_exception then get stacked diagnostics m = message_text; end;
  assert m not like '%servidores%', m;
  raise notice 'con servidor de CS:GO: %', m;

  -- 4. v34 no se frena por los servidores.
  begin perform mm_join('5v5'); m := 'entró';
  exception when raise_exception then get stacked diagnostics m = message_text; end;
  assert m not like '%servidores%', m;

  -- 5. El juego y los demás campos, en un solo update: si el juego se rechaza, no queda nada cambiado.
  select server_id into con_partidas from matches where server_id is not null and game = 'v34' limit 1;
  begin update game_servers set name = 'QA no va', game = 'csgo' where id = con_partidas; assert false, 'cambió el juego con partidas';
  exception when check_violation then null; end;
  assert not exists (select 1 from game_servers where name = 'QA no va'), 'quedó el nombre';
  update game_servers set name = 'QA prueba 1211 b', game = 'v34' where id = srv;  -- sin partidas: se puede
  assert (select game || name from game_servers where id = srv) = 'v34QA prueba 1211 b';
  -- con una sala abierta no
  insert into mm_lobbies (mode, status, server_id) select '5v5', 'live', srv;
  begin update game_servers set game = 'csgo' where id = srv; assert false, 'cambió el juego con una sala abierta';
  exception when object_in_use then null; end;
  update mm_lobbies set status = 'cancelled' where server_id = srv;
  update game_servers set game = 'csgo' where id = srv;
  -- y un update que repite el mismo juego no se revisa
  update game_servers set game = 'v34' where id = con_partidas;

  -- 6. El mensaje del grupo lleva el nombre del modo.
  delete from mm_queue;
  insert into mm_parties (leader_id) values (yo) returning id into grupo;
  insert into mm_party_members (party_id, user_id) select grupo, id from (select yo id union all (select id from profiles where id <> yo limit 2)) x;
  begin perform mm_join('csgo_2v2'); assert false, 'entraron 3 a un 2v2';
  exception when raise_exception then get stacked diagnostics m = message_text; end;
  assert m = 'Tu grupo no entra en un equipo de CS:GO 2v2', m;

  -- 7. Ningún sticker se llama igual que otro.
  assert (select count(*) = count(distinct (name, rarity)) from shop_items where kind = 'weapon_sticker'), 'hay stickers con el mismo nombre';
  raise notice 'todo bien';
end $$;
rollback;
