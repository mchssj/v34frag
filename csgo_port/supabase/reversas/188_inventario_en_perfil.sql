-- Inversa del replanteo 188 (el inventario de CS:GO en el perfil y los presets). Los presets guardados se pierden, y la
-- preferencia csgo_inventory_public se borra de user_preferences.

begin;

do $$ begin
  if to_regclass('public.game_loadout_presets') is null then
    raise exception 'inversa 188: no está aplicada (falta game_loadout_presets)';
  end if;
end $$;

drop function public.csgo_preset_apply(uuid);
drop function public.csgo_preset_delete(uuid);
drop function public.csgo_preset_rename(uuid, text);
drop function public.csgo_presets(text, int, int);
drop function public.csgo_preset_save(uuid, text);
drop function public.csgo_preset_name(text);
drop function public.csgo_preset_json(public.game_loadout_presets);
drop function public.csgo_loadout_snapshot(uuid);
drop function public.csgo_preset_item(uuid, text);
drop function public.csgo_item_cost(uuid, text);
drop table public.game_loadout_presets;
drop function public.player_csgo_inventory(uuid, text, int, int);
drop function public.csgo_visible_loadout(uuid);
drop function public.csgo_item_stickers(uuid, text);
drop function public.set_my_csgo_inventory_public(boolean);
drop function public.csgo_inventory_public(uuid);

update public.user_preferences set preferences = preferences - 'csgo_inventory_public'
 where preferences ? 'csgo_inventory_public';

notify pgrst, 'reload schema';
commit;
