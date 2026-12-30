-- 203: el listado de torneos respeta los permisos (docs/bitacora/2026-12-29-listado-de-torneos-ocultos).
--   La 185 recreó event_list sin security_invoker: GET /events mostraba a cualquiera los torneos en pruebas, pendientes o rechazados.
--   "create or replace view … as" borra las opciones de la vista: hay que repetir "with (security_invoker = true)".
--   Va después de la 185. Inversa en docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/203_listado_de_torneos_ocultos.sql

begin;
set local lock_timeout = '5s';

alter view public.event_list set (security_invoker = true);

commit;
