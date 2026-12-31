-- El rol del agente de rendimiento (docs/bitacora/2026-12-30-agente-rendimiento): solo ve estadísticas de la base, sin
-- permisos sobre las tablas. Lo usa deploy/vps/medir.sh.
-- Sin contraseña a propósito: pg_hba.conf confía en 127.0.0.1 dentro del contenedor y pide contraseña desde cualquier
-- otro lado, así que solo entra quien ya puede hacer `docker exec` en el VPS.
-- Se puede correr de nuevo. Para borrarlo:
--   revoke usage on schema extensions from rendimiento; drop role rendimiento;
select 'create role rendimiento login'
 where not exists (select 1 from pg_roles where rolname = 'rendimiento') \gexec

alter role rendimiento connection limit 2 password null;
alter role rendimiento set default_transaction_read_only = on;
alter role rendimiento set statement_timeout = '10s';
alter role rendimiento set search_path = pg_catalog, extensions;

-- Y no pg_read_all_stats, que es menos: `postgres` no la puede dar sin el superusuario. Suma ver la configuración.
grant pg_monitor to rendimiento;
grant usage on schema extensions to rendimiento;
