-- 208: la limpieza de mm_queue_log sin leerla entera (docs/bitacora/2027-01-01-menos-consultas).
--   mm_tick borra cada 2 s lo de más de 180 días y, sin un índice por fecha, leía toda la tabla: 6 de sus 27 ms.
--   Inversa en docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/208_indice_limpieza_de_la_cola.sql

begin;
set local lock_timeout = '5s';

create index mm_queue_log_left_at on public.mm_queue_log (left_at);

commit;
