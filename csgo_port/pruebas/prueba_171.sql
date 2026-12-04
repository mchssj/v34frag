-- Prueba del replanteo 171 en una copia local (después del 168 y el 171). No escribe en ninguna base real.
\set ON_ERROR_STOP 1
update ac_config set api_secret_hash = ac_hash('secreto'), agent_min_version = null where id = 1;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000aaaa', 'a@x.test');
insert into profiles (id, tag) values ('00000000-0000-0000-0000-00000000aaaa', 'A') on conflict (id) do nothing;
insert into players (id, nick, steam_id, user_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'jugadorA', '76561197960275730', '00000000-0000-0000-0000-00000000aaaa');
insert into game_servers (id, name, token_hash, game) values
  ('00000000-0000-0000-0000-0000000000c1', 'csgo prueba', encode(sha256('tokcsgo'::bytea), 'hex'), 'csgo'),
  ('00000000-0000-0000-0000-0000000000c2', 'v34 prueba', encode(sha256('tokv34'::bytea), 'hex'), 'v34'),
  ('00000000-0000-0000-0000-0000000000c3', 'csso prueba', encode(sha256('tokcsso'::bytea), 'hex'), 'csso');
insert into ac_server_policy (server_id, protected, enforce_mixes, enforce_always)
select id, true, true, true from game_servers where id::text like '00000000-0000-0000-0000-0000000000c%';
-- Un equipo vinculado, todavía sin clave (firma no obligatoria en los primeros 10 minutos).
insert into ac_devices (id, user_id, name, access_hash, access_expires_at, refresh_hash, agent_version)
values ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-00000000aaaa', 'PC', ac_hash('acc'), now() + interval '1 hour', ac_hash('ref'), '0.7.0');

create function pg_temp.bridge(tok text) returns text language sql as $$
  select (r->>'reason') || ' / ' || (r->>'action') from ac_bridge_player(tok, '76561197960275730', '1.2.3.4', true) r $$;
create function pg_temp.latido(g jsonb) returns void language sql as $$
  select ac_heartbeat('secreto', 'acc', '1.2.3.4', '0.7.0', g) $$;

\echo == Latido con CS:GO abierto: se guarda; el servidor de CS:GO deja jugar, el de v34 y el de CSSO no
select pg_temp.latido('{"clientmod":false,"hl2":false,"eac":false,"csgo":true,"csso":false,"ports":[27005]}');
select game_clientmod, game_csgo, game_csso, game_reported_at is not null as reportado from ac_devices where id = '00000000-0000-0000-0000-0000000000d1';
select 'csgo' as servidor, pg_temp.bridge('tokcsgo') union all select 'v34', pg_temp.bridge('tokv34') union all select 'csso', pg_temp.bridge('tokcsso');

\echo == Latido con CSSO abierto
select pg_temp.latido('{"clientmod":false,"hl2":false,"eac":false,"csgo":false,"csso":true}');
select 'csgo' as servidor, pg_temp.bridge('tokcsgo') union all select 'v34', pg_temp.bridge('tokv34') union all select 'csso', pg_temp.bridge('tokcsso');

\echo == ClientMod abierto y un hl2.exe: v34 expulsa por hl2; CS:GO y CSSO, por no ver su juego (no por hl2)
select pg_temp.latido('{"clientmod":true,"hl2":true,"eac":false}');
select 'csgo' as servidor, pg_temp.bridge('tokcsgo') union all select 'v34', pg_temp.bridge('tokv34') union all select 'csso', pg_temp.bridge('tokcsso');

\echo == CS:GO abierto con hl2.exe y el EAC de ClientMod prendidos: en CS:GO no cuentan
select pg_temp.latido('{"clientmod":false,"hl2":true,"eac":true,"eac_why":"service","csgo":true}');
select 'csgo' as servidor, pg_temp.bridge('tokcsgo') union all select 'v34', pg_temp.bridge('tokv34');

\echo == Agente viejo (sin csgo ni csso): en CS:GO no ve el juego; en v34 sigue como antes
select pg_temp.latido('{"clientmod":true,"hl2":false,"eac":false}');
select game_csgo, game_csso from ac_devices where id = '00000000-0000-0000-0000-0000000000d1';
select 'csgo' as servidor, pg_temp.bridge('tokcsgo') union all select 'v34', pg_temp.bridge('tokv34');
