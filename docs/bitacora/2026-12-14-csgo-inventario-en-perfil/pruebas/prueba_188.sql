begin;
-- Replanteo 188: el inventario de CS:GO en el perfil y los presets. Sobre una base con el port al día (178 a 188).
-- A (VIP) tiene puesto un Karambit con su skin y la AK con dos stickers y nombre; B (VIP) copia el de A; C no es VIP.
-- Todo se deshace al final.
set local lock_timeout = '5s';
\set ON_ERROR_STOP 1
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000ccc0a', 'inv-a@x.test'), ('00000000-0000-0000-0000-0000000ccc0b', 'inv-b@x.test'),
  ('00000000-0000-0000-0000-0000000ccc0c', 'inv-c@x.test');
insert into profiles (id, tag) values ('00000000-0000-0000-0000-0000000ccc0a', 'IVA'), ('00000000-0000-0000-0000-0000000ccc0b', 'IVB'),
  ('00000000-0000-0000-0000-0000000ccc0c', 'IVC') on conflict (id) do nothing;
insert into players (id, nick, steam_id, user_id) values
  ('00000000-0000-0000-0000-0000000ccca1', 'inv_a', '76561197960999981', '00000000-0000-0000-0000-0000000ccc0a'),
  ('00000000-0000-0000-0000-0000000cccb1', 'inv_b', '76561197960999982', '00000000-0000-0000-0000-0000000ccc0b'),
  ('00000000-0000-0000-0000-0000000cccc1', 'inv_c', '76561197960999983', '00000000-0000-0000-0000-0000000ccc0c'),
  ('00000000-0000-0000-0000-0000000cccd1', 'inv_sin_cuenta', '76561197960999984', null);
insert into point_grants (user_id, currency, amount, reason)
select u, 'points', 30000, 'prueba' from unnest(array['00000000-0000-0000-0000-0000000ccc0a', '00000000-0000-0000-0000-0000000ccc0b',
                                                      '00000000-0000-0000-0000-0000000ccc0c']::uuid[]) u;
insert into vip_memberships (user_id, source) values ('00000000-0000-0000-0000-0000000ccc0a', 'manual'),
  ('00000000-0000-0000-0000-0000000ccc0b', 'manual');

-- A compra y se pone todo.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000ccc0a"}', true);
set local role authenticated;
select count(shop_buy(x)) compras_a
  from unnest(array['csgo-cuchillo-karambit', 'csgo-skin-karambit-576', 'csgo-skin-ak47-801', 'csgo-skin-awp-344',
                    'csgo-sticker-13', 'csgo-sticker-37']) x;
select set_my_loadout('csgo', 'knife', 'csgo-cuchillo-karambit') is not null,
       set_my_loadout('csgo', 'weapon_knife_karambit', 'csgo-skin-karambit-576', 0.2, 77) is not null,
       set_my_loadout('csgo', 'weapon_ak47', 'csgo-skin-ak47-801', 0.05, 321) is not null,
       set_my_item_stickers('csgo-skin-ak47-801', array['csgo-sticker-13', '', 'csgo-sticker-37']) is not null,
       set_my_item_mods('csgo-skin-ak47-801', 'La de A', true) is not null;

\echo == 1. Sin sesión se ve lo puesto (3 lugares, la AK con 2 stickers y su nombre) y las skins de a páginas
reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;
select (r->>'account')::boolean and not (r->>'hidden')::boolean and not (r->>'mine')::boolean
   and jsonb_array_length(r->'loadout') = 3
   and (select jsonb_array_length(x->'stickers') = 2 and x->>'name_tag' = 'La de A' from jsonb_array_elements(r->'loadout') x
         where x->>'slot' = 'weapon_ak47')
   and (r->>'total')::int = 3 and jsonb_array_length(r->'items') = 2
   and (r->'counts'->>'knife')::int = 1 and (r->'counts'->>'sticker')::int = 2 ok_1
  from player_csgo_inventory('00000000-0000-0000-0000-0000000ccca1', 'skin', 1, 2) r;

\echo == 2. La ficha sin cuenta: account false
select (player_csgo_inventory('00000000-0000-0000-0000-0000000cccd1')->>'account') = 'false' ok_2;

\echo == 3. C (sin VIP) no copia: "Los presets son para VIP"
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000ccc0c"}', true);
set local role authenticated;
\set ON_ERROR_STOP 0
savepoint s;
select csgo_preset_save('00000000-0000-0000-0000-0000000ccca1', 'El de A');
rollback to s;
\set ON_ERROR_STOP 1

\echo == 4. B (VIP) copia el de A: 3 lugares, sin StatTrak; nada lo tiene
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000ccc0b"}', true);
set local role authenticated;
select (p->'source'->>'id') = '00000000-0000-0000-0000-0000000ccca1' and jsonb_array_length(p->'items') = 3
   and not exists (select 1 from jsonb_array_elements(p->'items') x where (x->'item'->>'owned')::boolean)
   and not (p::text like '%stattrak%') ok_4
  from csgo_preset_save('00000000-0000-0000-0000-0000000ccca1', '  El de A  ') p;
select name = 'El de A' nombre_recortado from game_loadout_presets where user_id = '00000000-0000-0000-0000-0000000ccc0b';

\echo == 5. Usarlo sin nada comprado: 0 puestos y faltan 5 (cuchillo, 2 skins y 2 stickers) con precio
select (r->>'applied')::int = 0 and jsonb_array_length(r->'missing') = 5
   and not exists (select 1 from jsonb_array_elements(r->'missing') m where m->>'cost' is null) ok_5
  from csgo_preset_apply((select id from game_loadout_presets where user_id = '00000000-0000-0000-0000-0000000ccc0b')) r;

\echo == 6. B compra el cuchillo, la AK y un sticker: se ponen 2, faltan 2 (la skin del cuchillo y el otro sticker)
select count(shop_buy(x)) compras_b from unnest(array['csgo-cuchillo-karambit', 'csgo-skin-ak47-801', 'csgo-sticker-13']) x;
select (r->>'applied')::int = 2 and jsonb_array_length(r->'missing') = 2 ok_6a
  from csgo_preset_apply((select id from game_loadout_presets where user_id = '00000000-0000-0000-0000-0000000ccc0b')) r;
-- En otra sentencia: la de arriba no ve lo que cambió la función.
select (select g.wear between 0.049 and 0.051 and g.seed = 321 from game_loadouts g
         where g.user_id = '00000000-0000-0000-0000-0000000ccc0b' and g.slot = 'weapon_ak47')
   and (select array_agg(sticker_id order by pos) = array['csgo-sticker-13'] from game_item_stickers
         where user_id = '00000000-0000-0000-0000-0000000ccc0b' and item_id = 'csgo-skin-ak47-801')
   and (select name_tag = 'La de A' and not stattrak from game_item_mods
         where user_id = '00000000-0000-0000-0000-0000000ccc0b' and item_id = 'csgo-skin-ak47-801') ok_6b;

\echo == 7. Usar el preset no toca las armas que no trae: la AWP de B sigue puesta
select count(shop_buy('csgo-skin-awp-344')) compra_awp;
select set_my_loadout('csgo', 'weapon_awp', 'csgo-skin-awp-344') is not null;
select (csgo_preset_apply((select id from game_loadout_presets where user_id = '00000000-0000-0000-0000-0000000ccc0b'))->>'applied') = '2' ok_7a;
select exists (select 1 from game_loadouts where user_id = '00000000-0000-0000-0000-0000000ccc0b' and slot = 'weapon_awp') ok_7b;

\echo == 8. Guardar lo propio, renombrar, listar por nombre y el tope de 10
select csgo_preset_save(null, 'Mío')->>'source' is null ok_8a;
select csgo_preset_rename((select id from game_loadout_presets where user_id = '00000000-0000-0000-0000-0000000ccc0b' and name = 'Mío'),
                          'Aaa mío')->>'name' = 'Aaa mío' ok_8b;
select (r->>'total')::int = 2 and r->'items'->0->>'name' = 'Aaa mío' and (r->>'vip')::boolean ok_8c from csgo_presets('name', 1, 10) r;
select count(csgo_preset_save(null, 'Relleno ' || n)) rellenos from generate_series(1, 8) n;
\set ON_ERROR_STOP 0
savepoint s;
select csgo_preset_save(null, 'El 11');
rollback to s;
select csgo_preset_save(null, '');
rollback to s;
\set ON_ERROR_STOP 1

\echo == 9. A oculta su inventario: anon ve hidden, A lo sigue viendo y B no lo copia
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000ccc0a"}', true);
set local role authenticated;
select set_my_csgo_inventory_public(false) = false;
select (r->>'mine')::boolean and not (r->>'public')::boolean and jsonb_array_length(r->'loadout') = 3 ok_9a
  from player_csgo_inventory('00000000-0000-0000-0000-0000000ccca1') r;
reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;
select (r->>'hidden')::boolean and jsonb_array_length(r->'loadout') = 0 ok_9b
  from player_csgo_inventory('00000000-0000-0000-0000-0000000ccca1') r;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000ccc0b"}', true);
set local role authenticated;
select csgo_preset_delete((select id from game_loadout_presets where user_id = '00000000-0000-0000-0000-0000000ccc0b' and name = 'Relleno 1'));
\set ON_ERROR_STOP 0
savepoint s;
select csgo_preset_save('00000000-0000-0000-0000-0000000ccca1', 'Oculto');
rollback to s;
\set ON_ERROR_STOP 1

\echo == 10. Sin VIP, A ya no muestra la skin del cuchillo ni la AK (queda el cuchillo); B no ve los presets de otro
reset role;
delete from vip_memberships where user_id = '00000000-0000-0000-0000-0000000ccc0a';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000ccc0a"}', true);
set local role authenticated;
select set_my_csgo_inventory_public(true);
select jsonb_array_length(player_csgo_inventory('00000000-0000-0000-0000-0000000ccca1')->'loadout') = 1 ok_10a;
select count(*) = 0 ok_10b from game_loadout_presets where user_id = '00000000-0000-0000-0000-0000000ccc0b';

\echo == 11. Errores de entrada y permisos de anon
\set ON_ERROR_STOP 0
savepoint s;
select player_csgo_inventory('00000000-0000-0000-0000-0000000ccca1', 'gorra');
rollback to s;
select player_csgo_inventory('00000000-0000-0000-0000-0000000ccca1', 'skin', 1, 101);
rollback to s;
reset role;
set local role anon;
select csgo_presets();
rollback to s;
reset role;
set local role anon;
select csgo_preset_save(null, 'x');
rollback to s;
reset role;
set local role anon;
select csgo_inventory_public('00000000-0000-0000-0000-0000000ccc0a');
rollback to s;
rollback;
