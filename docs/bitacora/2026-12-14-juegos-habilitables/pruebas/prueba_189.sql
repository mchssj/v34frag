begin;
-- Replanteo 189: juegos habilitables. Sobre la copia local con el port al día (178 a 189). Todo se deshace al final.
-- A es VIP con puntos; el admin es el primero de la copia local.
set local lock_timeout = '5s';
\set ON_ERROR_STOP 1
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000ddd0a', 'jh-a@x.test'),
  ('00000000-0000-0000-0000-0000000ddd0b', 'jh-b@x.test');
insert into profiles (id, tag) values ('00000000-0000-0000-0000-0000000ddd0a', 'JHA'), ('00000000-0000-0000-0000-0000000ddd0b', 'JHB')
  on conflict (id) do nothing;
insert into players (id, nick, steam_id, user_id) values
  ('00000000-0000-0000-0000-0000000ddda1', 'jh_a', '76561197960999971', '00000000-0000-0000-0000-0000000ddd0a'),
  ('00000000-0000-0000-0000-0000000dddb1', 'jh_b', '76561197960999972', '00000000-0000-0000-0000-0000000ddd0b');
insert into point_grants (user_id, currency, amount, reason) values ('00000000-0000-0000-0000-0000000ddd0a', 'points', 30000, 'prueba');
insert into vip_memberships (user_id, source) values ('00000000-0000-0000-0000-0000000ddd0a', 'manual');
-- B apagó las Novedades a mano; A no tocó nada (las Novedades vienen apagadas por defecto).
insert into user_preferences (user_id, preferences) values ('00000000-0000-0000-0000-0000000ddd0b', '{"notifications": {"news": false}}')
  on conflict (user_id) do update set preferences = excluded.preferences;
-- B busca partida en CS:GO.
insert into mm_queue (user_id, player_id, mode, elo) values ('00000000-0000-0000-0000-0000000ddd0b', '00000000-0000-0000-0000-0000000dddb1', 'csgo_5v5', 1000);
delete from game_status_notices;
update games set enabled = true where code = 'csgo';
delete from notifications where type in ('game_enabled', 'game_disabled');

\echo == 1. Sin ser admin no se cambia
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000ddd0a"}', true);
set local role authenticated;
\set ON_ERROR_STOP 0
savepoint s;
select admin_set_game_enabled('csgo', false);
rollback to s;
\set ON_ERROR_STOP 1

\echo == 2. El admin deshabilita CS:GO: avisa una vez (A y el admin sí, B no: apagó Novedades) y saca a B de la cola
reset role;
select set_config('request.jwt.claims', '{"sub":"2a0f4997-8f9f-4184-b71d-89df7f0f7b27"}', true);
set local role authenticated;
select (r->>'enabled') = 'false' and (r->>'notified') = 'true' ok_2a from admin_set_game_enabled('csgo', false) r;
reset role;
select (select count(*) from notifications where type = 'game_disabled' and user_id = '00000000-0000-0000-0000-0000000ddd0a') = 1
   and (select count(*) from notifications where type = 'game_disabled' and user_id = '00000000-0000-0000-0000-0000000ddd0b') = 0
   and (select category from notifications where type = 'game_disabled' limit 1) = 'news'
   and not exists (select 1 from mm_queue where user_id = '00000000-0000-0000-0000-0000000ddd0b') ok_2b;
-- El admin que lo cambió también lo recibe.
select (select count(*) from notifications where type = 'game_disabled' and user_id = '2a0f4997-8f9f-4184-b71d-89df7f0f7b27') = 1 ok_2c;

\echo == 3. Con CS:GO deshabilitado: la tienda, poner, ajustar, presets y la cola dan error
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000ddd0a"}', true);
set local role authenticated;
\set ON_ERROR_STOP 0
savepoint s;
select shop_buy('csgo-cuchillo-karambit');
rollback to s;
select set_my_loadout('csgo', 'knife', 'csgo-cuchillo-karambit');
rollback to s;
select set_my_item_mods('csgo-skin-ak47-801', 'x', false);
rollback to s;
select csgo_preset_save(null, 'x');
rollback to s;
select mm_join('csgo_5v5');
rollback to s;
\set ON_ERROR_STOP 1

\echo == 4. Habilitar y deshabilitar 10 veces el mismo día: un aviso de cada tipo
reset role;
select set_config('request.jwt.claims', '{"sub":"2a0f4997-8f9f-4184-b71d-89df7f0f7b27"}', true);
set local role authenticated;
select count(*) filter (where (r->>'notified')::boolean) avisos_nuevos
  from generate_series(1, 10) n, lateral admin_set_game_enabled('csgo', n % 2 = 1) r;
reset role;
select (select count(*) from notifications where type = 'game_enabled' and user_id = '00000000-0000-0000-0000-0000000ddd0a') = 1
   and (select count(*) from notifications where type = 'game_disabled' and user_id = '00000000-0000-0000-0000-0000000ddd0a') = 1
   and not game_enabled('csgo') ok_4;

\echo == 5. Al otro día vuelve a avisar
update game_status_notices set day = day - 1;
select set_config('request.jwt.claims', '{"sub":"2a0f4997-8f9f-4184-b71d-89df7f0f7b27"}', true);
set local role authenticated;
select (admin_set_game_enabled('csgo', true)->>'notified') = 'true' ok_5;

\echo == 6. Habilitado: la tienda vuelve; v34 no se deshabilita; lo mismo no cambia ni avisa
select (admin_set_game_enabled('csgo', true)->>'notified') = 'false' ok_6a;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000ddd0a"}', true);
set local role authenticated;
select (shop_buy('csgo-cuchillo-karambit')->>'item') = 'csgo-cuchillo-karambit' ok_6b;
reset role;
select set_config('request.jwt.claims', '{"sub":"2a0f4997-8f9f-4184-b71d-89df7f0f7b27"}', true);
set local role authenticated;
\set ON_ERROR_STOP 0
savepoint s;
select admin_set_game_enabled('v34', false);
rollback to s;
select admin_set_game_enabled('gorra', true);
rollback to s;
reset role;
set local role anon;
select admin_set_game_enabled('csgo', true);
rollback to s;
\set ON_ERROR_STOP 1
reset role;
set local role anon;
select game_enabled('csgo') and game_enabled('v34') anon_lee;
rollback;
