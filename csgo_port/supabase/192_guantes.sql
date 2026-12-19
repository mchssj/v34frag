-- 192: los guantes de CS:GO (docs/bitacora/2026-12-18-csgo-guantes, Daniel 2026-12-18). Va después del 191, y después de
-- este, skins/catalogo_guantes.sql (los 72 artículos).
-- shop_items suma el tipo `glove` (def_index y paint_kit, siempre VIP) y game_loadouts el lugar `gloves`: un par para T y CT.
-- El desgaste de los guantes va de 0.06 a 0.80. Sin nombre, StatTrak ni stickers (item_mods_target ya los rechaza).
-- csstv_loadout suma "G <def> <kit> <desgaste> <semilla>" (los puestos) y "g <id> <def> <kit>|<nombre>" (los que tiene):
-- un cml_skins anterior a la 1.3.0 no conoce esas líneas y las ignora.
-- Respaldo en replanteo192_respaldo, para la inversa (reversas/192_guantes.sql).

begin;

do $$ begin
  if to_regclass('public.replanteo192_respaldo') is not null then raise exception 'replanteo 192: ya se aplicó'; end if;
  if to_regclass('public.replanteo191_respaldo') is null then raise exception 'replanteo 192: falta el 191'; end if;
end $$;

create table public.replanteo192_respaldo (
  orden int generated always as identity primary key, firma text not null unique, def text not null);
alter table public.replanteo192_respaldo enable row level security;
revoke all on public.replanteo192_respaldo from public, anon, authenticated;

create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int; a text; b text;
begin
  insert into public.replanteo192_respaldo (firma, def) values (fn::text, pg_get_functiondef(fn));
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then raise exception 'replanteo 192: en % no se encontró: %', fn, left(a, 120); end if;
    d := replace(d, a, b);
  end loop;
  execute d;
end $$;

-- 1. Las tablas.
alter table public.shop_items
  drop constraint shop_items_kind_check,
  drop constraint shop_items_recurso,
  drop constraint shop_items_de_juego,
  add constraint shop_items_kind_check check (
    kind in ('frame', 'sticker', 'theme', 'name', 'background', 'avatar', 'knife', 'skin', 'weapon_sticker', 'glove')),
  add constraint shop_items_recurso check (
    case when kind in ('knife', 'skin', 'weapon_sticker', 'glove') then file is null and css_class is null
         else (file is null) <> (css_class is null) end),
  add constraint shop_items_de_juego check (
    (kind in ('knife', 'skin', 'weapon_sticker', 'glove')) = (game is not null)
    and (kind in ('knife', 'skin')) = (weapon is not null)),
  add constraint shop_items_guantes check (
    kind <> 'glove' or (def_index is not null and paint_kit is not null and vip_only and not vip_reward));

alter table public.game_loadouts
  drop constraint game_loadouts_slot_check,
  add constraint game_loadouts_slot_check check (slot in ('knife', 'gloves') or slot ~ '^weapon_[a-z0-9_]{2,40}$');

-- 2. Equipar. 0.06::real: el desgaste llega como real, y 0.06 de 4 bytes es menor que 0.06 de 8.
select pg_temp.reemplazar('public.loadout_set(uuid,text,text,text,real,integer)', array[
  ['declare i shop_items;', 'declare i shop_items; v_min real := 0.0001;'],
  ['not (p_slot = ''knife'' or', 'not (p_slot in (''knife'', ''gloves'') or'],
  ['(i.kind = ''skin'' and p_slot <> i.weapon) then',
   '(i.kind = ''skin'' and p_slot <> i.weapon)
     or ((i.kind = ''glove'') <> (p_slot = ''gloves'')) then -- (replanteo 192)'],
  ['case when i.vip_only then', 'case when i.kind = ''glove'' then ''Los guantes se usan siendo VIP y comprándolos en la tienda''
                              when i.vip_only then'],
  ['raise exception ''El desgaste va de 0 a 1''; end if;',
   'raise exception ''El desgaste va de 0 a 1''; end if;
  if i.kind = ''glove'' then
    v_min := 0.06;
    if p_wear < 0.06::real or p_wear > 0.8::real then raise exception ''El desgaste de los guantes va de 0.06 a 0.80''; end if;
  end if;'],
  ['coalesce(p_wear, 0.0001)', 'coalesce(p_wear, v_min)'],
  ['then g.wear else 0.0001 end', 'then g.wear else v_min end']]);

-- 3. Lo que lee el servidor.
select pg_temp.reemplazar('public.csstv_loadout(text,text)', array[
  ['    ) x order by o, o2, w, l);',
   '      union all
      -- (replanteo 192) los guantes puestos y los que tiene.
      select 7, 0, format(''G %s %s %s %s'', i.def_index, i.paint_kit, round(g.wear::numeric, 4), g.seed), ''''
        from game_loadouts g join shop_items i on i.id = g.item_id
       where g.user_id = v_user and g.game = ''csgo'' and g.slot = ''gloves'' and can_use_item(v_user, i.id)
      union all
      select 8, 0, format(''g %s %s %s|%s'', i.id, i.def_index, i.paint_kit, i.name), i.name
        from shop_items i where i.game = ''csgo'' and i.kind = ''glove'' and can_use_item(v_user, i.id)
    ) x order by o, o2, w, l);']]);

-- 4. Presets (los guantes, después del cuchillo) e inventario del perfil.
select pg_temp.reemplazar('public.csgo_preset_json(game_loadout_presets)', array[
  ['order by (e->>''slot'' = ''knife'') desc, e->>''slot''',
   'order by (e->>''slot'' = ''knife'') desc, (e->>''slot'' = ''gloves'') desc, e->>''slot''']]);
select pg_temp.reemplazar('public.player_csgo_inventory(uuid,text,integer,integer)', array[
  ['not in (''knife'', ''skin'', ''sticker'')', 'not in (''knife'', ''glove'', ''skin'', ''sticker'')']]);

commit;
