-- Antes del 202: torneos en los tres estados que no todos ven, y lo que da la base hoy.
create temp table ev as select e.id, row_number() over (order by e.id) n from events e where exists (select 1 from matches m where m.event_id = e.id) limit 3;
create temp table gente as
  select 'moderador' quien, (select id from profiles where role = 'moderator' order by id limit 1) id
  union all select 'admin', (select id from profiles where role = 'admin' order by id limit 1)
  union all select 'soporte', (select id from profiles where role = 'support' order by id limit 1)
  union all select 'organizador dueño', (select id from profiles where role = 'organizer' order by id limit 1)
  union all select 'otro organizador', (select id from profiles where role = 'organizer' order by id desc limit 1)
  union all select 'jugador', (select id from profiles where role = 'user' order by id limit 1)
  union all select 'sin sesión', null;
alter table events disable trigger user; -- events_guard no deja cambiar el estado a mano; se deshace con el rollback
-- 1: en pruebas. 2: sin aprobar, del organizador. 3: sin aprobar, de otro.
update events e set testing = (ev.n = 1), approval = case when ev.n = 1 then 'approved' else 'pending' end,
    organizer_id = case when ev.n = 2 then (select id from gente where quien = 'organizador dueño') else (select id from gente where quien = 'admin') end
  from ev where ev.id = e.id;
grant select on gente to anon, authenticated;
create function pg_temp.ver(t text) returns void language plpgsql as $$
declare g record; r uuid[];
begin
  execute format('create temp table %I (quien text, ids uuid[])', t);
  for g in select * from gente loop
    perform set_config('request.jwt.claims', case when g.id is null then '' else jsonb_build_object('sub', g.id, 'role', 'authenticated')::text end, true);
    execute format('set local role %I', case when g.id is null then 'anon' else 'authenticated' end);
    select array_agg(id order by id) into r from matches;
    reset role;
    execute format('insert into %I values ($1, $2)', t) using g.quien, r;
  end loop;
  perform set_config('request.jwt.claims', '', true);
end $$;
select pg_temp.ver('v0');
create temp table c0 as select * from player_clutches_by_game;
create temp table e0 as select id, mm_player_elo(id) e from players;
-- Las 10 tarjetas de las últimas 15 salas, vistas por dos de sus jugadores, y tarjetas sueltas en los dos juegos (perfil).
create temp table t0 as
  with l as (select id from mm_lobbies where status = 'finished' order by ended_at desc limit 15),
  q as (select lp.lobby_id, lp.user_id, row_number() over (partition by lp.lobby_id order by lp.user_id) n from mm_lobby_players lp join l on l.id = lp.lobby_id)
  select lp.player_id p, q.user_id u, lp, null::text g, mm_player_card(lp.player_id, q.user_id, lp) c from q join mm_lobby_players lp on lp.lobby_id = q.lobby_id where q.n <= 2
  union all select p.id, p.user_id, null::mm_lobby_players, x.g, mm_player_card(p.id, p.user_id, null, x.g) from (select * from players order by id limit 60) p, (values ('v34'), ('csgo')) x(g);
create temp view a1 as select proname::text n, proacl::text a, prosecdef d, provolatile v from pg_proc where pronamespace = 'public'::regnamespace and proname in ('mm_player_card', 'mm_meetings', 'mm_player_elo')
  union all select relname, relacl::text, 'security_invoker=true' = any(reloptions), 'v' from pg_class where oid = 'player_clutches_by_game'::regclass;
create temp table a0 as select * from a1;
