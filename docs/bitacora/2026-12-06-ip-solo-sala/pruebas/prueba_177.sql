-- Prueba del replanteo 177 sobre la base local, después de aplicarlo. Todo se deshace al final.
begin;
create temp table t(caso text, ok boolean);
grant all on t to anon, authenticated, service_role;

-- Sin sesión: ni la dirección ni el SourceTV.
set local role anon; set local request.jwt.claims = '{"role":"anon"}';
insert into t select 'anon: game_servers_public sin dirección', count(connect_address) = 0 and count(tv_port) = 0 and count(*) > 0 from game_servers_public;
insert into t select 'anon: mix_list sin SourceTV', count(tv_host) = 0 from mix_list;
insert into t select 'anon: no ve el SourceTV', not can_watch_tv();
reset role;

-- La API (service_role) ve la dirección.
set local role service_role; set local request.jwt.claims = '{"role":"service_role"}';
insert into t select 'service_role: ve la dirección', count(connect_address) > 0 from game_servers_public;
reset role;

-- Un moderador ve la dirección y el SourceTV.
select set_config('request.jwt.claims', json_build_object('role', 'authenticated', 'sub', (select id from profiles where role = 'moderator' limit 1))::text, true);
set local role authenticated;
insert into t select 'moderador: ve la dirección', count(connect_address) > 0 from game_servers_public;
insert into t select 'moderador: ve el SourceTV', can_watch_tv();
reset role;

-- Un jugador común: no ve la dirección; sí la de un mix que jugó, no la de uno que no.
select set_config('request.jwt.claims', json_build_object('role', 'authenticated', 'sub',
  (select p.user_id from match_player_stats s join players p on p.id = s.player_id join profiles r on r.id = p.user_id
    where r.role = 'user' limit 1))::text, true);
set local role authenticated;
insert into t select 'jugador: game_servers_public sin dirección', count(connect_address) = 0 from game_servers_public;
insert into t select 'jugador: no ve el SourceTV', not can_watch_tv();
insert into t select 'jugador: ve el servidor de su mix', can_see_match_server(
  (select s.match_id from match_player_stats s join players p on p.id = s.player_id where p.user_id = auth.uid() limit 1));
insert into t select 'jugador: no ve el de un mix ajeno', not can_see_match_server(
  (select m.id from matches m where m.kind = 'mix' and not exists (
     select 1 from match_player_stats s join players p on p.id = s.player_id where s.match_id = m.id and p.user_id = auth.uid()) limit 1));
reset role;

-- server_ip vacío y el trigger lo mantiene así.
insert into t select 'server_ip vacío', count(*) = 0 from matches where server_ip is not null;
update matches set server_ip = '1.2.3.4:27015' where id = (select id from matches limit 1);
insert into t select 'trigger deja server_ip en null', count(*) = 0 from matches where server_ip is not null;

select caso, case when ok then 'OK' else 'FALLA' end from t;
rollback;
