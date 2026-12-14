begin;
-- Stickers por skin (Daniel, 2026-12-13): un sticker comprado va en todas las skins que quieras, también repetido en la
-- misma, en skins puestas o no; quitarlo de una no lo saca de las demás; my_item_mods trae lo de las skins no puestas.
-- Sobre una base con el 182 al día. Todo se deshace al final.
set local lock_timeout = '5s';
\set ON_ERROR_STOP 1
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000bbb01', 'sps@x.test');
insert into profiles (id, tag) values ('00000000-0000-0000-0000-0000000bbb01', 'SPS') on conflict (id) do nothing;
insert into players (id, nick, steam_id, user_id) values
  ('00000000-0000-0000-0000-0000000bbb02', 'sps', '76561197960999991', '00000000-0000-0000-0000-0000000bbb01');
insert into point_grants (user_id, currency, amount, reason) values ('00000000-0000-0000-0000-0000000bbb01', 'points', 30000, 'prueba');
insert into vip_memberships (user_id, source) values ('00000000-0000-0000-0000-0000000bbb01', 'manual');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000bbb01"}', true);
set local role authenticated;
select count(shop_buy(x)) compras from unnest(array['csgo-skin-ak47-801', 'csgo-skin-awp-344', 'csgo-sticker-13']) x;
select set_my_loadout('csgo', 'weapon_ak47', 'csgo-skin-ak47-801') is not null puesta_la_ak;

\echo == 1. Lucky 13 dos veces en la AK (puesta) y en la AWP (no puesta)
select jsonb_path_query(set_my_item_stickers('csgo-skin-ak47-801', array['csgo-sticker-13', 'csgo-sticker-13']),
                        '$[*] ? (@.slot == "weapon_ak47").stickers.size()') en_la_ak;
select set_my_item_stickers('csgo-skin-awp-344', array['', 'csgo-sticker-13']) is not null;
select (select count(*) from game_item_stickers where item_id = 'csgo-skin-ak47-801') = 2
   and (select count(*) from game_item_stickers where item_id = 'csgo-skin-awp-344') = 1 ok_1;

\echo == 2. my_item_mods trae la AWP (no puesta) con su sticker en el lugar 1
select (select x -> 'stickers' -> 0 ->> 'pos' from jsonb_array_elements(my_item_mods('csgo')) x
         where x ->> 'item_id' = 'csgo-skin-awp-344') = '1' ok_2;

\echo == 3. Quitarlo de la AWP no lo saca de la AK
select set_my_item_stickers('csgo-skin-awp-344', array[]::text[]) is not null;
select (select count(*) from game_item_stickers where item_id = 'csgo-skin-ak47-801') = 2
   and (select count(*) from game_item_stickers where item_id = 'csgo-skin-awp-344') = 0 ok_3;

\echo == 4. Siguen los límites: 5 lugares y un sticker sin comprar dan error
\set ON_ERROR_STOP 0
savepoint s;
select set_my_item_stickers('csgo-skin-awp-344', array['csgo-sticker-13', '', '', '', 'csgo-sticker-13']);
rollback to s;
select set_my_item_stickers('csgo-skin-awp-344', array['csgo-sticker-37']);
rollback to s;
\echo == 5. anon no llama a my_item_mods
reset role;
set local role anon;
select my_item_mods('csgo');
rollback to s;
rollback;
