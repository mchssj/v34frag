-- Quién lee y quién escribe por las dos vistas. Va dentro de una transacción con rollback, solo en la base local.
create function pg_temp.x(rol text, sub uuid, q text) returns text language plpgsql as $$ declare n int; begin
 perform set_config('request.jwt.claims', case when sub is null then '' else json_build_object('sub',sub,'role','authenticated')::text end, true);
 execute 'set local role '||rol; begin execute q; get diagnostics n=row_count; reset role; return n||' filas'; exception when others then reset role; return sqlstate||' '||sqlerrm; end; end $$;
create temp table r as select * from (values ('sin sesión','anon',null::uuid),('jugador','authenticated',(select id from profiles where role='user' limit 1)),('admin','authenticated',(select id from profiles where role='admin' limit 1)),('servicio','service_role',null)) v(q,rol,sub);
select q, 'leer '||pg_temp.x(rol,sub,'select * from game_servers_public'), 'cambiar '||pg_temp.x(rol,sub,'update game_servers_public set region=''PRUEBA'''), 'crear '||pg_temp.x(rol,sub,'insert into game_servers_public(name) values (''PRUEBA'')'), 'borrar '||pg_temp.x(rol,sub,'delete from game_servers_public where false'), 'pc demos: leer '||pg_temp.x(rol,sub,'select * from admin_demo_worker_list'), 'cambiar '||pg_temp.x(rol,sub,'update admin_demo_worker_list set name=name') from r;
drop table r; drop function pg_temp.x(text,uuid,text);
