-- Replanteo 179: cuchillos y skins de CS:GO en la tienda (plan docs/bitacora/2026-12-03-csgo-cuchillos-y-skins).
-- Va después del 178 (varios juegos). Pedido por Kyan el 2026-12-03:
--   cuchillos: se compran con puntos, todos; el VIP paga vip_points_price (menos).
--   skins: solo VIP, una por una, con puntos (vip_only + vip_price, que en los artículos de juego son puntos: Daniel,
--          2026-12-06). Sin VIP quedan en el inventario y no se ven.
--   se eligen en la web (set_my_loadout) y en el juego (!knife y !ws de cml_skins, por csstv_loadout_set).
--
-- 1. shop_items: kind knife y skin; game, weapon (clase), def_index (cuchillo), paint_kit (skin), rarity y
--    vip_points_price. Los artículos de juego no tienen file ni css_class. El catálogo va aparte
--    (csgo_port/skins/catalogo_csgo.sql, generado de los archivos del juego).
-- 2. shop_catalog suma esas columnas al final; shop_weekly no elige artículos de juego; shop_buy cobra
--    vip_points_price a un VIP, y lo VIP de juego (skins y stickers), su vip_price en puntos.
-- 3. game_loadouts: lo equipado por cuenta, juego y lugar (knife, o la clase del arma de la skin).
-- 4. set_my_loadout / my_loadout (web) y csstv_loadout / csstv_loadout_set (servidor, solo los de CS:GO).
--
-- Respaldo en replanteo179_funciones para la inversa (reversas/179_cuchillos_y_skins.sql).

begin;

do $$ begin
  if to_regclass('public.games') is null then
    raise exception 'replanteo 179: falta el 178 (varios juegos)';
  end if;
  if to_regclass('public.game_loadouts') is not null then
    raise exception 'replanteo 179: game_loadouts ya existe (¿ya se aplicó?)';
  end if;
  if to_regprocedure('public.shop_buy(text)') is null or to_regprocedure('public.shop_weekly()') is null
     or to_regprocedure('public.can_use_item(uuid, text)') is null or to_regprocedure('public.csstv_auth(text)') is null
     or to_regprocedure('public.csstv_steam64(text)') is null or to_regprocedure('public.steam_owner(text)') is null then
    raise exception 'replanteo 179: falta alguna función de la tienda o del servidor';
  end if;
end $$;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int; a text; b text; -- sin \r: en producción hay cuerpos con CRLF
begin
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then
      raise exception 'replanteo 179: en % no se encontró: %', fn, left(a, 80);
    end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

create table public.replanteo179_funciones (nombre text primary key, def text not null, acl aclitem[]);
alter table public.replanteo179_funciones enable row level security;
insert into public.replanteo179_funciones(nombre, def, acl)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid), p.proacl from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('shop_buy', 'shop_weekly');
insert into public.replanteo179_funciones(nombre, def, acl)
select 'view:shop_catalog', pg_get_viewdef('public.shop_catalog'::regclass),
       (select relacl from pg_class where oid = 'public.shop_catalog'::regclass);
insert into public.replanteo179_funciones(nombre, def)
select 'comment:shop_catalog', obj_description('public.shop_catalog'::regclass, 'pg_class')
 where obj_description('public.shop_catalog'::regclass, 'pg_class') is not null;

-- =====================================================================================================
-- 1. shop_items
-- =====================================================================================================
alter table public.shop_items drop constraint shop_items_kind_check;
alter table public.shop_items add constraint shop_items_kind_check
  check (kind in ('frame', 'sticker', 'theme', 'name', 'background', 'avatar', 'knife', 'skin'));
alter table public.shop_items
  add column game             text references public.games(code),
  add column weapon           text check (weapon ~ '^weapon_[a-z0-9_]{2,40}$'),
  add column def_index        int  check (def_index between 1 and 65535),
  add column paint_kit        int  check (paint_kit between 1 and 65535),
  add column rarity           text check (rarity in ('common', 'uncommon', 'rare', 'mythical', 'legendary', 'ancient', 'immortal', 'unusual')),
  add column vip_points_price int  check (vip_points_price between 1 and 1000000),
  -- El orden de la rareza, de la más común a la más rara: la API ordena por rareza en la base (QA 2026-12-10).
  add column rarity_rank      smallint generated always as
    (array_position(array['common', 'uncommon', 'rare', 'mythical', 'legendary', 'ancient', 'immortal', 'unusual'], rarity)) stored;
comment on column public.shop_items.game is 'Artículos de juego (knife, skin): el juego (replanteo 179)';
comment on column public.shop_items.weapon is 'Clase del cuchillo o del arma de la skin (weapon_knife_karambit, weapon_ak47…). Replanteo 179';
comment on column public.shop_items.def_index is 'Cuchillo: m_iItemDefinitionIndex (507 Karambit…). Replanteo 179';
comment on column public.shop_items.paint_kit is 'Skin: m_nFallbackPaintKit. Replanteo 179';
comment on column public.shop_items.vip_points_price is 'Precio en puntos siendo VIP (menor que price). Replanteo 179';

-- Los cosméticos llevan un archivo o una clase; los artículos de juego, ninguno de los dos.
alter table public.shop_items drop constraint shop_items_recurso;
alter table public.shop_items add constraint shop_items_recurso
  check (case when kind in ('knife', 'skin') then file is null and css_class is null else (file is null) <> (css_class is null) end);
alter table public.shop_items add constraint shop_items_de_juego
  check ((kind in ('knife', 'skin')) = (game is not null and weapon is not null));
alter table public.shop_items add constraint shop_items_cuchillo
  check (kind <> 'knife' or (def_index is not null and paint_kit is null and not vip_only and not vip_reward));
alter table public.shop_items add constraint shop_items_skin
  check (kind <> 'skin' or (paint_kit is not null and def_index is null));
alter table public.shop_items add constraint shop_items_vip_points_price
  check (vip_points_price is null or (not vip_only and price is not null and vip_points_price <= price));
create index shop_items_juego on public.shop_items (game, kind, weapon) where game is not null;

-- =====================================================================================================
-- 2. Catálogo, semana y compra
-- =====================================================================================================
do $$
declare d text := pg_get_viewdef('public.shop_catalog'::regclass);
begin
  if position('AS is_new' in d) = 0 or position('FROM' in d) = 0 then
    raise exception 'replanteo 179: shop_catalog no es como se esperaba';
  end if;
  execute 'create or replace view public.shop_catalog as '
       || regexp_replace(rtrim(d, E'; \n'), 'AS is_new\s+FROM',
                         'AS is_new, i.game, i.weapon, i.def_index, i.paint_kit, i.rarity, i.rarity_rank, i.vip_points_price FROM');
end $$;

select pg_temp.reemplazar('public.shop_weekly()', array[
  ['where active and price is not null and not vip_only',
   'where active and price is not null and not vip_only and game is null -- (replanteo 179) los de juego no']
]);

select pg_temp.reemplazar('public.shop_buy(text)', array[
  ['    v_price := i.vip_price;' || E'
',
   '    v_price := i.vip_price;' || E'
' ||
   '    if i.game is not null then  -- (replanteo 179) skins y stickers de juego: solo VIP, pero se pagan con puntos' || E'
' ||
   '      select balance into v_bal from points_totals(v_uid);' || E'
' ||
   '      if v_bal < v_price then raise exception ''Te faltan % puntos'', v_price - v_bal; end if;' || E'
' ||
   '      insert into user_items (user_id, item_id, source, currency, price_paid) values (v_uid, p_item, ''purchase'', ''points'', v_price)' || E'
' ||
   '        on conflict (user_id, item_id) do update set source = ''purchase'', currency = ''points'', price_paid = excluded.price_paid,' || E'
' ||
   '           expires_at = null, granted_by = null, note = null, acquired_at = now();' || E'
' ||
   '      return jsonb_build_object(''item'', p_item, ''price_paid'', v_price, ''currency'', ''points'', ''balance'', v_bal - v_price);' || E'
' ||
   '    end if;' || E'
'],
  ['  select price into v_price from shop_catalog where id = p_item;',
   '  select price into v_price from shop_catalog where id = p_item;' || E'\n' ||
   '  if i.vip_points_price is not null and is_vip(v_uid) then v_price := least(v_price, i.vip_points_price); end if; -- (replanteo 179)']
]);

-- =====================================================================================================
-- 3. Lo equipado
-- =====================================================================================================
create table public.game_loadouts (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  game       text not null references public.games(code),
  slot       text not null check (slot = 'knife' or slot ~ '^weapon_[a-z0-9_]{2,40}$'),
  item_id    text not null references public.shop_items(id) on delete cascade,
  wear       real not null default 0.0001 check (wear >= 0 and wear <= 1),
  seed       int  not null default 0 check (seed between 0 and 1000),
  updated_at timestamptz not null default now(),
  primary key (user_id, game, slot)
);
comment on table public.game_loadouts is
  'Cuchillo (slot knife) y skins (slot = clase del arma) equipados por cuenta y juego. Lo que no se puede usar hoy (can_use_item) no se aplica. Replanteo 179';
alter table public.game_loadouts enable row level security;
create policy "game_loadouts: su dueño ve" on public.game_loadouts for select to authenticated using (user_id = auth.uid());
revoke all on table public.game_loadouts from public, anon, authenticated;
grant select on table public.game_loadouts to authenticated;
grant all on table public.game_loadouts to service_role;

-- Equipar (p_item) o sacar (p_item null) en un lugar. Interna: la usan set_my_loadout y csstv_loadout_set.
create function public.loadout_set(p_user uuid, p_game text, p_slot text, p_item text, p_wear real, p_seed int)
  returns void language plpgsql security definer set search_path = public as $$
declare i shop_items;
begin
  if not exists (select 1 from games where code = p_game) then raise exception 'Juego desconocido'; end if;
  if p_slot is null or not (p_slot = 'knife' or p_slot ~ '^weapon_[a-z0-9_]{2,40}$') then
    raise exception 'Lugar inválido';
  end if;
  if p_item is null then
    delete from game_loadouts where user_id = p_user and game = p_game and slot = p_slot;
    return;
  end if;
  select * into i from shop_items where id = p_item;
  if not found or i.game is distinct from p_game then raise exception 'Ese artículo no es de este juego'; end if;
  if (i.kind = 'knife' and p_slot <> 'knife') or (i.kind = 'skin' and p_slot <> i.weapon) then
    raise exception 'Ese artículo no va en ese lugar';
  end if;
  if not can_use_item(p_user, p_item) then
    raise exception '%', case when i.vip_only then 'Las skins se usan siendo VIP y comprándolas en la tienda'
                              else 'Primero compra ese cuchillo en la tienda' end using errcode = '42501';
  end if;
  if p_wear is not null and (p_wear < 0 or p_wear > 1) then raise exception 'El desgaste va de 0 a 1'; end if;
  if p_seed is not null and (p_seed < 0 or p_seed > 1000) then raise exception 'La semilla va de 0 a 1000'; end if;
  insert into game_loadouts as g (user_id, game, slot, item_id, wear, seed)
  values (p_user, p_game, p_slot, p_item, coalesce(p_wear, 0.0001), coalesce(p_seed, 0))
  on conflict (user_id, game, slot) do update
     set item_id = excluded.item_id,
         wear = coalesce(p_wear, case when g.item_id = excluded.item_id then g.wear else 0.0001 end),
         seed = coalesce(p_seed, case when g.item_id = excluded.item_id then g.seed else 0 end),
         updated_at = now();
end $$;

create function public.my_loadout(p_game text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('slot', g.slot, 'item_id', g.item_id, 'kind', i.kind, 'name', i.name,
                                               'weapon', i.weapon, 'def_index', i.def_index, 'paint_kit', i.paint_kit,
                                               'rarity', i.rarity, 'wear', g.wear, 'seed', g.seed,
                                               'usable', can_use_item(g.user_id, g.item_id)) order by g.slot), '[]'::jsonb)
    from game_loadouts g join shop_items i on i.id = g.item_id
   where g.user_id = auth.uid() and g.game = p_game $$;

create function public.set_my_loadout(p_game text, p_slot text, p_item text default null, p_wear real default null, p_seed int default null)
  returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión' using errcode = '42501'; end if;
  perform loadout_set(auth.uid(), p_game, p_slot, p_item, p_wear, p_seed);
  return my_loadout(p_game);
end $$;

-- El servidor: la cuenta dueña del SteamID, si el servidor es de CS:GO. null si no hay.
create function public.loadout_user(p_token text, p_steam text) returns uuid
  language plpgsql security definer set search_path = public as $$
declare v_server uuid := csstv_auth(p_token); s64 text;
begin
  if (select game from game_servers where id = v_server) is distinct from 'csgo' then return null; end if;
  s64 := csstv_steam64(p_steam);
  if s64 is null then return null; end if;
  return (select p.user_id from players p where p.id = steam_owner(s64));
end $$;

-- Lo que necesita cml_skins, una línea por cosa (el plugin no tiene un lector de JSON):
--   K <def_index> <clase>                          el cuchillo puesto
--   S <clase> <paint_kit> <desgaste> <semilla>     una skin puesta
--   k <item_id> <clase> <def_index>|<nombre>       un cuchillo suyo (para !knife)
--   s <item_id> <clase> <paint_kit>|<nombre>       una skin suya (para !ws)
-- Solo lo que puede usar hoy. Vacío si no tiene ficha, si el servidor no es de CS:GO o si no tiene nada.
create function public.csstv_loadout(p_token text, p_steam text) returns text[]
  language plpgsql security definer set search_path = public as $$
declare v_user uuid := loadout_user(p_token, p_steam);
begin
  if v_user is null then return '{}'; end if;
  return array(
    select l from (
      select 1 o, format('K %s %s', i.def_index, i.weapon) l, i.weapon w
        from game_loadouts g join shop_items i on i.id = g.item_id
       where g.user_id = v_user and g.game = 'csgo' and g.slot = 'knife' and can_use_item(v_user, i.id)
      union all
      select 2, format('S %s %s %s %s', i.weapon, i.paint_kit, round(g.wear::numeric, 4), g.seed), i.weapon
        from game_loadouts g join shop_items i on i.id = g.item_id
       where g.user_id = v_user and g.game = 'csgo' and i.kind = 'skin' and can_use_item(v_user, i.id)
      union all
      select 3, format('k %s %s %s|%s', i.id, i.weapon, i.def_index, i.name), i.weapon
        from shop_items i where i.game = 'csgo' and i.kind = 'knife' and can_use_item(v_user, i.id)
      union all
      select 4, format('s %s %s %s|%s', i.id, i.weapon, i.paint_kit, i.name), i.weapon
        from shop_items i where i.game = 'csgo' and i.kind = 'skin' and can_use_item(v_user, i.id)
    ) x order by o, w, l);
end $$;

-- !knife y !ws: equipa (p_item) o vuelve a lo de siempre (p_item null). Devuelve lo mismo que csstv_loadout.
create function public.csstv_loadout_set(p_token text, p_steam text, p_slot text, p_item text) returns text[]
  language plpgsql security definer set search_path = public as $$
declare v_user uuid := loadout_user(p_token, p_steam);
begin
  if v_user is null then raise exception 'Ese SteamID no tiene una ficha vinculada' using errcode = 'P0002'; end if;
  perform loadout_set(v_user, 'csgo', p_slot, nullif(p_item, ''), null, null);
  return csstv_loadout(p_token, p_steam);
end $$;

revoke all on function public.loadout_set(uuid, text, text, text, real, integer) from public, anon, authenticated;
revoke all on function public.loadout_user(text, text) from public, anon, authenticated;
revoke all on function public.my_loadout(text) from public, anon;
revoke all on function public.set_my_loadout(text, text, text, real, integer) from public, anon;
revoke all on function public.csstv_loadout(text, text) from public;
revoke all on function public.csstv_loadout_set(text, text, text, text) from public;
grant execute on function public.loadout_set(uuid, text, text, text, real, integer) to service_role;
grant execute on function public.loadout_user(text, text) to service_role;
grant execute on function public.my_loadout(text) to authenticated, service_role;
grant execute on function public.set_my_loadout(text, text, text, real, integer) to authenticated, service_role;
-- El servidor llama con la clave anon y su token, como csstv_web_nick.
grant execute on function public.csstv_loadout(text, text) to anon, authenticated, service_role;
grant execute on function public.csstv_loadout_set(text, text, text, text) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
commit;
