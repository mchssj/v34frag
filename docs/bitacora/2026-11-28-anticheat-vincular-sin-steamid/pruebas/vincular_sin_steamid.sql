-- Prueba del replanteo 161 (con rollback). En la copia local: aplicar antes la 161 dentro de la transacción para ver el
-- resultado nuevo; sin ella, sale el error de antes. psql -U postgres < vincular_sin_steamid.sql
begin;
do $$ declare u uuid; m uuid; begin
  select au.id into u from auth.users au
   where not exists (select 1 from players p where p.user_id = au.id and p.steam_id is not null) limit 1;
  perform set_config('t.u', u::text, true);
  insert into ac_machines default values returning id into m;
  perform set_config('t.m', m::text, true);
end $$;
insert into ac_machine_bans (machine_id, reason) values (current_setting('t.m')::uuid, 'prueba');
insert into ac_link_requests (device_code_hash, user_code, device_name, expires_at)
  values (ac_hash('d1'), 'PRUEBA22', 'PC limpia', now() + interval '10 minutes');
insert into ac_link_requests (device_code_hash, user_code, device_name, expires_at, machine_id)
  values (ac_hash('d2'), 'PRUEBA33', 'PC baneada', now() + interval '10 minutes', current_setting('t.m')::uuid);
select set_config('request.jwt.claims', json_build_object('sub', current_setting('t.u'), 'role', 'authenticated')::text, true);
set local role authenticated;
-- Esperado con la 161: limpia {"device_name": "PC limpia"} y baneada {"blocked": true}.
do $$ begin raise notice 'limpia: %', ac_link_approve('PRUEBA22')::text; exception when others then raise notice 'limpia: ERROR %', sqlerrm; end $$;
do $$ begin raise notice 'baneada: %', ac_link_approve('PRUEBA33')::text; exception when others then raise notice 'baneada: ERROR %', sqlerrm; end $$;
rollback;
