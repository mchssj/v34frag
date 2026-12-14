\set ON_ERROR_STOP 0
-- Replanteo 182 sobre c182 (c182.sh). Cuentas: A no VIP, B VIP. Servidores: uno de CS:GO (tokcsgo) y uno de v34 (tokv34).
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000aaaa', 'a@x.test'), ('00000000-0000-0000-0000-00000000bbbb', 'b@x.test');
insert into profiles (id, tag) values ('00000000-0000-0000-0000-00000000aaaa', 'A'), ('00000000-0000-0000-0000-00000000bbbb', 'B') on conflict (id) do nothing;
insert into players (id, nick, steam_id, user_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'jugadorA', '76561197960275730', '00000000-0000-0000-0000-00000000aaaa'),
  ('00000000-0000-0000-0000-0000000000b1', 'jugadorB', '76561197960275732', '00000000-0000-0000-0000-00000000bbbb');
insert into point_grants (user_id, currency, amount, reason) values
  ('00000000-0000-0000-0000-00000000aaaa', 'points', 6000, 'prueba'),
  ('00000000-0000-0000-0000-00000000bbbb', 'points', 6000, 'prueba'),
  ('00000000-0000-0000-0000-00000000bbbb', 'vip', 30000, 'prueba');
insert into vip_memberships (user_id, source) values ('00000000-0000-0000-0000-00000000bbbb', 'manual');
insert into game_servers (id, name, token_hash, game) values
  ('00000000-0000-0000-0000-0000000000c1', 'csgo prueba', encode(sha256('tokcsgo'::bytea), 'hex'), 'csgo'),
  ('00000000-0000-0000-0000-0000000000c2', 'v34 prueba', encode(sha256('tokv34'::bytea), 'hex'), 'v34');

\echo == Precios (2026-12-13): Lucky 13 100, Crown (Foil) 3000, iBUYPOWER (Holo) Katowice 2014 4800
select id, name, rarity, vip_price, vip_only from shop_items where id in ('csgo-sticker-13', 'csgo-sticker-37', 'csgo-sticker-60') order by vip_price;

\echo == A (no VIP) no compra stickers
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000aaaa"}', false);
select shop_buy('csgo-sticker-13');
\echo == A compra el Karambit y le pone nombre y StatTrak (gratis, sin VIP); a una skin que no tiene, no
select shop_buy('csgo-cuchillo-karambit') ->> 'price_paid' karambit;
select set_my_loadout('csgo', 'knife', 'csgo-cuchillo-karambit') is not null;
select jsonb_path_query(set_my_item_mods('csgo-cuchillo-karambit', '  El Garfio  ', true), '$[*] ? (@.slot == "knife")') ->> 'name_tag' nombre;
select set_my_item_mods('csgo-skin-ak47-801', 'x', true);

\echo == B (VIP): AK-47 Asiimov, AWP Dragon Lore, Karambit, Karambit Fade y los stickers Lucky 13, Aces High y Crown (Foil)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000bbbb"}', false);
select shop_buy(x) ->> 'price_paid' from unnest(array['csgo-skin-ak47-801', 'csgo-skin-awp-344', 'csgo-cuchillo-karambit',
  'csgo-sticker-13', 'csgo-sticker-14', 'csgo-sticker-37']) x;
select id fade from shop_items where weapon = 'weapon_knife_karambit' and kind = 'skin' and name ilike '%| Fade' \gset
select shop_buy(:'fade') ->> 'price_paid' fade;
select count(*) puestos from (select set_my_loadout('csgo', s, i) from (values ('knife', 'csgo-cuchillo-karambit'),
  ('weapon_ak47', 'csgo-skin-ak47-801'), ('weapon_awp', 'csgo-skin-awp-344'), ('weapon_knife_karambit', :'fade')) v(s, i)) x;

\echo == Nombre: bien; de 21 caracteres, con comillas o con % (error)
select jsonb_path_query(set_my_item_mods('csgo-skin-ak47-801', 'Mi Bebé', true), '$[*] ? (@.slot == "weapon_ak47")') - 'name' - 'rarity';
select set_my_item_mods('csgo-skin-ak47-801', repeat('x', 21), true);
select set_my_item_mods('csgo-skin-ak47-801', 'hola"', true);
select set_my_item_mods('csgo-skin-ak47-801', '100%', true);
\echo == StatTrak en la Fade del Karambit (no en el Karambit) y en la AWP no
select set_my_item_mods(:'fade', null, true) is not null;

\echo == Stickers: en la AK (lugares 0 y 2); el mismo dos veces en una skin (sí, desde el 2026-12-13); 5, en un cuchillo, uno que no tiene o algo que no es un sticker (error)
select jsonb_path_query(set_my_item_stickers('csgo-skin-ak47-801', array['csgo-sticker-13', '', 'csgo-sticker-37']),
                        '$[*] ? (@.slot == "weapon_ak47").stickers');
select jsonb_array_length(jsonb_path_query(set_my_item_stickers('csgo-skin-ak47-801', array['csgo-sticker-13', 'csgo-sticker-13']),
                                            '$[*] ? (@.slot == "weapon_ak47").stickers')) repetido;
select set_my_item_stickers('csgo-skin-ak47-801', array['csgo-sticker-13', '', 'csgo-sticker-37']) is not null;
select set_my_item_stickers('csgo-skin-ak47-801', array['csgo-sticker-13', '', '', '', 'csgo-sticker-14']);
select set_my_item_stickers(:'fade', array['csgo-sticker-14']);
select set_my_item_stickers('csgo-skin-ak47-801', array['csgo-sticker-60']);
select set_my_item_stickers('csgo-skin-ak47-801', array['csgo-skin-awp-344']);
\echo == Lucky 13 también en la AWP: la AK lo conserva (un sticker comprado va en todas las skins; Daniel, 2026-12-13)
select set_my_item_stickers('csgo-skin-awp-344', array['csgo-sticker-14', 'csgo-sticker-13']) is not null;
select i.name arma, st.pos, s.name sticker from game_item_stickers st join shop_items i on i.id = st.item_id join shop_items s on s.id = st.sticker_id order by 1, 2;

\echo == Lo que recibe el servidor de CS:GO (B): T, N y X después de lo del 179
select set_config('request.jwt.claims', '', false);
select l from unnest(csstv_loadout('tokcsgo', 'STEAM_1:0:5002')) l where l ~ '^[KSTNX] ';
\echo == A: el nombre y el StatTrak de su Karambit
select l from unnest(csstv_loadout('tokcsgo', 'STEAM_1:0:5001')) l where l ~ '^[KSTNX] ';

\echo == StatTrak: 3 con la AK, 2 con el Karambit (cuentan en su Fade), 1 con la AWP (apagado), basura (no cuenta)
select csstv_stattrak('tokcsgo', 'STEAM_1:0:5002', '{"weapon_ak47": 3, "weapon_knife_karambit": 2, "weapon_awp": 1, "bad": 5, "weapon_m4a1": "x", "weapon_deagle": 500}');
select csstv_stattrak('tokcsgo', 'STEAM_1:0:5002', '[1, 2]');
select csstv_stattrak('tokv34', 'STEAM_1:0:5002', '{"weapon_ak47": 50}');
select csstv_stattrak('tokcsgo', 'STEAM_1:0:5001', '{"weapon_knife_karambit": 4}');
select i.name, m.name_tag, m.stattrak, m.kills from game_item_mods m join shop_items i on i.id = m.item_id order by 1;
\echo == Apagar el StatTrak no borra el contador; volver a encenderlo sigue desde ahí
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000bbbb"}', false);
select set_my_item_mods('csgo-skin-ak47-801', 'Mi Bebé', false) is not null;
select set_config('request.jwt.claims', '', false);
select csstv_stattrak('tokcsgo', 'STEAM_1:0:5002', '{"weapon_ak47": 7}');
select kills from game_item_mods where item_id = 'csgo-skin-ak47-801';

\echo == Se termina el VIP de B: sin skins ni stickers; el nombre del Karambit no tiene (lo tiene la Fade, que no se ve)
update vip_memberships set starts_at = now() - interval '2 days', ends_at = now() - interval '1 minute' where user_id = '00000000-0000-0000-0000-00000000bbbb';
select l from unnest(csstv_loadout('tokcsgo', 'STEAM_1:0:5002')) l where l ~ '^[KSTNX] ';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000bbbb"}', false);
select set_my_item_stickers('csgo-skin-awp-344', array['csgo-sticker-14']);

\echo == Permisos: anon no personaliza ni lee; authenticated no lee lo de otro ni llama a item_mods_target
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000aaaa"}', false);
set role anon;
select set_my_item_mods('csgo-cuchillo-karambit', 'x', true);
select count(*) from game_item_mods;
reset role;
set role authenticated;
select count(*) mods_que_ve_a, (select count(*) from game_item_stickers) stickers_que_ve_a from game_item_mods;
select item_mods_target('00000000-0000-0000-0000-00000000aaaa', 'csgo-cuchillo-karambit');
reset role;
\echo == La tienda de siempre no ve los stickers de CS:GO
select count(*) en_la_tienda_de_siempre from shop_catalog where game is null and kind = 'weapon_sticker';
