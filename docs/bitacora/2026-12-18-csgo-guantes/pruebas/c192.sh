#!/usr/bin/env bash
# Corre prueba_192.sql en la copia local sin dejar nada (todo en una transacción con rollback).
#   bash c192.sh          con el 192 y el catálogo ya aplicados
#   bash c192.sh ciclo    aplica el 192 y el catálogo, prueba, aplica la inversa y comprueba que todo volvió a como estaba
set -euo pipefail
cd "$(dirname "$0")"; R=../../../../csgo_port
sin() { tr -d '\r' < "$1" | grep -vE '^(begin|commit);$'; }
sql() { docker exec -i supabase_db_v34frag-api psql -U postgres -d postgres -X -q -v ON_ERROR_STOP=1 2>&1 | grep -E 'OK |MAL|ERROR|error' ; }
P=$(tr -d '\r' < prueba_192.sql)
if [ "${1:-}" != ciclo ]; then sql <<< "$P"; exit; fi
FOTO="select md5(string_agg(d, '' order by d)) from (
  select pg_get_functiondef(p.oid) d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and p.proname not in ('csstv_auth', 'loadout_user')
  union all select conrelid::regclass || conname || pg_get_constraintdef(oid) from pg_constraint where conrelid in ('public.shop_items'::regclass, 'public.game_loadouts'::regclass)
  union all select id from public.shop_items) x"
{
  echo "begin;"
  # Con el 192 ya aplicado, primero se deshace (dentro de la transacción) para empezar de cero.
  if [ "$(docker exec supabase_db_v34frag-api psql -U postgres -d postgres -Atc "select to_regclass('public.replanteo192_respaldo') is not null")" = t ]; then
    sin $R/supabase/reversas/192_guantes.sql; echo "drop table guantes_comprados_192, guantes_puestos_192;"
  fi
  echo "create temp table foto as $FOTO;"
  sin $R/supabase/192_guantes.sql; sin $R/skins/catalogo_guantes.sql
  grep -vE '^begin;$' <<< "${P%%--INVERSA--*}"
  sin $R/supabase/reversas/192_guantes.sql
  echo "select pg_temp.ok('inversa: funciones, reglas y artículos como antes', (select md5 from foto) = ($FOTO));"
  echo "select pg_temp.ok('inversa: los 2 pares comprados quedan copiados y sus puntos vuelven', (select count(*) from guantes_comprados_192 where user_id = '00000000-0000-0000-0000-0000000ddd0a') = 2
        and (select balance from points_totals('00000000-0000-0000-0000-0000000ddd0a')) = 20000 - 3600 - 2900);"
  echo "rollback;"
} | sql
