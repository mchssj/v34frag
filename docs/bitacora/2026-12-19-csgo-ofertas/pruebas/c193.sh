#!/usr/bin/env bash
# Prueba el 193 en la copia local sin dejar nada: en una transacción lo aplica (si no está), corre prueba_193.sql, aplica la
# inversa y comprueba que todo volvió a como estaba. Con el 193 ya aplicado, corre solo la prueba.
set -euo pipefail
cd "$(dirname "$0")"; R=../../../../csgo_port/supabase; DB=supabase_db_v34frag-api
sin() { tr -d '\r' < "$1" | grep -vE '^(begin|commit|rollback);$'; }
sql() { docker exec -i $DB psql -U postgres -d postgres -X -q -v ON_ERROR_STOP=1 2>&1 | grep -E 'OK |MAL|ERROR|error'; }
FOTO="select md5(string_agg(d, '' order by d)) from (
  select pg_get_functiondef(p.oid) || coalesce(p.proacl::text, '') d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
  union all select pg_get_viewdef('public.shop_catalog'::regclass, true) || (select relacl::text from pg_class where oid = 'public.shop_catalog'::regclass)
  union all select relname from pg_class where relnamespace = 'public'::regnamespace) x"
if [ "$(docker exec $DB psql -U postgres -d postgres -Atc "select to_regclass('public.replanteo193_respaldo') is not null")" = t ]; then
  tr -d '\r' < prueba_193.sql | sql; exit
fi
{
  echo "begin; create temp table foto as $FOTO;"
  sin $R/193_ofertas.sql; sin $R/194_ofertas_sin_precio.sql; echo "savepoint p;"; sin prueba_193.sql; echo "rollback to p;"
  sin $R/reversas/193_ofertas.sql
  echo "do \$\$ begin raise notice '%  inversa: vista, funciones, permisos y tablas como antes', case when (select md5 from foto) = ($FOTO) then 'OK ' else 'MAL' end; end \$\$;"
  echo "rollback;"
} | sql
