-- Replanteo 182: nombre (etiqueta), StatTrak y stickers en las skins y los cuchillos de CS:GO
-- (plan docs/bitacora/2026-12-03-csgo-nombre-stattrak-stickers). Va después del 179. Pedido por Kyan el 2026-12-03.
--
-- Como en CS:GO, se personaliza cada artículo que tienes, no el arma: si cambias de skin, la otra conserva lo suyo.
--   nombre:   en tus cuchillos y skins, hasta 20 caracteres. Gratis.
--   StatTrak: en tus cuchillos y skins, encendido o apagado. Cuenta tus kills con esa arma en los servidores de CS:GO
--             (las manda cml_skins al terminar cada ronda). Apagado, el contador no se borra: deja de contar. Gratis.
--   stickers: hasta 4 en cada skin de arma (no en los cuchillos), en sus lugares 0 a 3. Se compran uno por uno con puntos,
--             siendo VIP (kind weapon_sticker, solo VIP como las skins; el 179 cobra su vip_price en puntos). Un sticker se
--             compra una vez y se pone en todas las skins que quieras, también varias veces en la misma; cada skin guarda
--             los suyos, esté puesta o no, y quitarlo no cuesta nada (Daniel, 2026-12-13). El catálogo va aparte
--             (csgo_port/skins/catalogo_stickers.sql).
--
-- Lo que no se puede usar hoy (sin VIP) no se aplica en el servidor, igual que las skins.
-- Respaldo en replanteo182_funciones para la inversa (reversas/182_nombre_stattrak_stickers.sql).

begin;

do $$ begin
  if to_regclass('public.game_loadouts') is null then
    raise exception 'replanteo 182: falta el 179 (cuchillos y skins)';
  end if;
  if to_regclass('public.game_item_mods') is not null then
    raise exception 'replanteo 182: game_item_mods ya existe (¿ya se aplicó?)';
  end if;
end $$;

create table public.replanteo182_funciones (nombre text primary key, def text not null, acl aclitem[]);
alter table public.replanteo182_funciones enable row level security;
insert into public.replanteo182_funciones(nombre, def, acl)
select p.oid::regprocedure::text, pg_get_functiondef(p.oid), p.proacl from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('my_loadout', 'csstv_loadout');
insert into public.replanteo182_funciones(nombre, def, acl)
select 'view:shop_catalog', pg_get_viewdef('public.shop_catalog'::regclass),
       (select relacl from pg_class where oid = 'public.shop_catalog'::regclass);
insert into public.replanteo182_funciones(nombre, def)
select 'comment:shop_catalog', obj_description('public.shop_catalog'::regclass, 'pg_class')
 where obj_description('public.shop_catalog'::regclass, 'pg_class') is not null;

-- =====================================================================================================
-- 1. Stickers en shop_items
-- =====================================================================================================
alter table public.shop_items drop constraint shop_items_kind_check;
alter table public.shop_items add constraint shop_items_kind_check
  check (kind in ('frame', 'sticker', 'theme', 'name', 'background', 'avatar', 'knife', 'skin', 'weapon_sticker'));
alter table public.shop_items add column sticker_kit int check (sticker_kit between 1 and 100000);
comment on column public.shop_items.sticker_kit is 'Sticker de arma (kind weapon_sticker): el id de sticker_kits del juego. Replanteo 182';

alter table public.shop_items drop constraint shop_items_recurso;
alter table public.shop_items add constraint shop_items_recurso
  check (case when kind in ('knife', 'skin', 'weapon_sticker') then file is null and css_class is null
              else (file is null) <> (css_class is null) end);
alter table public.shop_items drop constraint shop_items_de_juego;
alter table public.shop_items add constraint shop_items_de_juego
  check ((kind in ('knife', 'skin', 'weapon_sticker')) = (game is not null)
         and (kind in ('knife', 'skin')) = (weapon is not null));
alter table public.shop_items add constraint shop_items_sticker_de_arma
  check ((kind = 'weapon_sticker') = (sticker_kit is not null)
         and (kind <> 'weapon_sticker' or (vip_only and def_index is null and paint_kit is null)));

do $$
declare d text := pg_get_viewdef('public.shop_catalog'::regclass);
begin
  if position('i.vip_points_price' in d) = 0 then
    raise exception 'replanteo 182: shop_catalog no tiene las columnas del 179';
  end if;
  execute 'create or replace view public.shop_catalog as '
       || regexp_replace(rtrim(d, E'; \n'), 'i\.vip_points_price\s+FROM', 'i.vip_points_price, i.sticker_kit FROM');
end $$;

-- =====================================================================================================
-- 2. Lo personalizado de cada artículo
-- =====================================================================================================
create table public.game_item_mods (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  item_id    text not null references public.shop_items(id) on delete cascade,
  name_tag   text check (char_length(name_tag) between 1 and 20 and name_tag !~ '[[:cntrl:]"\\<>%;]' and name_tag = btrim(name_tag)),
  stattrak   boolean not null default false,
  kills      int not null default 0 check (kills between 0 and 10000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
comment on table public.game_item_mods is
  'Nombre (name_tag) y StatTrak (stattrak, kills) de un cuchillo o una skin de CS:GO de la cuenta. Replanteo 182';

create table public.game_item_stickers (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  item_id    text not null references public.shop_items(id) on delete cascade,
  pos        smallint not null check (pos between 0 and 3),
  sticker_id text not null references public.shop_items(id) on delete cascade,
  primary key (user_id, item_id, pos)
);
comment on table public.game_item_stickers is
  'Los stickers de una skin de arma de la cuenta, en sus lugares 0 a 3. Un sticker comprado va en todas las skins que quieras. Replanteo 182';

alter table public.game_item_mods enable row level security;
alter table public.game_item_stickers enable row level security;
create policy "game_item_mods: su dueño ve" on public.game_item_mods for select to authenticated using (user_id = auth.uid());
create policy "game_item_stickers: su dueño ve" on public.game_item_stickers for select to authenticated using (user_id = auth.uid());
revoke all on table public.game_item_mods, public.game_item_stickers from public, anon, authenticated;
grant select on table public.game_item_mods, public.game_item_stickers to authenticated;
grant all on table public.game_item_mods, public.game_item_stickers to service_role;

-- El artículo que se personaliza: un cuchillo o una skin de CS:GO que la cuenta tiene y puede usar hoy.
create function public.item_mods_target(p_user uuid, p_item text) returns public.shop_items
  language plpgsql stable security definer set search_path = public as $$
declare i shop_items;
begin
  select * into i from shop_items where id = p_item;
  if not found or i.game is distinct from 'csgo' or i.kind not in ('knife', 'skin') then
    raise exception 'Solo se personalizan los cuchillos y las skins de CS:GO';
  end if;
  if not can_use_item(p_user, p_item) then
    raise exception '%', case when i.vip_only then 'Las skins se personalizan siendo VIP y comprándolas en la tienda'
                              else 'Primero compra ese cuchillo en la tienda' end using errcode = '42501';
  end if;
  return i;
end $$;

-- Nombre y StatTrak de un artículo propio. p_name null o vacío: sin nombre.
create function public.set_my_item_mods(p_item text, p_name text default null, p_stattrak boolean default false)
  returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_name text := nullif(btrim(coalesce(p_name, '')), '');
begin
  if v_uid is null then raise exception 'Inicia sesión' using errcode = '42501'; end if;
  perform item_mods_target(v_uid, p_item);
  if v_name is not null and char_length(v_name) > 20 then raise exception 'El nombre va de 1 a 20 caracteres'; end if;
  if v_name ~ '[[:cntrl:]"\\<>%;]' then raise exception 'El nombre no puede llevar comillas, barras, < >, %%, ; ni caracteres invisibles (saltos de línea, tabulaciones)'; end if;
  insert into game_item_mods (user_id, item_id, name_tag, stattrak) values (v_uid, p_item, v_name, coalesce(p_stattrak, false))
  on conflict (user_id, item_id) do update set name_tag = excluded.name_tag, stattrak = excluded.stattrak, updated_at = now();
  return my_loadout('csgo');
end $$;

-- Los stickers de una skin de arma tuya, puesta o no: p_stickers[1..4] son los lugares 0 a 3 (null o '' deja el lugar
-- vacío). Un sticker comprado se puede repetir en la misma skin y en otras: las demás skins no cambian.
create function public.set_my_item_stickers(p_item text, p_stickers text[])
  returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); i shop_items; s shop_items; k int; v_ids text[];
begin
  if v_uid is null then raise exception 'Inicia sesión' using errcode = '42501'; end if;
  i := item_mods_target(v_uid, p_item);
  if i.kind <> 'skin' or i.weapon ~ '^weapon_(knife|bayonet)' then
    raise exception 'Los stickers van en las skins de las armas, no en los cuchillos';
  end if;
  if coalesce(array_length(p_stickers, 1), 0) > 4 then raise exception 'Una skin lleva hasta 4 stickers'; end if;
  v_ids := array(select nullif(x, '') from unnest(coalesce(p_stickers, '{}')) x);
  for k in 1 .. coalesce(array_length(v_ids, 1), 0) loop
    continue when v_ids[k] is null;
    select * into s from shop_items where id = v_ids[k];
    if not found or s.kind <> 'weapon_sticker' then raise exception 'Ese no es un sticker de CS:GO'; end if;
    if not can_use_item(v_uid, s.id) then
      raise exception 'Primero compra el sticker «%» en la tienda (siendo VIP)', s.name using errcode = '42501';
    end if;
  end loop;
  delete from game_item_stickers where user_id = v_uid and item_id = p_item;
  insert into game_item_stickers (user_id, item_id, pos, sticker_id)
  select v_uid, p_item, g.n - 1, v_ids[g.n] from generate_subscripts(v_ids, 1) g(n) where v_ids[g.n] is not null;
  return my_loadout('csgo');
end $$;

-- Nombre, StatTrak y stickers de todos tus cuchillos y skins de un juego que tengan algo, estén puestos o no: para
-- "Ajustar" una skin que no tienes puesta (Daniel, 2026-12-13).
create function public.my_item_mods(p_game text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'item_id', x.item_id, 'name_tag', m.name_tag, 'stattrak', coalesce(m.stattrak, false), 'kills', coalesce(m.kills, 0),
           'stickers', coalesce((select jsonb_agg(jsonb_build_object('pos', st.pos, 'id', st.sticker_id, 'name', si.name,
                                                                     'sticker_kit', si.sticker_kit, 'rarity', si.rarity) order by st.pos)
                                   from game_item_stickers st join shop_items si on si.id = st.sticker_id
                                  where st.user_id = auth.uid() and st.item_id = x.item_id), '[]'::jsonb))
           order by x.item_id), '[]'::jsonb)
    from (select item_id from game_item_mods where user_id = auth.uid()
          union select item_id from game_item_stickers where user_id = auth.uid()) x
    join shop_items i on i.id = x.item_id and i.game = p_game
    left join game_item_mods m on m.user_id = auth.uid() and m.item_id = x.item_id $$;

-- =====================================================================================================
-- 3. Lo que ve la web y lo que recibe el servidor
-- =====================================================================================================
create or replace function public.my_loadout(p_game text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('slot', g.slot, 'item_id', g.item_id, 'kind', i.kind, 'name', i.name,
                                               'weapon', i.weapon, 'def_index', i.def_index, 'paint_kit', i.paint_kit,
                                               'rarity', i.rarity, 'wear', g.wear, 'seed', g.seed,
                                               'usable', can_use_item(g.user_id, g.item_id),
                                               -- (replanteo 182)
                                               'name_tag', m.name_tag, 'stattrak', coalesce(m.stattrak, false),
                                               'kills', coalesce(m.kills, 0),
                                               'stickers', coalesce((select jsonb_agg(jsonb_build_object(
                                                                      'pos', st.pos, 'id', st.sticker_id, 'name', si.name,
                                                                      'sticker_kit', si.sticker_kit, 'rarity', si.rarity) order by st.pos)
                                                                     from game_item_stickers st join shop_items si on si.id = st.sticker_id
                                                                    where st.user_id = g.user_id and st.item_id = g.item_id), '[]'::jsonb))
                            order by g.slot), '[]'::jsonb)
    from game_loadouts g join shop_items i on i.id = g.item_id
    left join game_item_mods m on m.user_id = g.user_id and m.item_id = g.item_id
   where g.user_id = auth.uid() and g.game = p_game $$;

-- Lo que necesita cml_skins, una línea por cosa (el plugin no tiene un lector de JSON). Las del 179:
--   K <def_index> <clase>                          el cuchillo puesto
--   S <clase> <paint_kit> <desgaste> <semilla>     una skin puesta
--   k <item_id> <clase> <def_index>|<nombre>       un cuchillo suyo (para !knife)
--   s <item_id> <clase> <paint_kit>|<nombre>       una skin suya (para !ws)
-- Y las del 182, de lo puesto (las del cuchillo van antes que las de su skin: si la skin tiene, ganan las suyas):
--   T <clase> <kills>                              StatTrak encendido
--   N <clase> <nombre>                             el nombre (puede tener espacios: va al final)
--   X <clase> <lugar> <sticker_kit>                un sticker
create or replace function public.csstv_loadout(p_token text, p_steam text) returns text[]
  language plpgsql security definer set search_path = public as $$
declare v_user uuid := loadout_user(p_token, p_steam);
begin
  if v_user is null then return '{}'; end if;
  return array(
    select l from (
      select 1 o, 0 o2, format('K %s %s', i.def_index, i.weapon) l, i.weapon w
        from game_loadouts g join shop_items i on i.id = g.item_id
       where g.user_id = v_user and g.game = 'csgo' and g.slot = 'knife' and can_use_item(v_user, i.id)
      union all
      select 2, 0, format('S %s %s %s %s', i.weapon, i.paint_kit, round(g.wear::numeric, 4), g.seed), i.weapon
        from game_loadouts g join shop_items i on i.id = g.item_id
       where g.user_id = v_user and g.game = 'csgo' and i.kind = 'skin' and can_use_item(v_user, i.id)
      union all
      select 3, 0, format('k %s %s %s|%s', i.id, i.weapon, i.def_index, i.name), i.weapon
        from shop_items i where i.game = 'csgo' and i.kind = 'knife' and can_use_item(v_user, i.id)
      union all
      select 4, 0, format('s %s %s %s|%s', i.id, i.weapon, i.paint_kit, i.name), i.weapon
        from shop_items i where i.game = 'csgo' and i.kind = 'skin' and can_use_item(v_user, i.id)
      union all
      -- (replanteo 182) nombre y StatTrak: primero los del cuchillo y después los de las skins.
      select 5, case when i.kind = 'knife' then 0 else 1 end, x.l, i.weapon
        from game_loadouts g join shop_items i on i.id = g.item_id
        join game_item_mods m on m.user_id = g.user_id and m.item_id = g.item_id
        cross join lateral (values (case when m.stattrak then format('T %s %s', i.weapon, m.kills) end),
                                   (case when m.name_tag is not null then format('N %s %s', i.weapon, m.name_tag) end)) x(l)
       where g.user_id = v_user and g.game = 'csgo' and x.l is not null and can_use_item(v_user, i.id)
      union all
      select 6, st.pos, format('X %s %s %s', i.weapon, st.pos, si.sticker_kit), i.weapon
        from game_loadouts g join shop_items i on i.id = g.item_id
        join game_item_stickers st on st.user_id = g.user_id and st.item_id = g.item_id
        join shop_items si on si.id = st.sticker_id
       where g.user_id = v_user and g.game = 'csgo' and i.kind = 'skin'
         and can_use_item(v_user, i.id) and can_use_item(v_user, si.id)
    ) x order by o, o2, w, l);
end $$;

-- StatTrak: el servidor suma las kills de la ronda por clase de arma ({"weapon_ak47": 3}). Cuentan en el artículo puesto
-- en ese lugar (para un cuchillo, su skin si tiene una puesta; si no, el cuchillo), si tiene el StatTrak encendido.
create function public.csstv_stattrak(p_token text, p_steam text, p_kills jsonb) returns void
  language plpgsql security definer set search_path = public as $$
declare v_user uuid := loadout_user(p_token, p_steam); e record; v_item text;
begin
  if v_user is null or jsonb_typeof(p_kills) is distinct from 'object' then return; end if;
  for e in select key, value from jsonb_each(p_kills) loop
    continue when e.key !~ '^weapon_[a-z0-9_]{2,40}$' or jsonb_typeof(e.value) <> 'number';
    continue when (e.value)::text::numeric not between 1 and 100;
    -- Primero la skin puesta en ese lugar (también la de un cuchillo) y después el cuchillo: el primero con el StatTrak
    -- encendido, que es el que muestra el juego.
    for v_item in select g.item_id from game_loadouts g join shop_items i on i.id = g.item_id
                   where g.user_id = v_user and g.game = 'csgo' and (g.slot = e.key or (g.slot = 'knife' and i.weapon = e.key))
                   order by (g.slot = 'knife') loop
      continue when not can_use_item(v_user, v_item);
      update game_item_mods set kills = least(kills + (e.value)::text::int, 10000000)
       where user_id = v_user and item_id = v_item and stattrak;
      exit when found;
    end loop;
  end loop;
end $$;

revoke all on function public.item_mods_target(uuid, text) from public, anon, authenticated;
revoke all on function public.set_my_item_mods(text, text, boolean) from public, anon;
revoke all on function public.set_my_item_stickers(text, text[]) from public, anon;
revoke all on function public.my_item_mods(text) from public, anon;
revoke all on function public.csstv_stattrak(text, text, jsonb) from public;
grant execute on function public.item_mods_target(uuid, text) to service_role;
grant execute on function public.set_my_item_mods(text, text, boolean) to authenticated, service_role;
grant execute on function public.set_my_item_stickers(text, text[]) to authenticated, service_role;
grant execute on function public.my_item_mods(text) to authenticated, service_role;
-- El servidor llama con la clave anon y su token, como csstv_loadout.
grant execute on function public.csstv_stattrak(text, text, jsonb) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
commit;
