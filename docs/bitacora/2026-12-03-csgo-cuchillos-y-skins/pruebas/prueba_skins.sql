\set ON_ERROR_STOP 0
-- Cuentas: A no VIP, B VIP. Servidores: uno de CS:GO (token tokcsgo) y uno de v34 (tokv34).
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000aaaa', 'a@x.test'), ('00000000-0000-0000-0000-00000000bbbb', 'b@x.test');
insert into profiles (id, tag) values ('00000000-0000-0000-0000-00000000aaaa', 'A'), ('00000000-0000-0000-0000-00000000bbbb', 'B') on conflict (id) do nothing;
insert into players (id, nick, steam_id, user_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'jugadorA', '76561197960275730', '00000000-0000-0000-0000-00000000aaaa'),
  ('00000000-0000-0000-0000-0000000000b1', 'jugadorB', '76561197960275732', '00000000-0000-0000-0000-00000000bbbb');
insert into point_grants (user_id, currency, amount, reason) values
  ('00000000-0000-0000-0000-00000000aaaa', 'points', 4100, 'prueba'),
  ('00000000-0000-0000-0000-00000000bbbb', 'points', 7000, 'prueba'),
  ('00000000-0000-0000-0000-00000000bbbb', 'vip', 7000, 'prueba');
insert into vip_memberships (user_id, source) values ('00000000-0000-0000-0000-00000000bbbb', 'manual');
insert into game_servers (id, name, token_hash, game) values
  ('00000000-0000-0000-0000-0000000000c1', 'csgo prueba', encode(sha256('tokcsgo'::bytea), 'hex'), 'csgo'),
  ('00000000-0000-0000-0000-0000000000c2', 'v34 prueba', encode(sha256('tokv34'::bytea), 'hex'), 'v34');

\echo == A (no VIP) compra el Karambit: 3600 puntos (le quedan 500; precios del 2026-12-13)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000aaaa"}', false);
select shop_buy('csgo-cuchillo-karambit');
\echo == A intenta comprar una skin (VIP): error
select shop_buy('csgo-skin-ak47-801');
\echo == A equipa el Karambit, y una skin que no tiene (error), y la pone en otro lugar (error)
select set_my_loadout('csgo', 'knife', 'csgo-cuchillo-karambit');
select set_my_loadout('csgo', 'weapon_ak47', 'csgo-skin-ak47-801');
select set_my_loadout('csgo', 'weapon_ak47', 'csgo-cuchillo-karambit');
\echo == A intenta equipar un cuchillo que no compró: error
select set_my_loadout('csgo', 'knife', 'csgo-cuchillo-butterfly');

\echo == B (VIP) compra el Butterfly: 2900 puntos (VIP, 20% menos); el AK Asiimov (3600 puntos) y el Fade de Butterfly (2650: no le alcanza, le quedan 500)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000bbbb"}', false);
select shop_buy('csgo-cuchillo-butterfly');
select shop_buy('csgo-skin-ak47-801');
select id, name, vip_price from shop_items where id like 'csgo-skin-butterfly-%' and name ilike '%fade%' limit 1 \gset
select shop_buy(:'id');
select shop_buy('csgo-skin-butterfly-38');
\echo == B equipa: Butterfly, Asiimov con desgaste 0.07 y semilla 42; desgaste 2 (error)
select set_my_loadout('csgo', 'knife', 'csgo-cuchillo-butterfly');
select set_my_loadout('csgo', 'weapon_ak47', 'csgo-skin-ak47-801', 0.07, 42);
select set_my_loadout('csgo', 'weapon_ak47', 'csgo-skin-ak47-801', 2, 1);
select jsonb_pretty(my_loadout('csgo'));
\echo == Lo que ve el servidor de CS:GO (B y A) y el de v34 (nada)
select set_config('request.jwt.claims', '', false);
select unnest(csstv_loadout('tokcsgo', '76561197960275732'));
select unnest(csstv_loadout('tokcsgo', 'STEAM_1:0:5001'));
select csstv_loadout('tokv34', 'STEAM_1:0:5002') servidor_v34;
select csstv_loadout('tokcsgo', 'STEAM_1:0:9999') sin_ficha;
select csstv_loadout('malo', 'STEAM_1:0:5002');
\echo == !knife en el juego: A vuelve al de siempre, después al Karambit
select csstv_loadout_set('tokcsgo', 'STEAM_1:0:5001', 'knife', '');
select csstv_loadout_set('tokcsgo', 'STEAM_1:0:5001', 'knife', 'csgo-cuchillo-karambit');
select csstv_loadout_set('tokcsgo', 'STEAM_1:0:5001', 'weapon_ak47', 'csgo-skin-ak47-801');
\echo == Se termina el VIP de B: la skin no se aplica, el cuchillo sí
update vip_memberships set starts_at = now() - interval '2 days', ends_at = now() - interval '1 minute' where user_id = '00000000-0000-0000-0000-00000000bbbb';
select unnest(csstv_loadout('tokcsgo', 'STEAM_1:0:5002'));
\echo == Permisos: anon no puede set_my_loadout ni loadout_set
set role anon;
select set_my_loadout('csgo', 'knife', null);
select loadout_set('00000000-0000-0000-0000-00000000aaaa', 'csgo', 'knife', null, null, null);
select count(*) from game_loadouts;
reset role;
\echo == Cosméticos de siempre: siguen comprándose igual
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000aaaa"}', false);
select id, price from shop_catalog where kind = 'sticker' order by price limit 1 \gset
select shop_buy(:'id');
