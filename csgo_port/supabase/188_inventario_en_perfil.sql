-- Replanteo 188: el inventario de CS:GO en el perfil y los presets (plan docs/bitacora/2026-12-14-csgo-inventario-en-perfil).
-- Va después del 182 (y del 187 de main). Pedido por Daniel el 2026-12-14.
--
--   inventario: el perfil de cada jugador muestra lo que tiene puesto en CS:GO (lo que se le ve hoy en el servidor) y todo
--               lo que compró (cuchillos, skins y stickers). Público, también sin sesión; el dueño lo puede ocultar
--               (user_preferences.preferences->>'csgo_inventory_public', por defecto visible).
--   presets:    siendo VIP, hasta 10 por cuenta, con nombre. Guardan lo puesto de otro jugador (si su inventario está a la
--               vista) o lo tuyo: cuchillo, skins, desgaste, semilla, stickers y nombre de cada cosa. El StatTrak no se
--               copia. Usar uno pone lo que tienes y puedes usar, y devuelve lo que falta con su precio: copiar no regala
--               nada. Solo cambia los lugares que trae el preset. Borrar no pide VIP.
--
-- Inversa: reversas/188_inventario_en_perfil.sql.

begin;

do $$ begin
  if to_regclass('public.game_item_stickers') is null then
    raise exception 'replanteo 188: falta el 182 (nombre, StatTrak y stickers)';
  end if;
  if to_regclass('public.game_loadout_presets') is not null then
    raise exception 'replanteo 188: game_loadout_presets ya existe (¿ya se aplicó?)';
  end if;
end $$;

-- =====================================================================================================
-- 1. Mostrar u ocultar el inventario
-- =====================================================================================================
-- Visible salvo que el dueño lo haya apagado. Un valor raro en la preferencia (set_my_preferences acepta cualquier clave)
-- cuenta como visible: nunca da error.
create function public.csgo_inventory_public(p_user uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select coalesce((select u.preferences->'csgo_inventory_public' is distinct from 'false'::jsonb
                     from user_preferences u where u.user_id = p_user), true) $$;

create function public.set_my_csgo_inventory_public(p_public boolean) returns boolean
  language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Inicia sesión' using errcode = '42501'; end if;
  if p_public is null then raise exception 'Di si se muestra o no'; end if;
  insert into user_preferences as u (user_id, preferences) values (v_uid, jsonb_build_object('csgo_inventory_public', p_public))
  on conflict (user_id) do update
    set preferences = u.preferences || jsonb_build_object('csgo_inventory_public', p_public), updated_at = now();
  return p_public;
end $$;

-- =====================================================================================================
-- 2. Lo que se ve en el perfil
-- =====================================================================================================
-- Los stickers de un artículo de la cuenta que se le ven hoy (los que puede usar), en sus lugares.
create function public.csgo_item_stickers(p_user uuid, p_item text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('pos', st.pos, 'id', st.sticker_id, 'name', si.name,
                                               'sticker_kit', si.sticker_kit, 'rarity', si.rarity) order by st.pos), '[]'::jsonb)
    from game_item_stickers st join shop_items si on si.id = st.sticker_id
   where st.user_id = p_user and st.item_id = p_item and can_use_item(p_user, st.sticker_id) $$;

-- Lo puesto en CS:GO que se le ve hoy en el servidor (lo que no puede usar, como una skin sin VIP, no sale).
create function public.csgo_visible_loadout(p_user uuid) returns jsonb
  language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'slot', g.slot, 'item_id', g.item_id, 'kind', i.kind, 'name', i.name, 'weapon', i.weapon,
           'def_index', i.def_index, 'paint_kit', i.paint_kit, 'rarity', i.rarity, 'wear', g.wear, 'seed', g.seed,
           'usable', true, 'name_tag', m.name_tag, 'stattrak', coalesce(m.stattrak, false), 'kills', coalesce(m.kills, 0),
           'stickers', case when i.kind = 'skin' then csgo_item_stickers(p_user, g.item_id) else '[]'::jsonb end)
           order by g.slot), '[]'::jsonb)
    from game_loadouts g join shop_items i on i.id = g.item_id
    left join game_item_mods m on m.user_id = g.user_id and m.item_id = g.item_id
   where g.user_id = p_user and g.game = 'csgo' and can_use_item(p_user, g.item_id) $$;

-- El inventario de CS:GO de una ficha: lo puesto y una página de lo que tiene (p_kind: knife, skin o sticker), de lo más
-- raro a lo menos. Sin cuenta, account false; oculto (y no es tuyo), hidden true y nada más.
create function public.player_csgo_inventory(p_player uuid, p_kind text default 'skin', p_page int default 1, p_per int default 30)
  returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_user uuid; v_me uuid := auth.uid(); v_public boolean; v_db text; v_items jsonb; v_total int; v_counts jsonb;
begin
  if p_kind is null or p_kind not in ('knife', 'skin', 'sticker') then raise exception 'Tipo inválido'; end if;
  if p_page is null or p_page not between 1 and 1000 then raise exception 'Página inválida'; end if;
  if p_per is null or p_per not between 1 and 100 then raise exception 'Van de 1 a 100 por página'; end if;
  select user_id into v_user from players where id = p_player;
  if not found then raise exception 'No existe ese jugador' using errcode = 'P0002'; end if;
  if v_user is null then
    return jsonb_build_object('account', false, 'hidden', false, 'mine', false, 'public', false,
                              'loadout', '[]'::jsonb, 'items', '[]'::jsonb, 'total', 0, 'counts', '{}'::jsonb);
  end if;
  v_public := csgo_inventory_public(v_user);
  if not v_public and v_user is distinct from v_me then
    return jsonb_build_object('account', true, 'hidden', true, 'mine', false, 'public', false,
                              'loadout', '[]'::jsonb, 'items', '[]'::jsonb, 'total', 0, 'counts', '{}'::jsonb);
  end if;
  v_db := case p_kind when 'sticker' then 'weapon_sticker' else p_kind end;

  select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) into v_counts
    from (select case i.kind when 'weapon_sticker' then 'sticker' else i.kind end k, count(*) n
            from user_items u join shop_items i on i.id = u.item_id
           where u.user_id = v_user and i.game = 'csgo' and (u.expires_at is null or u.expires_at > now())
           group by 1) c;
  v_total := coalesce((v_counts->>p_kind)::int, 0);

  select coalesce(jsonb_agg(x.j order by x.rr desc nulls last, x.name, x.id), '[]'::jsonb) into v_items
    from (select i.id, i.name, i.rarity_rank rr, jsonb_build_object(
                   'id', i.id, 'kind', p_kind, 'name', i.name, 'weapon', coalesce(i.weapon, ''), 'def_index', i.def_index,
                   'paint_kit', i.paint_kit, 'rarity', i.rarity, 'sticker_kit', i.sticker_kit,
                   'usable', can_use_item(v_user, i.id),
                   'equipped', exists (select 1 from game_loadouts g where g.user_id = v_user and g.game = 'csgo' and g.item_id = i.id),
                   'name_tag', m.name_tag, 'stattrak', coalesce(m.stattrak, false), 'kills', coalesce(m.kills, 0),
                   'stickers', case when i.kind = 'skin' then csgo_item_stickers(v_user, i.id) else '[]'::jsonb end) j
            from user_items u join shop_items i on i.id = u.item_id
            left join game_item_mods m on m.user_id = v_user and m.item_id = i.id
           where u.user_id = v_user and i.game = 'csgo' and i.kind = v_db and (u.expires_at is null or u.expires_at > now())
           order by i.rarity_rank desc nulls last, i.name, i.id
           offset (p_page - 1) * p_per limit p_per) x;

  return jsonb_build_object('account', true, 'hidden', false, 'mine', coalesce(v_user = v_me, false), 'public', v_public,
                            'loadout', csgo_visible_loadout(v_user), 'items', v_items, 'total', v_total, 'counts', v_counts);
end $$;

-- =====================================================================================================
-- 3. Presets
-- =====================================================================================================
create table public.game_loadout_presets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  game          text not null references public.games(code),
  name          text not null check (char_length(name) between 1 and 40 and name = btrim(name) and name !~ '[[:cntrl:]]'),
  items         jsonb not null check (jsonb_typeof(items) = 'array'),
  source_player uuid references public.players(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table public.game_loadout_presets is
  'Equipos de CS:GO guardados por un VIP (hasta 10): copiados del perfil de otro jugador (source_player) o el suyo. items: '
  '[{slot, item_id, wear, seed, name_tag, stickers: [{pos, id}]}]. Replanteo 188';
comment on column public.game_loadout_presets.source_player is 'La ficha de donde se copió; null si es el equipo propio';
create index game_loadout_presets_user on public.game_loadout_presets (user_id, game, created_at desc);
alter table public.game_loadout_presets enable row level security;
create policy "game_loadout_presets: su dueño ve" on public.game_loadout_presets for select to authenticated using (user_id = auth.uid());
revoke all on table public.game_loadout_presets from public, anon, authenticated;
grant select on table public.game_loadout_presets to authenticated;
grant all on table public.game_loadout_presets to service_role;

-- Lo que cuesta hoy un artículo para la cuenta (con la oferta de la semana y el precio VIP de los cuchillos); null si ya no
-- está a la venta.
create function public.csgo_item_cost(p_user uuid, p_item text) returns int
  language sql stable security definer set search_path = public as $$
  select case when c.kind = 'knife'
              then case when c.vip_points_price is not null and c.vip_points_price < c.price and is_vip(p_user)
                        then c.vip_points_price else c.price end
              else c.vip_price end
    from shop_catalog c where c.id = p_item $$;

-- Un artículo del preset como lo ve la cuenta: si lo tiene, si lo puede usar y cuánto le cuesta.
create function public.csgo_preset_item(p_user uuid, p_item text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
           'id', i.id, 'kind', case i.kind when 'weapon_sticker' then 'sticker' else i.kind end, 'name', i.name,
           'weapon', coalesce(i.weapon, ''), 'def_index', i.def_index, 'paint_kit', i.paint_kit, 'rarity', i.rarity,
           'sticker_kit', i.sticker_kit, 'vip_only', i.vip_only,
           'owned', exists (select 1 from user_items u where u.user_id = p_user and u.item_id = i.id
                                                         and (u.expires_at is null or u.expires_at > now())),
           'usable', can_use_item(p_user, i.id), 'cost', csgo_item_cost(p_user, i.id))
    from shop_items i where i.id = p_item $$;

-- Lo puesto que se le ve a una cuenta, para guardarlo: sin el StatTrak.
create function public.csgo_loadout_snapshot(p_user uuid) returns jsonb
  language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'slot', g.slot, 'item_id', g.item_id, 'wear', g.wear, 'seed', g.seed, 'name_tag', m.name_tag,
           'stickers', coalesce((select jsonb_agg(jsonb_build_object('pos', st.pos, 'id', st.sticker_id) order by st.pos)
                                   from game_item_stickers st
                                  where st.user_id = p_user and st.item_id = g.item_id and can_use_item(p_user, st.sticker_id)),
                                '[]'::jsonb))
           order by g.slot), '[]'::jsonb)
    from game_loadouts g
    left join game_item_mods m on m.user_id = g.user_id and m.item_id = g.item_id
   where g.user_id = p_user and g.game = 'csgo' and can_use_item(p_user, g.item_id) $$;

-- Un preset como lo devuelve la API: cada lugar con su artículo y sus stickers vistos por la cuenta.
create function public.csgo_preset_json(p game_loadout_presets) returns jsonb
  language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
           'id', p.id, 'name', p.name, 'created_at', p.created_at, 'updated_at', p.updated_at,
           'source', case when p.source_player is null then null
                          else (select jsonb_build_object('id', pl.id, 'nick', pl.nick) from players pl where pl.id = p.source_player) end,
           'items', coalesce((select jsonb_agg(jsonb_build_object(
                                       'slot', e->>'slot', 'wear', (e->>'wear')::real, 'seed', (e->>'seed')::int,
                                       'name_tag', e->>'name_tag', 'item', csgo_preset_item(p.user_id, e->>'item_id'),
                                       'stickers', coalesce((select jsonb_agg(jsonb_build_object('pos', (s->>'pos')::int,
                                                                                                 'item', csgo_preset_item(p.user_id, s->>'id'))
                                                                              order by (s->>'pos')::int)
                                                               from jsonb_array_elements(e->'stickers') s
                                                              where exists (select 1 from shop_items si where si.id = s->>'id')), '[]'::jsonb))
                                     order by (e->>'slot' = 'knife') desc, e->>'slot')
                                from jsonb_array_elements(p.items) e
                               where exists (select 1 from shop_items i where i.id = e->>'item_id')), '[]'::jsonb)) $$;

create function public.csgo_preset_name(p_name text) returns text
  language plpgsql immutable set search_path = public as $$
declare v text := btrim(coalesce(p_name, ''));
begin
  if char_length(v) not between 1 and 40 then raise exception 'El nombre del preset va de 1 a 40 caracteres'; end if;
  if v ~ '[[:cntrl:]]' then raise exception 'El nombre no puede llevar caracteres invisibles (saltos de línea, tabulaciones)'; end if;
  return v;
end $$;

-- Guardar como preset lo puesto de una ficha (p_player) o lo tuyo (p_player null). Siendo VIP y con menos de 10.
create function public.csgo_preset_save(p_player uuid, p_name text) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_src uuid; v_name text; v_items jsonb; p game_loadout_presets;
begin
  if v_uid is null then raise exception 'Inicia sesión' using errcode = '42501'; end if;
  if not is_vip(v_uid) then raise exception 'Los presets son para VIP' using errcode = '42501'; end if;
  v_name := csgo_preset_name(p_name);
  if p_player is null then
    v_src := v_uid;
  else
    select user_id into v_src from players where id = p_player;
    if not found then raise exception 'No existe ese jugador' using errcode = 'P0002'; end if;
    if v_src is null then raise exception 'Ese jugador no tiene cuenta: no tiene inventario'; end if;
    if v_src <> v_uid and not csgo_inventory_public(v_src) then
      raise exception 'Este jugador ocultó su inventario' using errcode = '42501';
    end if;
  end if;
  v_items := csgo_loadout_snapshot(v_src);
  if jsonb_array_length(v_items) = 0 then
    raise exception '%', case when v_src = v_uid then 'No tienes nada puesto en CS:GO para guardar'
                              else 'Ese jugador no tiene nada puesto en CS:GO' end;
  end if;
  -- Dos guardados a la vez no pasan el tope.
  perform 1 from profiles where id = v_uid for update;
  if (select count(*) from game_loadout_presets where user_id = v_uid and game = 'csgo') >= 10 then
    raise exception 'Ya tienes 10 presets: borra uno para guardar otro';
  end if;
  insert into game_loadout_presets (user_id, game, name, items, source_player)
  values (v_uid, 'csgo', v_name, v_items, case when v_src = v_uid then null else p_player end)
  returning * into p;
  return csgo_preset_json(p);
end $$;

-- Tus presets de CS:GO: p_sort recent (los últimos primero) o name.
create function public.csgo_presets(p_sort text default 'recent', p_page int default 1, p_per int default 10) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_items jsonb; v_total int;
begin
  if v_uid is null then raise exception 'Inicia sesión' using errcode = '42501'; end if;
  if p_sort is null or p_sort not in ('recent', 'name') then raise exception 'Orden inválido'; end if;
  if p_page is null or p_page not between 1 and 100 then raise exception 'Página inválida'; end if;
  if p_per is null or p_per not between 1 and 50 then raise exception 'Van de 1 a 50 por página'; end if;
  select count(*) into v_total from game_loadout_presets where user_id = v_uid and game = 'csgo';
  select coalesce(jsonb_agg(csgo_preset_json(x.p) order by x.ord), '[]'::jsonb) into v_items
    from (select p, row_number() over (order by case when p_sort = 'name' then lower(p.name) end, p.created_at desc, p.id) ord
            from game_loadout_presets p where p.user_id = v_uid and p.game = 'csgo'
           order by ord offset (p_page - 1) * p_per limit p_per) x;
  return jsonb_build_object('items', v_items, 'total', v_total, 'vip', is_vip(v_uid));
end $$;

create function public.csgo_preset_rename(p_id uuid, p_name text) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); p game_loadout_presets;
begin
  if v_uid is null then raise exception 'Inicia sesión' using errcode = '42501'; end if;
  if not is_vip(v_uid) then raise exception 'Los presets son para VIP' using errcode = '42501'; end if;
  update game_loadout_presets set name = csgo_preset_name(p_name), updated_at = now()
   where id = p_id and user_id = v_uid returning * into p;
  if not found then raise exception 'No existe ese preset' using errcode = 'P0002'; end if;
  return csgo_preset_json(p);
end $$;

-- Borrar no pide VIP: si se terminó, los presets quedan guardados y se pueden borrar.
create function public.csgo_preset_delete(p_id uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión' using errcode = '42501'; end if;
  delete from game_loadout_presets where id = p_id and user_id = auth.uid();
  if not found then raise exception 'No existe ese preset' using errcode = 'P0002'; end if;
end $$;

-- Usar un preset: en cada lugar que trae, pone el artículo si lo puedes usar (con su desgaste y semilla), y en esa skin los
-- stickers que tienes (los demás lugares quedan vacíos) y el nombre, si el preset tiene uno. Las armas que el preset no trae
-- no cambian. Devuelve cuántos lugares se pusieron, lo que falta (sin repetir, con su precio) y lo puesto.
create function public.csgo_preset_apply(p_id uuid) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); p game_loadout_presets; e jsonb; s jsonb; v_item text; v_applied int := 0;
  v_missing text[] := '{}';
begin
  if v_uid is null then raise exception 'Inicia sesión' using errcode = '42501'; end if;
  if not is_vip(v_uid) then raise exception 'Los presets son para VIP' using errcode = '42501'; end if;
  select * into p from game_loadout_presets where id = p_id and user_id = v_uid;
  if not found then raise exception 'No existe ese preset' using errcode = 'P0002'; end if;
  for e in select x from jsonb_array_elements(p.items) x loop
    v_item := e->>'item_id';
    continue when not exists (select 1 from shop_items where id = v_item);
    -- Los stickers que faltan se listan aunque falte la skin: para verla como en el preset hacen falta todos.
    for s in select y from jsonb_array_elements(coalesce(e->'stickers', '[]'::jsonb)) y loop
      if exists (select 1 from shop_items where id = s->>'id') and not can_use_item(v_uid, s->>'id') then
        v_missing := v_missing || (s->>'id');
      end if;
    end loop;
    if not can_use_item(v_uid, v_item) then
      v_missing := v_missing || v_item;
      continue;
    end if;
    perform loadout_set(v_uid, 'csgo', e->>'slot', v_item, (e->>'wear')::real, (e->>'seed')::int);
    v_applied := v_applied + 1;
    if (select kind from shop_items where id = v_item) = 'skin' and (e->>'slot') !~ '^weapon_(knife|bayonet)' then
      delete from game_item_stickers where user_id = v_uid and item_id = v_item;
      insert into game_item_stickers (user_id, item_id, pos, sticker_id)
      select v_uid, v_item, (y->>'pos')::smallint, y->>'id'
        from jsonb_array_elements(coalesce(e->'stickers', '[]'::jsonb)) y
       where exists (select 1 from shop_items where id = y->>'id') and can_use_item(v_uid, y->>'id')
      on conflict do nothing;
    end if;
    if nullif(e->>'name_tag', '') is not null then
      insert into game_item_mods (user_id, item_id, name_tag) values (v_uid, v_item, e->>'name_tag')
      on conflict (user_id, item_id) do update set name_tag = excluded.name_tag, updated_at = now();
    end if;
  end loop;
  return jsonb_build_object(
    'applied', v_applied,
    'missing', coalesce((select jsonb_agg(csgo_preset_item(v_uid, m.id) order by m.first)
                           from (select id, min(n) first from unnest(v_missing) with ordinality u(id, n) group by id) m), '[]'::jsonb),
    'loadout', my_loadout('csgo'));
end $$;

-- =====================================================================================================
-- 4. Permisos
-- =====================================================================================================
revoke all on function public.csgo_inventory_public(uuid) from public, anon, authenticated;
revoke all on function public.csgo_item_stickers(uuid, text) from public, anon, authenticated;
revoke all on function public.csgo_visible_loadout(uuid) from public, anon, authenticated;
revoke all on function public.csgo_item_cost(uuid, text) from public, anon, authenticated;
revoke all on function public.csgo_preset_item(uuid, text) from public, anon, authenticated;
revoke all on function public.csgo_loadout_snapshot(uuid) from public, anon, authenticated;
revoke all on function public.csgo_preset_json(public.game_loadout_presets) from public, anon, authenticated;
revoke all on function public.csgo_preset_name(text) from public, anon, authenticated;
revoke all on function public.set_my_csgo_inventory_public(boolean) from public, anon;
revoke all on function public.player_csgo_inventory(uuid, text, int, int) from public;
revoke all on function public.csgo_preset_save(uuid, text) from public, anon;
revoke all on function public.csgo_presets(text, int, int) from public, anon;
revoke all on function public.csgo_preset_rename(uuid, text) from public, anon;
revoke all on function public.csgo_preset_delete(uuid) from public, anon;
revoke all on function public.csgo_preset_apply(uuid) from public, anon;
grant execute on function public.csgo_inventory_public(uuid), public.csgo_item_stickers(uuid, text),
  public.csgo_visible_loadout(uuid), public.csgo_item_cost(uuid, text), public.csgo_preset_item(uuid, text),
  public.csgo_loadout_snapshot(uuid), public.csgo_preset_json(public.game_loadout_presets), public.csgo_preset_name(text)
  to service_role;
-- El perfil se ve también sin sesión.
grant execute on function public.player_csgo_inventory(uuid, text, int, int) to anon, authenticated, service_role;
grant execute on function public.set_my_csgo_inventory_public(boolean), public.csgo_preset_save(uuid, text),
  public.csgo_presets(text, int, int), public.csgo_preset_rename(uuid, text), public.csgo_preset_delete(uuid),
  public.csgo_preset_apply(uuid) to authenticated, service_role;

notify pgrst, 'reload schema';
commit;
