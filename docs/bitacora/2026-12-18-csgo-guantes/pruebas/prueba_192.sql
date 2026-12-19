-- Pruebas del replanteo 192 (guantes) con el 192 y catalogo_guantes.sql aplicados. `c192.sh ciclo` aplica todo, prueba y
-- deshace con la inversa. No deja nada: termina en rollback.
begin;
set local lock_timeout = '5s';
create function pg_temp.ok(t text, c boolean) returns void language plpgsql as $$
begin raise notice '%  %', case when c then 'OK ' else 'MAL' end, t; end $$;
create function pg_temp.falla(t text, q text, patron text) returns void language plpgsql as $$
begin
  execute q;
  raise notice 'MAL %  (no falló)', t;
exception when others then
  raise notice '%  %  [%]', case when sqlerrm ~ patron then 'OK ' else 'MAL' end, t, sqlerrm;
end $$;
-- El token no se conoce: en la prueba, cualquiera es el del servidor de CS:GO.
create or replace function public.csstv_auth(p_token text) returns uuid language sql as
  $$ select id from public.game_servers where game = 'csgo' limit 1 $$;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000ddd0a', 'gua-a@x.test'), ('00000000-0000-0000-0000-0000000ddd0b', 'gua-b@x.test');
insert into profiles (id, tag) values ('00000000-0000-0000-0000-0000000ddd0a', 'GUA'), ('00000000-0000-0000-0000-0000000ddd0b', 'GUB') on conflict (id) do nothing;
insert into players (id, nick, steam_id, user_id) values
  ('00000000-0000-0000-0000-0000000ddda1', 'gua_a', '76561197960999971', '00000000-0000-0000-0000-0000000ddd0a'),
  ('00000000-0000-0000-0000-0000000dddb1', 'gua_b', '76561197960999972', '00000000-0000-0000-0000-0000000ddd0b');
insert into point_grants (user_id, currency, amount, reason) values
  ('00000000-0000-0000-0000-0000000ddd0a', 'points', 20000, 'prueba'), ('00000000-0000-0000-0000-0000000ddd0b', 'points', 20000, 'prueba');
insert into vip_memberships (user_id, source) values ('00000000-0000-0000-0000-0000000ddd0a', 'manual');
update games set enabled = true where code = 'csgo';
-- La cuenta del juego sale de loadout_user: acá, siempre la de A (la regla de la cuenta de Steam la prueba el 190).
create or replace function public.loadout_user(p_token text, p_steam text) returns uuid language sql as
  $$ select '00000000-0000-0000-0000-0000000ddd0a'::uuid $$;

do $$
declare a uuid := '00000000-0000-0000-0000-0000000ddd0a'; b uuid := '00000000-0000-0000-0000-0000000ddd0b';
  v_vice text := 'csgo-guantes-5030-10048'; v_jade text := 'csgo-guantes-4725-10085'; l jsonb; r jsonb; t text[]; v_bal int; v_pre uuid;
begin
  perform pg_temp.ok('72 guantes en el catálogo, VIP a 3000 y de 8 tipos', (select count(*) = 72 and bool_and(vip_only and vip_price = 3000 and price is null)
    and count(distinct def_index) = 8 from shop_catalog where kind = 'glove'));
  perform pg_temp.falla('un guante sin paint kit no entra', $q$insert into shop_items (id, kind, name, game, def_index, vip_only) values ('x-guante', 'glove', 'x', 'csgo', 5030, true)$q$, 'shop_items_guantes');
  perform pg_temp.falla('un guante que no es VIP no entra', $q$insert into shop_items (id, kind, name, game, def_index, paint_kit, vip_only) values ('x-guante', 'glove', 'x', 'csgo', 5030, 1, false)$q$, 'shop_items_guantes');
  perform pg_temp.falla('un guante sin juego no entra', $q$insert into shop_items (id, kind, name, def_index, paint_kit, vip_only) values ('x-guante', 'glove', 'x', 5030, 1, true)$q$, 'shop_items_de_juego');

  perform set_config('request.jwt.claims', jsonb_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform pg_temp.falla('sin VIP no se compran', format('select shop_buy(%L)', v_vice), 'siendo VIP');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform pg_temp.falla('sin comprarlos no se ponen', format('select set_my_loadout(''csgo'', ''gloves'', %L)', v_vice), 'guantes se usan siendo VIP');
  select balance into v_bal from points_totals(a);
  perform shop_buy(v_vice); perform shop_buy(v_jade); perform shop_buy('csgo-skin-ak47-801'); perform shop_buy('csgo-cuchillo-karambit');
  perform pg_temp.ok('cada par cobra 3000 puntos', (select count(*) = 2 and bool_and(price_paid = 3000 and currency = 'points') from user_items u join shop_items i on i.id = u.item_id where u.user_id = a and i.kind = 'glove'));

  l := set_my_loadout('csgo', 'gloves', v_vice);
  perform pg_temp.ok('se ponen, con 0.06 de desgaste y semilla 0', jsonb_array_length(l) = 1 and l #>> '{0,kind}' = 'glove' and l #>> '{0,slot}' = 'gloves'
    and abs((l #>> '{0,wear}')::real - 0.06) < 0.0001 and (l #>> '{0,seed}')::int = 0 and (l #>> '{0,usable}')::boolean);
  perform pg_temp.falla('no van en el lugar del cuchillo', format('select set_my_loadout(''csgo'', ''knife'', %L)', v_vice), 'no va en ese lugar');
  perform pg_temp.falla('no van en un arma', format('select set_my_loadout(''csgo'', ''weapon_ak47'', %L)', v_vice), 'no va en ese lugar');
  perform pg_temp.falla('un cuchillo no va en los guantes', 'select set_my_loadout(''csgo'', ''gloves'', ''csgo-cuchillo-karambit'')', 'no va en ese lugar');
  perform pg_temp.falla('una skin no va en los guantes', 'select set_my_loadout(''csgo'', ''gloves'', ''csgo-skin-ak47-801'')', 'no va en ese lugar');
  perform pg_temp.falla('desgaste 0.05: no', format('select set_my_loadout(''csgo'', ''gloves'', %L, 0.05::real)', v_vice), '0.06 a 0.80');
  perform pg_temp.falla('desgaste 0.81: no', format('select set_my_loadout(''csgo'', ''gloves'', %L, 0.81::real)', v_vice), '0.06 a 0.80');
  l := set_my_loadout('csgo', 'gloves', v_vice, 0.06::real, 1);
  l := set_my_loadout('csgo', 'gloves', v_vice, 0.8::real, 321);
  perform pg_temp.ok('los dos extremos (0.06 y 0.80) valen', abs((l #>> '{0,wear}')::real - 0.8) < 0.0001 and (l #>> '{0,seed}')::int = 321);
  l := set_my_loadout('csgo', 'gloves', v_vice);
  perform pg_temp.ok('volver a ponerlos guarda el desgaste', abs((l #>> '{0,wear}')::real - 0.8) < 0.0001);

  perform set_my_loadout('csgo', 'knife', 'csgo-cuchillo-karambit');
  perform set_my_loadout('csgo', 'weapon_ak47', 'csgo-skin-ak47-801');
  t := csstv_loadout('x', 'x');
  perform pg_temp.ok('el servidor recibe los puestos: G 5030 10048 0.8000 321', 'G 5030 10048 0.8000 321' = any (t));
  perform pg_temp.ok('y los que tiene', 'g csgo-guantes-5030-10048 5030 10048|Sport Gloves | Vice' = any (t) and (select count(*) from unnest(t) x where x like 'g %') = 2);
  perform pg_temp.ok('el cuchillo y la skin siguen igual', 'K 507 weapon_knife_karambit' = any (t) and 'S weapon_ak47 801 0.0001 0' = any (t));
  t := csstv_loadout_set('x', 'x', 'gloves', v_jade);
  perform pg_temp.ok('!gloves los cambia desde el juego, con el desgaste de siempre', 'G 4725 10085 0.0600 0' = any (t) and not exists (select 1 from unnest(t) x where x like 'G 5030%'));
  t := csstv_loadout_set('x', 'x', 'gloves', '');
  perform pg_temp.ok('y los saca', not exists (select 1 from unnest(t) x where x like 'G %') and (select count(*) from unnest(t) x where x like 'g %') = 2);

  perform set_my_loadout('csgo', 'gloves', v_vice, 0.3::real, 7);
  perform pg_temp.falla('sin nombre ni StatTrak', format('select set_my_item_mods(%L, ''hola'', true)', v_vice), 'Solo se personalizan');
  perform pg_temp.falla('sin stickers', format('select set_my_item_stickers(%L, array[''csgo-sticker-13''])', v_vice), 'Solo se personalizan');

  r := player_csgo_inventory('00000000-0000-0000-0000-0000000ddda1', 'glove', 1, 30);
  perform pg_temp.ok('perfil: 2 guantes, uno puesto', (r->>'total')::int = 2 and (r #>> '{counts,glove}')::int = 2 and jsonb_array_length(r->'loadout') = 3
    and (select count(*) from jsonb_array_elements(r->'items') x where (x->>'equipped')::boolean) = 1);
  r := csgo_preset_save(null, 'Con guantes');
  v_pre := (r->>'id')::uuid;
  perform pg_temp.ok('preset: cuchillo, guantes y armas, en ese orden', r #>> '{items,0,slot}' = 'knife' and r #>> '{items,1,slot}' = 'gloves'
    and (r #>> '{items,1,item,cost}')::int = 3000 and (r #>> '{items,1,seed}')::int = 7);
  perform set_my_loadout('csgo', 'gloves', v_jade);
  r := csgo_preset_apply(v_pre);
  perform pg_temp.ok('usar el preset devuelve los guantes con su desgaste y semilla', (r->>'applied')::int = 3 and jsonb_array_length(r->'missing') = 0
    and (select x->>'item_id' = v_vice and (x->>'seed')::int = 7 and abs((x->>'wear')::real - 0.3) < 0.0001 from jsonb_array_elements(r->'loadout') x where x->>'slot' = 'gloves'));

  update vip_memberships set revoked_at = now() where user_id = a;
  t := csstv_loadout('x', 'x');
  perform pg_temp.ok('sin VIP no se ven en el servidor ni en el perfil', not exists (select 1 from unnest(t) x where x ~ '^[Gg] ')
    and not exists (select 1 from jsonb_array_elements(player_csgo_inventory('00000000-0000-0000-0000-0000000ddda1', 'glove') -> 'loadout') x where x->>'slot' = 'gloves'));
  perform pg_temp.ok('pero siguen siendo suyos', (select count(*) from user_items u join shop_items i on i.id = u.item_id where u.user_id = a and i.kind = 'glove') = 2);
  perform pg_temp.falla('sin VIP no se cambian', format('select csstv_loadout_set(''x'', ''x'', ''gloves'', %L)', v_jade), 'siendo VIP');
end $$;
--INVERSA--
rollback;
