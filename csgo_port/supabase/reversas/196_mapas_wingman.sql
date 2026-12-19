-- Inversa del 196: vuelve el pool de antes del 2 vs 2. Los mapas nuevos quedan en el catálogo, apagados (Cobblestone ya estaba).
begin;
do $$ begin if to_regclass('public.replanteo196_respaldo') is null then raise exception 'reversa 196: no está aplicado'; end if; end $$;
delete from public.mm_mode_maps where mode = 'csgo_2v2';
insert into public.mm_mode_maps (mode, map, position) select mode, map, position from public.replanteo196_respaldo;
update public.map_pool set active = false, veto_default = false where game = 'csgo' and name in ('de_shortnuke', 'de_shortdust', 'de_lake')
   and not exists (select 1 from public.mm_mode_maps m where m.game = 'csgo' and m.map = map_pool.name);
drop table public.replanteo196_respaldo;
select public.mm_emit('mm.config', null, null);
commit;
