-- Inversa del replanteo 191 (la cola de cada juego por separado). Va antes que la inversa del 190. No se pierden datos.

begin;

do $$
declare r record;
begin
  if to_regclass('public.replanteo191_respaldo') is null then raise exception 'inversa 191: no está aplicada'; end if;
  for r in select * from public.replanteo191_respaldo order by orden desc loop execute r.def; end loop;
end $$;

drop function public.mm_queue_by_game();
drop table public.replanteo191_respaldo;

commit;
