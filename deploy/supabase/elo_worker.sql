-- El rol de la tarea del recálculo del ELO (cmleague-elo.timer), del replanteo 187
-- (docs/bitacora/2026-12-13-recalculo-elo-en-segundo-plano). Como mm_listener: entra directo a Postgres, sin pasar por
-- PostgREST (que corta a los 8 s), y solo puede tomar y correr los pedidos de recálculo.
-- Uso (la contraseña no queda en el historial de la consola):
--   psql -v pass="$ELO_WORKER_PASSWORD" -f deploy/supabase/elo_worker.sql
-- Se puede correr de nuevo: si el rol existe, solo cambia la contraseña y vuelve a dar los permisos.
select format('create role elo_worker login noinherit password %L', :'pass')
 where not exists (select 1 from pg_roles where rolname = 'elo_worker') \gexec
select format('alter role elo_worker password %L', :'pass') \gexec

-- El recálculo tarda unos 40 s con 1300 mixes: 10 minutos de margen. El bloqueo de player_elo espera a lo sumo 2 min.
alter role elo_worker set statement_timeout = '10min';
alter role elo_worker set lock_timeout = '2min';
alter role elo_worker set idle_in_transaction_session_timeout = '1min';
alter role elo_worker set search_path = public;

revoke all on schema public from elo_worker;
grant usage on schema public to elo_worker;
-- Solo estas dos (si el 187 ya está aplicado; si no, el 187 se las da al aplicarse).
select 'grant execute on function public.elo_recompute_take() to elo_worker'
 where to_regprocedure('public.elo_recompute_take()') is not null \gexec
select 'grant execute on function public.elo_recompute_run(bigint) to elo_worker'
 where to_regprocedure('public.elo_recompute_run(bigint)') is not null \gexec
