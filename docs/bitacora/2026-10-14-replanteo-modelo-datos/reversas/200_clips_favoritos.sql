-- Inversa del replanteo 200. Borra los clips favoritos que se hayan marcado.
begin;
drop function public.clip_favorite_set(uuid, boolean);
drop table public.clip_favorites;
notify pgrst, 'reload schema';
commit;
