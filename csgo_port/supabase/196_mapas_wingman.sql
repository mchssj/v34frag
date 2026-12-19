-- 196: los mapas del 2 vs 2 de CS:GO (docs/bitacora/2026-12-19-csgo-wingman). Va con el reporter 2.14.0-juegos, que carga en
-- modo Wingman las versiones reducidas de Inferno, Overpass, Vertigo y Cobblestone.

begin;

do $$ begin
  if to_regclass('public.replanteo196_respaldo') is not null then raise exception 'replanteo 196: ya se aplicó'; end if;
  if exists (select 1 from mm_lobbies where mode = 'csgo_2v2' and status not in ('finished', 'cancelled')) then raise exception 'replanteo 196: hay una sala de 2 vs 2 abierta'; end if;
end $$;

create table public.replanteo196_respaldo as select mode, map, position from public.mm_mode_maps where mode = 'csgo_2v2';
alter table public.replanteo196_respaldo enable row level security;
revoke all on public.replanteo196_respaldo from public, anon, authenticated;

insert into public.map_pool (name, versions, position, active, veto_default, game)
  select n, array[n], 310 + o, true, false, 'csgo' from unnest(array['de_shortnuke', 'de_shortdust', 'de_lake', 'de_cbble']) with ordinality t(n, o)
  on conflict (game, name) do update set active = true;

delete from public.mm_mode_maps where mode = 'csgo_2v2';
insert into public.mm_mode_maps (mode, map, position)
  select 'csgo_2v2', n, o from unnest(array['de_cbble', 'de_inferno', 'de_lake', 'de_overpass', 'de_shortdust', 'de_shortnuke', 'de_vertigo']) with ordinality t(n, o);
delete from public.mm_prevetos p where p.mode = 'csgo_2v2' and not exists (select 1 from public.mm_mode_maps m where m.mode = p.mode and m.map = p.map);

select public.mm_emit('mm.config', null, null);

commit;
