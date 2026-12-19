-- Pruebas del 197, con el 197 ya aplicado. Todo en una transacción con rollback.
begin;
create function pg_temp.ok(t text, c boolean) returns void language plpgsql as $$
begin raise notice '%  %', case when c then 'OK ' else 'MAL' end, t; end $$;
create function pg_temp.razon(u uuid, g text) returns text language sql as $$ select coalesce(mm_block_reason(u, g), '') $$;
do $$
declare
  u1 uuid; u2 uuid; p1 uuid; dev uuid; s34 uuid; sgo uuid; j jsonb; e text; tok text; n int; v text; pt uuid;
  st34 text; stgo text := '76561199900000001';
begin
  update mm_config set require_anticheat = true, open = true, min_mixes = 0, min_account_days = 0, max_party_size = 5;
  update ac_config set agent_min_version = '0.7.1', agent_min_by_game = '{"csgo": "0.7.3"}', agent_hashes = '{}', open_until = null,
    agent_latest = '{"version": "0.7.3", "url": "https://descargas.cmleague.lat/x.exe", "sha256": "aa"}', api_secret_hash = ac_hash('prueba');
  select pl.user_id, pl.id into u1, p1 from players pl join auth.users a on a.id = pl.user_id
   where a.email_confirmed_at is not null and mm_active_lobby(pl.user_id) is null and pl.steam_id ~ '^7656' and pg_temp.razon(pl.user_id, 'v34') !~ 'sanción|baneo|excluido'
     and not exists (select 1 from mm_queue q where q.user_id = pl.user_id) and not exists (select 1 from mm_party_members m where m.user_id = pl.user_id) order by pl.id limit 1;
  select pl.user_id into u2 from players pl join auth.users a on a.id = pl.user_id
   where pl.user_id <> u1 and a.email_confirmed_at is not null and mm_active_lobby(pl.user_id) is null and pg_temp.razon(pl.user_id, 'v34') !~ 'sanción|baneo|excluido'
     and not exists (select 1 from mm_queue q where q.user_id = pl.user_id) and not exists (select 1 from mm_party_members m where m.user_id = pl.user_id) order by pl.id desc limit 1;
  delete from ac_devices where user_id in (u1, u2);
  delete from player_steam_accounts where player_id in (p1, (select id from players where user_id = u2));
  insert into player_steam_accounts (player_id, steam_id, source) select id, (76561199900000000 + row_number() over (order by id = p1 desc))::text, 'openid' from players where user_id in (u1, u2);
  insert into ac_devices (user_id, name, agent_version, access_hash, access_expires_at, refresh_hash, last_seen_at, last_ip, game_clientmod, game_csgo, game_reported_at)
    select x.u, 'PC', x.v, ac_hash('acc' || x.v), now() + interval '1 hour', ac_hash('ref' || x.v), now(), '10.0.0.1', true, true, now()
      from (values (u1, '0.7.1'), (u2, '0.7.3')) x(u, v);
  select id into dev from ac_devices where user_id = u1;

  -- La cola
  perform pg_temp.ok('0.7.1 busca en v34: entra', pg_temp.razon(u1, 'v34') !~ 'nticheat');
  perform pg_temp.ok('0.7.1 busca en CS:GO: le pide actualizar', pg_temp.razon(u1, 'csgo') = 'Actualiza CMLeague Anticheat para jugar CS:GO: hace falta la versión 0.7.3');
  perform pg_temp.ok('0.7.3 busca en los dos: entra', pg_temp.razon(u2, 'v34') || pg_temp.razon(u2, 'csgo') !~ 'nticheat');
  update ac_devices set agent_version = '0.7.0' where id = dev;
  perform pg_temp.ok('0.7.0 busca en v34: le pide actualizar', pg_temp.razon(u1, 'v34') ~ 'CS:S v34: hace falta la versión 0.7.1');
  update ac_devices set agent_version = '0.7.10' where id = dev;
  perform pg_temp.ok('0.7.10 es más nueva que 0.7.3', pg_temp.razon(u1, 'csgo') !~ 'Actualiza');
  update ac_devices set agent_version = '0.7.1' where id = dev;

  -- mm_my_live
  perform set_config('request.jwt.claims', jsonb_build_object('sub', u1, 'role', 'authenticated')::text, true);
  j := mm_my_live(false, 'csgo');
  perform pg_temp.ok('Jugar: desactualizado solo en CS:GO', j #> '{anticheat,outdated}' = '{"csgo": "0.7.3"}' and j #>> '{anticheat,status}' = 'ok');
  perform pg_temp.ok('Jugar: bloqueado solo en CS:GO', j #>> '{by_game,csgo,block_reason}' ~ '^Actualiza' and coalesce(j #>> '{by_game,v34,block_reason}', '') !~ 'nticheat');

  -- El grupo: lo busca u2 (0.7.3), con u1 (0.7.1) adentro
  insert into mm_parties (leader_id) values (u2) returning id into pt;
  insert into mm_party_members (party_id, user_id) values (pt, u2), (pt, u1);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', u2, 'role', 'authenticated')::text, true);
  update game_modes set active = true where game = 'csgo'; update mm_mode_settings set enabled = true where mode = 'csgo_5v5'; update games set enabled = true where code = 'csgo';
  update game_servers set mm_enabled = true, active = true where game = 'csgo';
  begin perform mm_join('csgo_5v5', null); e := 'entró'; exception when others then e := sqlerrm; end;
  perform pg_temp.ok('grupo con uno en 0.7.1: no busca y dice quién', e = (select nick from players where user_id = u1) || ': Actualiza CMLeague Anticheat para jugar CS:GO: hace falta la versión 0.7.3');
  if e !~ 'Actualiza' then raise notice '     %', e; end if;
  delete from mm_party_members where party_id = pt; delete from mm_parties where id = pt;

  -- Quien no lo necesita
  update ac_devices set last_seen_at = now() - interval '10 minutes' where id = dev;
  perform pg_temp.ok('cerrado y viejo: no pide actualizar', ac_outdated(u1, 'csgo') is null);
  update ac_devices set last_seen_at = now() where id = dev;

  -- El servidor
  select id into sgo from game_servers where game = 'csgo' limit 1;
  select id into s34 from game_servers where game = 'v34' and mm_enabled and active limit 1;
  select steam_id into st34 from players where id = p1;
  execute $f$create or replace function public.csstv_auth(p_token text) returns uuid language sql stable security definer set search_path to 'public' as 'select p_token::uuid'$f$;
  j := ac_bridge_player(s34::text, st34, '10.0.0.1', true, null, null);
  perform pg_temp.ok('servidor v34 con 0.7.1: deja jugar', j->>'reason' = 'ok' and j->>'action' = 'allow');
  if j->>'reason' <> 'ok' then raise notice '     %', j; end if;
  j := ac_bridge_player(sgo::text, stgo, '10.0.0.1', true, null, null);
  perform pg_temp.ok('servidor CS:GO con 0.7.1: AC-4', j->>'reason' = 'agent_outdated' and j->>'action' = 'kick');
  if j->>'reason' <> 'agent_outdated' then raise notice '     %', j; end if;
  update ac_devices set agent_version = '0.7.3' where id = dev;
  j := ac_bridge_player(s34::text, st34, '10.0.0.1', true, null, null); v := j->>'reason';
  j := ac_bridge_player(sgo::text, stgo, '10.0.0.1', true, null, null);
  perform pg_temp.ok('con 0.7.3: deja jugar en los dos', v = 'ok' and j->>'reason' = 'ok');
  update ac_config set agent_min_by_game = '{}';
  update ac_devices set agent_version = '0.7.1' where id = dev;
  j := ac_bridge_player(sgo::text, stgo, '10.0.0.1', true, null, null);
  perform pg_temp.ok('sin mínima de CS:GO: usa la de v34', j->>'reason' = 'ok');

  -- El latido
  j := ac_heartbeat('prueba', 'acc0.7.1', '10.0.0.1', '0.7.1', '{"clientmod": false, "csgo": true}', null, null, null);
  perform pg_temp.ok('publicada la 0.7.3: se la ofrece a la 0.7.1', j->>'update_version' = '0.7.3' and j->>'update_sha256' = 'aa');
  update ac_config set agent_latest = jsonb_set(agent_latest, '{version}', '"0.7.1"');
  j := ac_heartbeat('prueba', 'acc0.7.3', '10.0.0.1', '0.7.3', '{"csgo": true}', null, null, null);
  perform pg_temp.ok('publicada la 0.7.1: a la 0.7.3 no le ofrece volver', j ? 'update_version' and j->>'update_version' is null and j->>'update_url' is null);
  j := ac_heartbeat('prueba', 'acc0.7.1', '10.0.0.1', '0.7.1', '{"csgo": true}', null, null, null);
  perform pg_temp.ok('con la publicada: nada que ofrecer', j->>'update_version' is null);

  -- Administración
  perform set_config('request.jwt.claims', jsonb_build_object('sub', (select id from profiles where role = 'admin' limit 1), 'role', 'authenticated')::text, true);
  j := ac_admin_set_agent_config('{"agent_min_by_game": {"csgo": "0.7.3"}}');
  perform pg_temp.ok('el admin guarda la de CS:GO sin tocar la de v34', j #>> '{agent_min_by_game,csgo}' = '0.7.3' and j->>'agent_min_version' = '0.7.1');
  j := ac_admin_set_agent_config('{"agent_min_by_game": {"csgo": ""}}');
  perform pg_temp.ok('vacía: se quita', j->'agent_min_by_game' = '{}');
  perform pg_temp.ok('un jugador no llega a las funciones nuevas', not has_function_privilege('authenticated', 'ac_outdated(uuid,text)', 'execute') and not has_function_privilege('anon', 'ac_min_version(text)', 'execute'));
end $$;
rollback;
