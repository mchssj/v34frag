#!/usr/bin/env bash
# Aplica el 197, corre las pruebas y la inversa, y comprueba que todo queda igual. Base local; termina en rollback.
set -euo pipefail
cd "$(dirname "$0")/../../../.."
s(){ tr -d '\r' < "$1" | grep -vE '^(begin|commit|rollback);$'; }
Q="select 'huella', md5(string_agg(md5(replace(pg_get_functiondef(p.oid), E'\r', '')) || coalesce(p.proacl::text, ''), ',' order by p.proname, p.oid)), count(*) from pg_proc p where pronamespace = 'public'::regnamespace and (proname like 'ac\_%' or proname like 'mm\_%') and prokind = 'f';"
{ echo 'begin;'; echo "$Q"; s csgo_port/supabase/197_anticheat_version_por_juego.sql; echo 'savepoint p;'; s docs/bitacora/2026-12-19-anticheat-version-por-juego/pruebas/prueba_197.sql; echo 'rollback to p;'; s csgo_port/supabase/reversas/197_anticheat_version_por_juego.sql; echo "$Q"; echo 'rollback;'; } |
  docker exec -i supabase_db_v34frag-api psql -U postgres -d postgres -X -q -At -v ON_ERROR_STOP=1 2>&1 | grep -v '^$'
