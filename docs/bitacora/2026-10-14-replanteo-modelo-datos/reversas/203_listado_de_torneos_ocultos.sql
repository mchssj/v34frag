-- Inversa de la 203. Ojo: el listado vuelve a mostrar a cualquiera los torneos en pruebas, pendientes o rechazados.

begin;
set local lock_timeout = '5s';

alter view public.event_list reset (security_invoker);

commit;
