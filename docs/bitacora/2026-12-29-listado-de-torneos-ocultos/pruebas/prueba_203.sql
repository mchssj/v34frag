-- Pruebas del 203, con el 203 ya aplicado. Las llama c203.sh; todo termina en rollback.
alter table events disable trigger user; -- events_guard no deja cambiar el estado a mano; se deshace con el rollback
create temp table gente as
  select 'moderador' q, (select id from profiles where role = 'moderator' order by id limit 1) id
  union all select 'admin', (select id from profiles where role = 'admin' order by id limit 1)
  union all select 'soporte', (select id from profiles where role = 'support' order by id limit 1)
  union all select 'dueño', (select id from profiles where role = 'organizer' order by id limit 1)
  union all select 'otro organizador', (select id from profiles where role = 'organizer' order by id desc limit 1)
  union all select 'jugador', (select id from profiles where role = 'user' order by id limit 1)
  union all select 'sin sesión', null;
create temp table ev as select id, (array['en pruebas', 'pendiente', 'rechazado', 'aprobado'])[row_number() over (order by id)] que from (select id from events where not testing and approval = 'approved' order by id limit 4) x;
update events e set organizer_id = (select id from gente where q = 'dueño'), testing = ev.que = 'en pruebas',
    approval = case ev.que when 'pendiente' then 'pending' when 'rechazado' then 'rejected' else 'approved' end from ev where ev.id = e.id;
create temp table vio (q text, que text, publicos bigint, igual boolean);
grant select on gente, ev to anon, authenticated; grant insert on vio to anon, authenticated;
create temp table ref as select md5(string_agg(x::text, '|' order by x.id)) h from event_list x where not testing and approval = 'approved';
grant select on ref to anon, authenticated;
do $$ declare g record; begin
  for g in select * from gente loop
    perform set_config('request.jwt.claims', case when g.id is null then '' else jsonb_build_object('sub', g.id, 'role', 'authenticated')::text end, true);
    execute format('set local role %I', case when g.id is null then 'anon' else 'authenticated' end);
    insert into vio select g.q, (select string_agg(ev.que, ', ' order by ev.que) from event_list l join ev using (id)),
      (select count(*) from event_list where not testing and approval = 'approved'),
      (select md5(string_agg(x::text, '|' order by x.id)) = (select h from ref) from event_list x where not testing and approval = 'approved');
    reset role;
  end loop;
end $$;
select case when que = case when q in ('admin', 'moderador') then 'aprobado, en pruebas, pendiente, rechazado' when q = 'dueño' then 'aprobado, pendiente, rechazado' else 'aprobado' end
       then 'OK ' else 'MAL' end || '  ' || q || ' ve: ' || coalesce(que, 'nada') from vio order by q;
select case when bool_and(igual) then 'OK ' else 'MAL' end || '  los torneos públicos salen iguales para todos, con todos sus datos (' || max(publicos) || ')' from vio;
