-- Inversa del replanteo 179 (cuchillos y skins de CS:GO). Deja la tienda como después del 178.
-- Aborta si alguien ya compró, recibió o equipó un cuchillo o una skin (se perdería): primero hay que devolverlo
-- (admin_item_revoke, y los puntos o monedas con admin_points_grant) y borrarlo a mano.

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
  if to_regclass('public.replanteo179_funciones') is null then
    raise exception 'inversa 179: no está aplicada (falta replanteo179_funciones)';
  end if;
  if exists (select 1 from public.user_items u join public.shop_items i on i.id = u.item_id where i.kind in ('knife', 'skin'))
     or exists (select 1 from public.game_loadouts) then
    raise exception 'inversa 179: hay cuchillos o skins comprados, regalados o equipados';
  end if;
end $$;

drop function public.csstv_loadout_set(text, text, text, text);
drop function public.csstv_loadout(text, text);
drop function public.loadout_user(text, text);
drop function public.set_my_loadout(text, text, text, real, integer);
drop function public.my_loadout(text);
drop function public.loadout_set(uuid, text, text, text, real, integer);
drop table public.game_loadouts;

-- shop_buy y shop_weekly como antes, con sus permisos.
do $$
declare r record;
begin
  for r in select nombre, def, acl from public.replanteo179_funciones where nombre !~ '^(view|comment):' loop
    execute r.def;
    perform pg_temp.poner_acl('public.' || r.nombre, false, r.acl);
  end loop;
end $$;

-- El catálogo sin las columnas nuevas (una vista no pierde columnas con create or replace).
drop view public.shop_catalog;
do $$ begin
  execute 'create view public.shop_catalog as ' || (select def from public.replanteo179_funciones where nombre = 'view:shop_catalog');
end $$;
select pg_temp.poner_acl('public.shop_catalog', true, acl) from public.replanteo179_funciones where nombre = 'view:shop_catalog';
do $$ begin
  execute format('comment on view public.shop_catalog is %L',
                 (select def from public.replanteo179_funciones where nombre = 'comment:shop_catalog'));
end $$;

delete from public.shop_items where kind in ('knife', 'skin');
drop index public.shop_items_juego;
alter table public.shop_items drop constraint shop_items_vip_points_price;
alter table public.shop_items drop constraint shop_items_skin;
alter table public.shop_items drop constraint shop_items_cuchillo;
alter table public.shop_items drop constraint shop_items_de_juego;
alter table public.shop_items drop constraint shop_items_recurso;
alter table public.shop_items add constraint shop_items_recurso check ((file is null) <> (css_class is null));
alter table public.shop_items
  drop column rarity_rank, drop column vip_points_price, drop column rarity, drop column paint_kit, drop column def_index,
  drop column weapon, drop column game;
alter table public.shop_items drop constraint shop_items_kind_check;
alter table public.shop_items add constraint shop_items_kind_check
  check (kind in ('frame', 'sticker', 'theme', 'name', 'background', 'avatar'));
drop table public.replanteo179_funciones;

notify pgrst, 'reload schema';
commit;
