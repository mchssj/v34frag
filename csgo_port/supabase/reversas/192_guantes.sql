-- Inversa del replanteo 192 (los guantes de CS:GO). Va antes que la inversa del 191.
-- Borra los guantes: los artículos, los comprados y los puestos. Lo comprado y lo puesto queda copiado en
-- guantes_comprados_192 y guantes_puestos_192 (no se borran solas). Los puntos gastados vuelven solos: el saldo sale de user_items.
-- Los presets quedan igual: lo que nombra un artículo que no existe no se muestra ni se pone.
-- Para devolverlos, después de aplicar otra vez el 192 y el catálogo:
--   insert into user_items select * from guantes_comprados_192 on conflict do nothing;
--   insert into game_loadouts select * from guantes_puestos_192 on conflict do nothing;
-- Antes, volver a un cml_skins anterior no hace falta: el 1.3.0 sin líneas de guantes deja los de siempre.

begin;

do $$ begin
  if to_regclass('public.replanteo192_respaldo') is null then raise exception 'inversa 192: no está aplicada'; end if;
  if to_regclass('public.guantes_comprados_192') is not null or to_regclass('public.guantes_puestos_192') is not null then
    raise exception 'inversa 192: ya hay una copia de guantes de antes; guárdala con otro nombre';
  end if;
end $$;

create table public.guantes_comprados_192 as
  select u.* from public.user_items u join public.shop_items i on i.id = u.item_id where i.kind = 'glove';
create table public.guantes_puestos_192 as select * from public.game_loadouts where slot = 'gloves';
alter table public.guantes_comprados_192 enable row level security;
alter table public.guantes_puestos_192 enable row level security;
revoke all on public.guantes_comprados_192, public.guantes_puestos_192 from public, anon, authenticated;

do $$
declare r record;
begin
  for r in select * from public.replanteo192_respaldo order by orden desc loop execute r.def; end loop;
end $$;

delete from public.game_loadouts where slot = 'gloves';
delete from public.user_items u using public.shop_items i where i.id = u.item_id and i.kind = 'glove';
delete from public.shop_items where kind = 'glove';

alter table public.game_loadouts
  drop constraint game_loadouts_slot_check,
  add constraint game_loadouts_slot_check check (slot = 'knife' or slot ~ '^weapon_[a-z0-9_]{2,40}$');
alter table public.shop_items
  drop constraint shop_items_guantes,
  drop constraint shop_items_kind_check,
  drop constraint shop_items_recurso,
  drop constraint shop_items_de_juego,
  add constraint shop_items_kind_check check (
    kind in ('frame', 'sticker', 'theme', 'name', 'background', 'avatar', 'knife', 'skin', 'weapon_sticker')),
  add constraint shop_items_recurso check (
    case when kind in ('knife', 'skin', 'weapon_sticker') then file is null and css_class is null
         else (file is null) <> (css_class is null) end),
  add constraint shop_items_de_juego check (
    (kind in ('knife', 'skin', 'weapon_sticker')) = (game is not null)
    and (kind in ('knife', 'skin')) = (weapon is not null));

drop table public.replanteo192_respaldo;

commit;
