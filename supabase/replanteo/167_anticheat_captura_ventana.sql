-- Replanteo 167: capturas de solo la ventana del juego (Daniel, 2026-11-28).
-- El agente 0.7.0 sigue capturando con el juego detrás de otra ventana (Alt+Tab, otro monitor): toma solo la ventana del
-- juego con Windows Graphics Capture, sin el escritorio, y la sube con method = 'window_capture'. Con el juego al frente
-- sigue siendo todo el monitor ('desktop_duplication' o 'bitblt_screen'). Va antes del agente 0.7.0: sin esto, la base
-- rechaza esas capturas. Docs: docs/bitacora/2026-11-28-anticheat-administrador-y-capturas.
begin;

do $$
begin
  if to_regclass('public.ac_screenshots') is null then raise exception 'replanteo 167: falta la 46'; end if;
end $$;

alter table public.ac_screenshots drop constraint ac_screenshots_method_check;
alter table public.ac_screenshots add constraint ac_screenshots_method_check
  check (method in ('desktop_duplication', 'bitblt_screen', 'window_capture'));

commit;
