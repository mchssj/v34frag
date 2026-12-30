#!/usr/bin/env bash
# Guarda lo que da la base, aplica el 202, compara, corre la inversa y comprueba que todo queda igual. Base local; termina en rollback.
set -euo pipefail
cd "$(dirname "$0")/../../../.."
D=docs/bitacora/2026-12-29-lentitud-al-terminar/pruebas
s(){ tr -d '\r' < "$1" | grep -vE '^(begin|commit|rollback);$'; }
Q="select 'huella', md5(string_agg(md5(regexp_replace(pg_get_functiondef(p.oid), '\s+', '', 'g')) || coalesce(p.proacl::text, ''), ',' order by p.proname, p.oid)), md5(pg_get_viewdef('player_clutches_by_game'::regclass)), (select md5(string_agg(polname || pg_get_expr(polqual, polrelid), ',' order by polname)) from pg_policy where polrelid = 'matches'::regclass), (select count(*) from pg_indexes where tablename = 'mm_queue_log') from pg_proc p where pronamespace = 'public'::regnamespace and proname like 'mm\_%' and prokind = 'f';"
{ echo 'begin;'; echo "$Q"; s $D/preparar_202.sql; s supabase/replanteo/202_lentitud_al_terminar.sql; s $D/prueba_202.sql
  s docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/202_lentitud_al_terminar.sql; echo "$Q"; echo 'rollback;'; } |
  docker exec -i supabase_db_v34frag-api psql -U postgres -d postgres -X -q -At -v ON_ERROR_STOP=1 2>&1 | grep -v '^$'
