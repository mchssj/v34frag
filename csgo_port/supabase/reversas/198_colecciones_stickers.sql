-- Inversa del 198: los stickers de arma vuelven al valor de antes (el de todo lo de CS:GO).
begin;
update public.shop_items set collection = 'cs' where kind = 'weapon_sticker';
commit;
