-- 194: en oferta, un precio vacío sigue vacío (docs/bitacora/2026-12-19-csgo-ofertas). Va después del 193.
-- greatest() ignora los null: el 193 daba 1 en vip_points_price de skins, guantes y stickers, y en vip_price de los cuchillos.
-- No se llegó a cobrar: cada tipo usa su otro precio. Se puede correr de nuevo. Lo deshace la inversa del 193.

begin;

do $$
declare d text := replace(pg_get_viewdef('public.shop_catalog'::regclass, true), E'\r', ''); c text;
begin
  if to_regclass('public.replanteo193_respaldo') is null then raise exception 'replanteo 194: falta el 193'; end if;
  foreach c in array array['vip_price', 'vip_points_price'] loop
    if position(format('WHEN d.pct IS NULL OR i.%s IS NULL THEN', c) in d) > 0 then continue; end if;
    if position(format('WHEN d.pct IS NULL THEN i.%s', c) in d) = 0 then raise exception 'replanteo 194: no se encontró %', c; end if;
    d := replace(d, format('WHEN d.pct IS NULL THEN i.%s', c), format('WHEN d.pct IS NULL OR i.%s IS NULL THEN i.%s', c, c));
  end loop;
  execute 'create or replace view public.shop_catalog as ' || d;
end $$;

commit;
