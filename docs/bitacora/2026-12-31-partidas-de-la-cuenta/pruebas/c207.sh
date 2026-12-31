#!/usr/bin/env bash
# Guarda lo que da la base, aplica la 207, compara, corre la inversa y comprueba que todo queda igual. Base local; termina en rollback.
set -euo pipefail
cd "$(dirname "$0")/../../../.."
s(){ tr -d '\r' < "$1" | grep -vE '^(begin|commit|rollback);$'; }
H="select 'huella', md5(regexp_replace(pg_get_functiondef(oid), '\s+', '', 'g') || coalesce(proacl::text, '')) from pg_proc where oid = 'public.ac_user_matches(uuid)'::regprocedure;"
T="do \$\$ declare u uuid; t timestamptz := clock_timestamp(); begin for u in select id from cuentas order by id limit 200 loop perform ac_user_matches(u); end loop; raise notice 'ms por llamada: %', round((extract(epoch from clock_timestamp() - t) * 1000 / (select least(200, count(*)) from cuentas))::numeric, 2); end \$\$;"
{ cat <<SQL
begin;
create temp table cuentas as select id from auth.users;
create temp table antes as select id, ac_user_matches(id) n from cuentas;
create temp table antes_eval as select id, ac_required_eval(id, 'risk', 10, false, 30) r from cuentas order by id limit 300;
create temp table acl as select proacl::text a, prosecdef d, provolatile v from pg_proc where oid = 'public.ac_user_matches(uuid)'::regprocedure;
$H
$T
SQL
s supabase/replanteo/207_partidas_de_la_cuenta.sql
cat <<SQL
$T
do \$\$ declare distintas int; begin
  select count(*) into distintas from antes where antes.n is distinct from ac_user_matches(id);
  if distintas > 0 then raise exception '% cuentas con otro número', distintas; end if;
  -- El número tiene que salir de alguna parte: que no sean todas 0, y con cuentas con y sin ficha.
  if (select count(*) from antes where antes.n > 0) < 10 then raise exception 'muy pocas cuentas con partidas'; end if;
  if ac_user_matches(gen_random_uuid()) <> 0 or ac_user_matches(null) <> 0 then raise exception 'sin ficha tiene que dar 0'; end if;
  if exists (select 1 from antes_eval where r is distinct from ac_required_eval(id, 'risk', 10, false, 30)) then raise exception 'cambia a quién se le exige el anticheat'; end if;
  if not exists (select 1 from acl, pg_proc p where p.oid = 'public.ac_user_matches(uuid)'::regprocedure and a is not distinct from p.proacl::text and d = p.prosecdef and v = p.provolatile) then raise exception 'cambiaron los permisos'; end if;
end \$\$;
select 'cuentas iguales', count(*), 'con partidas', count(*) filter (where n > 0), 'sin ficha', count(*) filter (where not exists (select 1 from players p where p.user_id = antes.id)) from antes;
SQL
s docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/207_partidas_de_la_cuenta.sql
echo "$H"; echo 'rollback;'; } |
  docker exec -i supabase_db_v34frag-api psql -U postgres -d postgres -X -q -At -v ON_ERROR_STOP=1 2>&1 | grep -v '^$'
