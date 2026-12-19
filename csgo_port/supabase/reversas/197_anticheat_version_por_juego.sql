-- Inversa del 197: las siete funciones vuelven a como estaban. Antes, quitar la mínima de CS:GO no hace falta: deja de existir.
begin;
do $$
declare r record;
begin
  if to_regclass('public.replanteo197_respaldo') is null then raise exception 'reversa 197: no está aplicado'; end if;
  for r in select def from public.replanteo197_respaldo loop execute r.def; end loop;
end $$;
drop function public.ac_outdated(uuid, text);
drop function public.ac_min_version(text);
alter table public.ac_config drop column agent_min_by_game;
drop table public.replanteo197_respaldo;
commit;
