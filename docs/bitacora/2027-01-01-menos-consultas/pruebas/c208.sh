#!/usr/bin/env bash
# El 208: la limpieza usa el índice, borra lo mismo y mm_tick da lo mismo; la inversa lo saca. Base local; termina en rollback.
set -euo pipefail
cd "$(dirname "$0")/../../../.."
s(){ tr -d '\r' < "$1" | grep -vE '^(begin|commit|rollback);$'; }
T="do \$\$ declare t timestamptz := clock_timestamp(); begin for i in 1..20 loop delete from mm_queue_log where left_at < now() - interval '180 days'; end loop; raise notice 'limpieza: % ms', round((extract(epoch from clock_timestamp() - t) * 50)::numeric, 3); end \$\$;"
{ cat <<SQL
begin;
set local lock_timeout = '5s';
set local statement_timeout = '40s';
-- Del tamaño de producción (unas 16.000 filas), con 40 vencidas.
create temp table molde as select * from mm_queue_log order by id desc limit 1;
insert into mm_queue_log overriding system value
  select (jsonb_populate_record(m, jsonb_build_object('id', (select max(id) from mm_queue_log) + i, 'left_at', f, 'joined_at', f - interval '1 minute'))).*
    from molde m, generate_series(1, 16000) i, lateral (select now() - make_interval(days => case when i <= 40 then 200 else i % 170 end) f) x;
analyze mm_queue_log;
create temp table vivas as select id from mm_queue_log where left_at >= now() - interval '180 days';
savepoint antes;
$T
rollback to antes;
SQL
s supabase/replanteo/208_indice_limpieza_de_la_cola.sql
cat <<SQL
explain (costs off) delete from mm_queue_log where left_at < now() - interval '180 days';
select 'vencidas antes de limpiar', count(*) from mm_queue_log where left_at < now() - interval '180 days';
delete from mm_queue_log where left_at < now() - interval '180 days';
do \$\$ begin
  if exists (select id from vivas except select id from mm_queue_log) or exists (select id from mm_queue_log except select id from vivas) then raise exception 'la limpieza no borra lo mismo'; end if;
end \$\$;
$T
SQL
s docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/208_indice_limpieza_de_la_cola.sql
echo "select 'índice después de la inversa', count(*) from pg_indexes where indexname = 'mm_queue_log_left_at';"; echo 'rollback;'; } |
  docker exec -i supabase_db_v34frag-api psql -U postgres -d postgres -X -q -At -v ON_ERROR_STOP=1 2>&1 | grep -v '^$'
