-- Inversa del replanteo 182 (nombre, StatTrak y stickers de CS:GO). Deja la tienda como después del 179.
-- Aborta si alguien ya compró o recibió un sticker de arma (se perdería): primero hay que devolverlo (admin_item_revoke, y
-- las monedas con admin_points_grant) y borrarlo a mano. Los nombres y los contadores de StatTrak se pierden.

begin;

-- Pone en una función o vista los permisos guardados (proacl o relacl): los de antes, ni más ni menos.
create or replace function pg_temp.poner_acl(obj text, es_vista boolean, acl aclitem[]) returns void language plpgsql as $$
declare r record; k text := case when es_vista then 'table' else 'function' end;
  v_owner oid := case when es_vista then (select relowner from pg_class where oid = to_regclass(obj))
                      else (select proowner from pg_proc where oid = to_regprocedure(obj)) end;
begin
  execute format('revoke all on %s %s from public, anon, authenticated, service_role', k, obj);
  if acl is null then
    if not es_vista then execute format('grant execute on function %s to public', obj); end if;
    return;
  end if;
  for r in select a.privilege_type, a.grantee from aclexplode(acl) a where a.grantee <> v_owner loop
    execute format('grant %s on %s %s to %s', r.privilege_type, k, obj,
                   case when r.grantee = 0 then 'public' else quote_ident(r.grantee::regrole::text) end);
  end loop;
end $$;

do $$ begin
  if to_regclass('public.replanteo182_funciones') is null then
    raise exception 'inversa 182: no está aplicada (falta replanteo182_funciones)';
  end if;
  if exists (select 1 from public.user_items u join public.shop_items i on i.id = u.item_id where i.kind = 'weapon_sticker') then
    raise exception 'inversa 182: hay stickers de arma comprados o regalados';
  end if;
end $$;

drop function public.csstv_stattrak(text, text, jsonb);
drop function public.my_item_mods(text);
drop function public.set_my_item_stickers(text, text[]);
drop function public.set_my_item_mods(text, text, boolean);
drop function public.item_mods_target(uuid, text);
drop table public.game_item_stickers;
drop table public.game_item_mods;

-- my_loadout y csstv_loadout como antes, con sus permisos.
do $$
declare r record;
begin
  for r in select nombre, def, acl from public.replanteo182_funciones where nombre !~ '^(view|comment):' loop
    execute r.def;
    perform pg_temp.poner_acl('public.' || r.nombre, false, r.acl);
  end loop;
end $$;

-- El catálogo sin sticker_kit (una vista no pierde columnas con create or replace).
drop view public.shop_catalog;
do $$ begin
  execute 'create view public.shop_catalog as ' || (select def from public.replanteo182_funciones where nombre = 'view:shop_catalog');
end $$;
select pg_temp.poner_acl('public.shop_catalog', true, acl) from public.replanteo182_funciones where nombre = 'view:shop_catalog';
do $$ begin
  if exists (select 1 from public.replanteo182_funciones where nombre = 'comment:shop_catalog') then
    execute format('comment on view public.shop_catalog is %L',
                   (select def from public.replanteo182_funciones where nombre = 'comment:shop_catalog'));
  end if;
end $$;

delete from public.shop_items where kind = 'weapon_sticker';
alter table public.shop_items drop constraint shop_items_sticker_de_arma;
alter table public.shop_items drop constraint shop_items_de_juego;
alter table public.shop_items add constraint shop_items_de_juego
  check ((kind in ('knife', 'skin')) = (game is not null and weapon is not null));
alter table public.shop_items drop constraint shop_items_recurso;
alter table public.shop_items add constraint shop_items_recurso
  check (case when kind in ('knife', 'skin') then file is null and css_class is null else (file is null) <> (css_class is null) end);
alter table public.shop_items drop column sticker_kit;
alter table public.shop_items drop constraint shop_items_kind_check;
alter table public.shop_items add constraint shop_items_kind_check
  check (kind in ('frame', 'sticker', 'theme', 'name', 'background', 'avatar', 'knife', 'skin'));
drop table public.replanteo182_funciones;

notify pgrst, 'reload schema';
commit;
