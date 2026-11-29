-- Inversa del replanteo 167 (capturas de solo la ventana del juego). Falla si ya hay capturas 'window_capture':
-- borrarlas a mano (y sus .jpg del Storage) solo si Daniel lo decide, porque son evidencia.
begin;

do $$
begin
  if exists (select 1 from public.ac_screenshots where method = 'window_capture') then
    raise exception 'reversa 167: hay capturas window_capture; no se borran sin decidirlo';
  end if;
end $$;

alter table public.ac_screenshots drop constraint ac_screenshots_method_check;
alter table public.ac_screenshots add constraint ac_screenshots_method_check
  check (method in ('desktop_duplication', 'bitblt_screen'));

commit;
