-- Inversa de la 208. No se pierde ningún dato.

begin;
set local lock_timeout = '5s';

drop index if exists public.mm_queue_log_left_at;

commit;
