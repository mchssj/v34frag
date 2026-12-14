-- Inversa del replanteo 189 (juegos habilitables). Todos los juegos vuelven a estar habilitados (la columna desaparece)
-- y las funciones quedan como en el 188. Los avisos ya enviados se conservan en las notificaciones de cada cuenta.

begin;

do $$ begin
  if to_regclass('public.replanteo189_respaldo') is null then raise exception 'inversa 189: no está aplicada'; end if;
end $$;

create or replace function pg_temp.poner_acl(obj text, acl aclitem[], v_owner oid) returns void language plpgsql as $$
declare r record;
begin
  execute format('revoke all on function %s from public, anon, authenticated, service_role', obj);
  if acl is null then execute format('grant execute on function %s to public', obj); return; end if;
  for r in select a.privilege_type, a.grantee from aclexplode(acl) a where a.grantee <> v_owner loop
    execute format('grant %s on function %s to %s', r.privilege_type, obj,
                   case when r.grantee = 0 then 'public' else quote_ident(r.grantee::regrole::text) end);
  end loop;
end $$;

do $$
declare r record;
begin
  for r in select * from public.replanteo189_respaldo order by orden loop
    execute r.def;
    perform pg_temp.poner_acl(r.firma, r.acl, (select proowner from pg_proc where oid = r.firma::regprocedure));
    if r.comentario is not null then execute format('comment on function %s is %L', r.firma, r.comentario); end if;
  end loop;
end $$;

drop function public.admin_set_game_enabled(text, boolean);
drop function public.game_enabled(text);
drop table public.game_status_notices;
alter table public.games drop constraint games_v34_siempre,
  drop column enabled_changed_by, drop column enabled_changed_at, drop column enabled;
drop table public.replanteo189_respaldo;

notify pgrst, 'reload schema';
commit;
