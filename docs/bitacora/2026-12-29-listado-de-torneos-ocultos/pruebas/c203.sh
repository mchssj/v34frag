#!/usr/bin/env bash
# Aplica el 203, corre las pruebas y la inversa. Base local; termina en rollback.
set -euo pipefail
cd "$(dirname "$0")/../../../.."
s(){ tr -d '\r' < "$1" | grep -vE '^(begin|commit|rollback);$'; }
Q="select 'opciones', reloptions, md5(pg_get_viewdef(oid)), relacl from pg_class where oid = 'event_list'::regclass;"
{ echo 'begin;'; echo "$Q"; s supabase/replanteo/203_listado_de_torneos_ocultos.sql; echo "$Q"; s docs/bitacora/2026-12-29-listado-de-torneos-ocultos/pruebas/prueba_203.sql
  s docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/203_listado_de_torneos_ocultos.sql; echo "$Q"; echo 'rollback;'; } |
  docker exec -i supabase_db_v34frag-api psql -U postgres -d postgres -X -q -At -v ON_ERROR_STOP=1 2>&1 | grep -v '^$'
