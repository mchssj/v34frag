-- Replanteo 183: baneos, sanciones y equipos por juego. Con el 178 al 183 aplicados, sobre una copia con datos.
-- No deja nada: termina en rollback.
begin;

create function pg_temp.soy(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true) $$;
-- Corre algo y devuelve el mensaje del error (null si anduvo).
create function pg_temp.falla(q text) returns text language plpgsql as $$
declare m text; begin execute q; return null; exception when others then get stacked diagnostics m = message_text; return m; end $$;

do $$
declare
  adm uuid := (select p.id from profiles p join players x on x.user_id = p.id where p.role = 'admin' limit 1);
  modr uuid := (select id from profiles where role = 'moderator' limit 1);
  sop uuid := (select id from profiles where role = 'support' limit 1);
  f players; g players; f_u uuid;
  b1 uuid; b2 uuid; b3 uuid; m text; j jsonb; n int; lob uuid; e1 uuid; e2 uuid; e3 uuid; ev uuid;
  v_ip text := '203.0.113.9';
begin
  -- Dos jugadores con cuenta y SteamID, sin baneos, sanciones ni equipos.
  select * into f from players p where user_id is not null and steam_id is not null and user_id not in (adm, modr, sop)
     and not exists (select 1 from team_members t where t.player_id = p.id and t.left_at is null) order by id limit 1;
  select * into g from players p where user_id is not null and steam_id is not null and user_id not in (adm, modr, sop, f.user_id)
     and not exists (select 1 from team_members t where t.player_id = p.id and t.left_at is null) order by id limit 1;
  f_u := f.user_id;
  delete from bans where player_id in (f.id, g.id) or steam_id in (f.steam_id, g.steam_id);
  delete from mm_penalties where user_id in (f_u, g.user_id); delete from mm_bans where user_id in (f_u, g.user_id);
  delete from mm_queue; delete from mm_party_members;
  update mm_config set open = true, min_mixes = 0, min_account_days = 0, require_anticheat = false;
  update mm_mode_settings set enabled = true where mode in ('5v5', 'csgo_5v5');
  insert into game_servers (name, token_hash, game, mm_enabled, active) values
    ('QA 183 v34', encode(sha256('qa183-v34'), 'hex'), 'v34', true, true), ('QA 183 csgo', encode(sha256('qa183-csgo'), 'hex'), 'csgo', true, true);

  -- 1. ban_insert no la llama cualquiera, y lo que había quedó en v34.
  assert not has_function_privilege('anon', (select oid from pg_proc where proname = 'ban_insert'), 'execute'), 'ban_insert abierta a anon';
  assert not has_function_privilege('authenticated', (select oid from pg_proc where proname = 'ban_insert'), 'execute'), 'ban_insert abierta';
  assert not exists (select 1 from bans where game is distinct from 'v34'), 'algún baneo viejo quedó sin v34';

  -- 2. Un baneo de v34 (sin decir el juego, como la web de hoy) no existe en CS:GO.
  perform pg_temp.soy(modr);
  b1 := ban_create(f.id, null, 'toxicity', null, now() + interval '2 days');
  assert (select game from bans where id = b1) = 'v34';
  assert (csstv_ban_check('qa183-v34', f.steam_id)->>'banned')::boolean, 'v34 no lo ve';
  assert not (csstv_ban_check('qa183-csgo', f.steam_id)->>'banned')::boolean, 'CS:GO ve el de v34';
  assert csstv_bans_compact('qa183-v34') like '%' || csstv_steam0(f.steam_id) || '|%', 'falta en la lista de v34';
  assert csstv_bans_compact('qa183-csgo') not like '%' || csstv_steam0(f.steam_id) || '|%', 'está en la lista de CS:GO';
  assert mm_block_reason(f_u, 'v34') is not null and mm_block_reason(f_u, 'csgo') is distinct from mm_block_reason(f_u, 'v34'), 'la cola no separa';
  perform pg_temp.soy(f_u);
  j := mm_my_live();
  assert j->>'block_reason' = 'Tenés un baneo activo en los servidores' and j #>> '{by_game,v34,block_reason}' = j->>'block_reason', 'my_live v34: ' || j::text;
  assert j #>> '{by_game,csgo,block_reason}' is null, 'my_live csgo: ' || (j #>> '{by_game,csgo,block_reason}');

  -- 3. Otro en CS:GO convive con el de v34; uno nuevo del mismo juego reemplaza solo al suyo.
  perform pg_temp.soy(modr);
  b2 := ban_create(f.id, null, 'trolling', null, now() + interval '3 days', 'csgo');
  assert (select count(*) from bans where player_id = f.id and lifted_at is null) = 2, 'no conviven';
  b3 := ban_create(f.id, null, 'trolling', null, now() + interval '5 days', 'csgo');
  assert (select replaced_by from bans where id = b2) = b3 and (select lifted_at from bans where id = b1) is null, 'reemplazó mal';

  -- 4. Uno de todos los juegos: reemplaza al que vence antes (v34, 2 días) y deja el más largo (CS:GO, 5 días).
  b2 := ban_create(f.id, null, 'trolling', null, now() + interval '4 days', null);
  assert (select game is null from bans where id = b2) and (select replaced_by from bans where id = b1) = b2, 'no reemplazó al corto';
  assert (select lifted_at from bans where id = b3) is null, 'acortó el largo';
  assert (csstv_ban_check('qa183-v34', f.steam_id)->>'ban_id')::uuid = b2 and (csstv_ban_check('qa183-csgo', f.steam_id)->>'ban_id')::uuid = b3, 'cada servidor, el suyo';
  -- Una sola entrada por SteamID, con el vencimiento más largo.
  select count(*), max(split_part(x, '|', 2)) into n, m from unnest(string_to_array(csstv_bans_compact('qa183-csgo'), ';')) x where x like csstv_steam0(f.steam_id) || '|%';
  assert n = 1 and m::bigint = (select extract(epoch from expires_at)::bigint from bans where id = b3), 'compact: ' || n || ' ' || m;
  -- Levantar el de todos: CS:GO sigue con el suyo, y la sincronización con cursor no dice que quedó libre.
  perform ban_lift(b2, 'prueba');
  assert not (csstv_ban_check('qa183-v34', f.steam_id)->>'banned')::boolean and (csstv_ban_check('qa183-csgo', f.steam_id)->>'banned')::boolean, 'al levantar el de todos';
  assert not exists (select 1 from jsonb_array_elements(csstv_bans_since('qa183-csgo', (now() - interval '1 hour')::text)->'items') x
                      where x->>'steam64' = f.steam_id and not (x->>'active')::boolean), 'since lo da por libre';

  -- 5. Desde el juego: !ban queda en el juego del servidor; !unban no toca el otro.
  perform csstv_ban_add('qa183-v34', g.steam_id, g.nick, null, 'admin', 60, 'prueba');
  assert (select game from bans where player_id = g.id and lifted_at is null) = 'v34', '!ban sin juego';
  assert (csstv_ban_lift('qa183-csgo', g.steam_id, null, 'admin')->>'lifted')::int = 0, '!unban cruzado';
  assert (csstv_ban_lift('qa183-v34', g.steam_id, null, 'admin')->>'lifted')::int = 1, '!unban propio';

  -- 6. Un permanente de v34 no le impide a un moderador banear en CS:GO, pero sí en v34.
  perform pg_temp.soy(adm); perform ban_create(g.id, null, 'cheats', null, null, 'v34');
  perform pg_temp.soy(modr);
  assert pg_temp.falla(format('select ban_create(%L, null, %L, null, now() + interval %L, %L)', g.id, 'trolling', '1 day', 'csgo')) is null, 'no dejó en CS:GO';
  assert pg_temp.falla(format('select ban_create(%L, null, %L, null, now() + interval %L, %L)', g.id, 'trolling', '1 day', 'v34')) like 'Ya tiene un baneo permanente%', 'pisó el permanente';
  assert pg_temp.falla(format('select ban_create(%L, null, %L, null, now() + interval %L, %L)', f.id, 'trolling', '1 day', 'nada')) = 'No existe ese juego', 'juego inventado';

  -- 7. El soporte: no a quien ya está baneado en ese juego; en el otro, sí.
  delete from bans where player_id = f.id;
  perform pg_temp.soy(sop);
  perform ban_create(f.id, null, 'trolling', null, now() + interval '5 minutes', 'csgo');
  assert (ban_support_quota(f.id, null, 'csgo')->>'banned')::boolean and not (ban_support_quota(f.id, null, 'v34')->>'banned')::boolean, 'cupo por juego';
  assert pg_temp.falla(format('select ban_create(%L, null, %L, null, now() + interval %L, %L)', f.id, 'trolling', '5 minutes', 'csgo')) like 'Ya está baneado%', 'el soporte repitió';

  -- 8. IP suelta: solo en su juego; en todos, en los dos. La de un baneo sigue al baneo.
  perform pg_temp.soy(adm);
  perform csstv_ban_ip_add('qa183-csgo', v_ip, 60, 'prueba', null, 'admin');
  assert csstv_ban_ips_compact('qa183-csgo') like '%' || v_ip || '%' and csstv_ban_ips_compact('qa183-v34') not like '%' || v_ip || '%', 'IP cruzada';
  assert ip_banned_for(v_ip::inet, null, 'csgo') and not ip_banned_for(v_ip::inet, null, 'v34') and ip_banned(v_ip::inet), 'IP en la web';
  assert (select count(*) from admin_ban_ips_loose('v34') where admin_ban_ips_loose.ip like v_ip || '%') = 0, 'lista de IP cruzada';
  assert (csstv_ban_ip_lift('qa183-v34', v_ip, null, 'admin')->>'lifted')::int = 0 and (csstv_ban_ip_lift('qa183-csgo', v_ip, null, 'admin')->>'lifted')::int = 1, 'levantar IP';
  perform admin_ban_ip_add_loose(v_ip, 'todos', 60, '{}', '{}', null);
  assert csstv_ban_ips_compact('qa183-csgo') like '%' || v_ip || '%' and csstv_ban_ips_compact('qa183-v34') like '%' || v_ip || '%', 'IP de todos';

  -- 9. El baneo saca de la cola solo si es de ese juego.
  delete from bans where player_id in (f.id, g.id); delete from ban_ips where ban_id is null;
  insert into mm_queue (user_id, player_id, mode, elo) values (f_u, f.id, 'csgo_5v5', 1000);
  perform ban_create(f.id, null, 'trolling', null, now() + interval '1 day', 'v34');
  assert exists (select 1 from mm_queue where user_id = f_u), 'lo sacó de CS:GO un baneo de v34';
  assert not mm_unit_banned(f_u::text), 'mm_unit_banned cruzado';
  perform ban_create(f.id, null, 'trolling', null, now() + interval '1 day', 'csgo');
  assert not exists (select 1 from mm_queue where user_id = f_u), 'no lo sacó de la cola de CS:GO';

  -- 10. Sanciones: cada juego con su escalón, y se levantan por separado.
  perform mm_penalize(g.user_id, 'prueba', 'csgo'); perform mm_penalize(g.user_id, 'prueba', 'csgo'); perform mm_penalize(g.user_id, 'prueba');
  assert (select level from mm_penalties where user_id = g.user_id and game = 'csgo') = 2 and (select level from mm_penalties where user_id = g.user_id and game = 'v34') = 1, 'escalones';
  assert jsonb_array_length(mm_admin_lists('penalties', null, 'csgo')) = (select count(*) from mm_penalties where game = 'csgo' and until > now()), 'lista de sanciones';
  perform mm_admin_lift_penalty(g.user_id, 'prueba', 'csgo');
  assert mm_block_reason(g.user_id, 'csgo') is null and mm_block_reason(g.user_id, 'v34') = 'Tenés una sanción vigente', 'levantó la que no era';
  perform pg_temp.soy(g.user_id);
  assert mm_my_profile() #>> '{sanctions,levels,csgo,level}' = '1' and mm_my_profile() #>> '{sanctions,level}' = '1', 'niveles del perfil';

  -- 11. Equipos: uno en cada juego, con el mismo nombre y sigla; dos en el mismo, no (tope de capitanías).
  perform pg_temp.soy(f_u);
  update team_config set max_led = 1 where id = 1;
  e1 := team_create('Prueba 183', 'P183');
  e2 := team_create('Prueba 183', 'P183', 'csgo');
  assert (select game from teams where id = e1) = 'v34' and (select game from teams where id = e2) = 'csgo';
  assert pg_temp.falla('select team_create(''Otro 183'', ''O183'', ''csgo'')') like 'Ya sos capitán%', 'tope por juego';
  perform pg_temp.soy(g.user_id);
  assert pg_temp.falla('select team_create(''prueba 183'', ''X183'', ''csgo'')') = 'Ya hay un equipo con ese nombre', 'nombre repetido';
  assert pg_temp.falla('select team_create(''Otro 183'', ''p183'', ''csgo'')') = 'Ya hay un equipo con esa sigla', 'sigla repetida';
  assert pg_temp.falla('select team_create(''Otro 183'', ''O183'', ''nada'')') = 'No existe ese juego', 'juego inventado';

  -- 12. El principal, uno por juego, y se limpia al salir.
  perform pg_temp.soy(f_u);
  perform set_my_primary_team(e1); perform set_my_primary_team(e2);
  assert (select primary_team_id from players where id = f.id) = e1 and (select team_id from player_primary_teams where player_id = f.id and game = 'csgo') = e2, 'principal por juego';
  assert team_primary_order(f.id, e1) = 0 and team_primary_order(f.id, e2) = 0, 'orden';
  perform set_my_primary_team(null, 'csgo');
  assert not exists (select 1 from player_primary_teams where player_id = f.id) and (select primary_team_id from players where id = f.id) = e1, 'quitar uno quitó el otro';
  perform set_my_primary_team(e2);

  -- 13. El equipo no cambia de juego, no entra a un torneo ni a una PCW, y el ranking cuenta por juego.
  assert pg_temp.falla(format('update teams set game = %L where id = %L', 'v34', e2)) = 'Un equipo no cambia de juego';
  assert pg_temp.falla(format('insert into teams (name, tag, kind, parent_team_id) values (%L, %L, %L, %L)', 'x183', 'PCW', 'pcw', e2)) = 'Ese equipo es de otro juego';
  select id into ev from events limit 1;
  assert pg_temp.falla(format('insert into tournament_registrations (event_id, team_id) values (%L, %L)', ev, e2)) like 'Los torneos todavía son solo%', 'entró al torneo';
  assert (select min(official_position) from team_ranking where game = 'v34') = 1;
  assert not exists (select 1 from team_ranking r join teams t on t.id = r.team_id where r.game <> t.game);
  assert (select teams @> '[{"game":"csgo"}]' and teams @> '[{"game":"v34"}]' from player_overview where id = f.id), 'equipos del jugador';
  -- El ELO del plantel, el del juego.
  delete from player_elo where steam_id = 'csgo:' || f.steam_id;
  insert into player_elo (steam_id, elo, peak_elo, matches) values ('csgo:' || f.steam_id, 1777, 1777, 3);
  assert (select elo from team_members_view where team_id = e2 and player_id = f.id) = 1777, 'ELO del plantel';
  perform team_dissolve(e2);
  assert not exists (select 1 from player_primary_teams where player_id = f.id), 'quedó de principal un equipo disuelto';

  -- 14. La evasión vale donde valía el original.
  delete from bans where player_id = g.id;
  perform pg_temp.soy(adm); b1 := ban_create(f.id, null, 'cheats', null, null, 'csgo');
  insert into ac_machines default values returning id into e3;
  insert into ac_machine_bans (machine_id, ban_id, reason) values (e3, b1, 'prueba');
  b2 := ac_evasion_ban(g.user_id, e3);
  assert (select game = 'csgo' and evades = b1 from bans where id = b2), 'evasión';
  raise notice 'todo bien';
end $$;

-- 15. Con la clave pública, nadie banea.
set local role anon;
do $$ begin
  perform ban_insert(null, '76561198000000001', 'x', 'prueba', now() + interval '1 hour', 'web', null, null, null, null);
  raise exception 'anon pudo banear';
exception when insufficient_privilege then raise notice 'ban_insert cerrada'; end $$;

rollback;
