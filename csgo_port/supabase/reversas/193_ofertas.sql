-- Inversa del replanteo 193 (las ofertas de la tienda de CS:GO). Va antes que la inversa del 192.
-- Vuelven los precios de siempre y se borra el historial de ofertas. Lo comprado en oferta queda, con lo que se pagó.
-- Antes hay que volver a la API anterior: la nueva pide las columnas de las ofertas.

begin;

do $$ begin
  if to_regclass('public.replanteo193_respaldo') is null then raise exception 'inversa 193: no está aplicada'; end if;
end $$;

drop view public.shop_catalog;
do $$ begin
  execute 'create view public.shop_catalog as ' || (select def from public.replanteo193_respaldo where firma = 'vista');
  execute (select def from public.replanteo193_respaldo where firma = 'csgo_preset_item');
  execute 'drop function public.shop_buy(text, integer)';
  execute (select def from public.replanteo193_respaldo where firma = 'shop_buy');
end $$;
grant all on public.shop_catalog to anon, authenticated, service_role;
revoke all on function public.shop_buy(text) from public, anon;
grant execute on function public.shop_buy(text) to authenticated, service_role;

drop function public.shop_deals_tick(timestamptz);
drop table public.shop_deals;
drop table public.replanteo193_respaldo;

commit;
