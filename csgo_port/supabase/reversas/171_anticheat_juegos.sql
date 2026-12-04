-- Inversa del replanteo 171 (el anticheat en CSSO y CS:GO): ac_heartbeat y ac_bridge_player como antes, sin game_csgo ni
-- game_csso. Después de esto, el Bridge de CSSO y CS:GO tiene que volver a no exigir el agente (1.6.0).

begin;

do $$ begin
  if to_regclass('public.replanteo171_funciones') is null then
    raise exception 'inversa 171: no está aplicada (falta replanteo171_funciones)';
  end if;
end $$;

do $$
declare r record;
begin
  for r in select nombre, def from public.replanteo171_funciones loop
    execute r.def;  -- create or replace: conserva los permisos
  end loop;
end $$;

alter table public.ac_devices drop column game_csgo, drop column game_csso;
drop table public.replanteo171_funciones;

notify pgrst, 'reload schema';
commit;
