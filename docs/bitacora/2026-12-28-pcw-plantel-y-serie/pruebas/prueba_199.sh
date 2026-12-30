#!/bin/bash
# Corre prueba_199.sql y la inversa sobre la copia local, dentro de una transacción que termina en rollback.
cd "$(dirname "$0")/../../../.."
R=docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/199_pcw_plantel_entero.sql
sin_tx() { sed '/^begin;/d;/^commit;/d' "$1"; }
{ echo 'begin;'
  sed '/^\\ir/,$d' docs/bitacora/2026-12-28-pcw-plantel-y-serie/pruebas/prueba_199.sql
  sin_tx supabase/replanteo/199_pcw_plantel_entero.sql
  sed '1,/^\\ir/d' docs/bitacora/2026-12-28-pcw-plantel-y-serie/pruebas/prueba_199.sql
  sin_tx "$R"
  echo "select 'con la inversa' as que, (select count(*) from match_roster(m, s1)) as hay, 6 as esperado from caso;"
  echo 'rollback;'
} | docker exec -i supabase_db_v34frag-api psql -U postgres -v ON_ERROR_STOP=1 -At
