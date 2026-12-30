-- 204: nadie escribe en los servidores ni en las PC de demos por sus vistas (docs/bitacora/2026-12-30-vistas-sin-escritura-publica).
--   game_servers_public y admin_demo_worker_list corren con los permisos de su dueño, son simples (Postgres deja escribir por
--   ellas) y anon y authenticated tenían escritura: sin sesión se podían cambiar los servidores. Solo se leen.
--   Inversa en docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/204_vistas_sin_escritura_publica.sql

begin;
set local lock_timeout = '5s';

revoke insert, update, delete, truncate, references, trigger
  on public.game_servers_public, public.admin_demo_worker_list from public, anon, authenticated;

-- Si queda alguna vista con el mismo problema, o si alguien dejó de poder leer, no se aplica nada.
do $$
declare v text;
begin
  select string_agg(c.relname, ', ') into v from pg_class c
   where c.relkind = 'v' and c.relnamespace = 'public'::regnamespace
     and not coalesce('security_invoker=true' = any(c.reloptions), false) and pg_relation_is_updatable(c.oid, true) <> 0
     and (has_table_privilege('anon', c.oid, 'insert,update,delete') or has_any_column_privilege('anon', c.oid, 'insert,update')
       or has_table_privilege('authenticated', c.oid, 'insert,update,delete') or has_any_column_privilege('authenticated', c.oid, 'insert,update'));
  if v is not null then raise exception 'replanteo 204: todavía se puede escribir por %', v; end if;
  if not (has_table_privilege('anon', 'public.game_servers_public', 'select') and has_table_privilege('authenticated', 'public.game_servers_public', 'select')
      and has_table_privilege('authenticated', 'public.admin_demo_worker_list', 'select')) then
    raise exception 'replanteo 204: se perdió la lectura';
  end if;
end $$;

commit;
