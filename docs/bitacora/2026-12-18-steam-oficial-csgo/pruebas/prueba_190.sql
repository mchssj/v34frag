begin;
-- Replanteo 190: la cuenta oficial de Steam para CS:GO. Sobre la copia local con el port al día (178 a 190).
-- Todo se deshace al final. Cada fila dice OK o MAL.
--
--   A  ficha con SteamID de v34 SA. Su cuenta de Steam es T = el mismo número que el SteamID de v34 de B.
--   B  ficha con SteamID de v34 SB = T. Otra persona.
--   C  cuenta sin ficha.   D  ficha con SteamID de v34 SD.
set local lock_timeout = '5s';
\set ON_ERROR_STOP 1
create function pg_temp.ok(p boolean, n text) returns text language sql as $$ select case when p then 'OK   ' else 'MAL  ' end || n $$;
create function pg_temp.soy(u text) returns void language sql as $$
  select set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true) $$;
-- Corre algo que tiene que fallar y devuelve "código|mensaje".
create function pg_temp.falla(q text) returns text language plpgsql as $$
begin execute q; return 'no falló'; exception when others then return sqlstate || '|' || sqlerrm; end $$;

insert into auth.users (id, email, email_confirmed_at, created_at)
select ('00000000-0000-0000-0000-0000000190' || x)::uuid, 'sc-' || x || '@x.test', now(), now() - interval '1 year' from unnest(array['0a','0b','0c','0d','0f']) x;
insert into profiles (id, tag, role)
select ('00000000-0000-0000-0000-0000000190' || x)::uuid, 'SC190' || x, case when x = '0f' then 'admin' else 'user' end from unnest(array['0a','0b','0c','0d','0f']) x
  on conflict (id) do update set tag = excluded.tag, role = excluded.role;
insert into players (id, nick, steam_id, user_id) values
  ('00000000-0000-0000-0000-0000000190a1', 'SC1900a', '76561197970190001', '00000000-0000-0000-0000-00000001900a'),
  ('00000000-0000-0000-0000-0000000190b1', 'SC1900b', '76561197970190002', '00000000-0000-0000-0000-00000001900b'),
  ('00000000-0000-0000-0000-0000000190d1', 'SC1900d', '76561197970190004', '00000000-0000-0000-0000-00000001900d');
insert into game_servers (id, name, token_hash, game, mm_enabled) values
  ('00000000-0000-0000-0000-000000019051', 'sc csgo', encode(sha256('tk190-csgo'), 'hex'), 'csgo', true),
  ('00000000-0000-0000-0000-000000019052', 'sc v34', encode(sha256('tk190-v34'), 'hex'), 'v34', false);
update games set enabled = true where code = 'csgo';
update mm_mode_settings set enabled = true where mode in ('csgo_5v5', '5v5');
update mm_config set open = true, require_anticheat = false, min_mixes = 0, min_account_days = 0;

\echo == 1. La cola
select pg_temp.soy('00000000-0000-0000-0000-00000001900a');
set local role authenticated;
select pg_temp.ok(pg_temp.falla($$select mm_join('csgo_5v5')$$) = 'V9001|Para jugar CS:GO vincula tu cuenta de Steam', 'sin cuenta, CS:GO la pide');
reset role;
savepoint s;
update game_servers set mm_enabled = true where id = '00000000-0000-0000-0000-000000019052';
set local role authenticated;
select pg_temp.ok(pg_temp.falla($$select mm_join('5v5')$$) = 'no falló', 'sin cuenta, v34 entra como siempre');
reset role;
rollback to s;

\echo == 2. El estado de la vinculación
select pg_temp.soy(null);
set local role service_role;
select steam_link_begin('00000000-0000-0000-0000-00000001900a', repeat('a', 64));
select pg_temp.ok(not steam_link_take('00000000-0000-0000-0000-00000001900b', repeat('a', 64)), 'el estado de otra cuenta no sirve');
select pg_temp.ok(steam_link_take('00000000-0000-0000-0000-00000001900a', repeat('a', 64)), 'el propio sirve');
select pg_temp.ok(not steam_link_take('00000000-0000-0000-0000-00000001900a', repeat('a', 64)), 'una sola vez');
select steam_link_begin('00000000-0000-0000-0000-00000001900a', repeat('b', 64));
update steam_link_states set expires_at = now() - interval '1 second' where state_hash = repeat('b', 64);
select pg_temp.ok(not steam_link_take('00000000-0000-0000-0000-00000001900a', repeat('b', 64)), 'vencido no sirve');
reset role;
set local role authenticated;
select pg_temp.ok(pg_temp.falla($$select steam_link_save('00000000-0000-0000-0000-00000001900a', '76561197970190002')$$) like '42501%', 'un usuario no guarda una cuenta por su cuenta');
select pg_temp.ok(pg_temp.falla($$select steam_link_begin('00000000-0000-0000-0000-00000001900a', repeat('c', 64))$$) like '42501%', 'ni crea estados');
reset role;

\echo == 3. Vincular, con el mismo número que el SteamID de v34 de B
select steam_link_save('00000000-0000-0000-0000-00000001900a', '76561197970190002');
select pg_temp.ok(interno.steam_owner_in('76561197970190002', 'csgo') = '00000000-0000-0000-0000-0000000190a1'
              and interno.steam_owner_in('76561197970190002', 'v34') = '00000000-0000-0000-0000-0000000190b1', 'el número es de A en CS:GO y de B en v34');
select pg_temp.ok((select steam_id from players where id = '00000000-0000-0000-0000-0000000190a1') = '76561197970190001', 'el SteamID de v34 de A no cambió');
select pg_temp.ok(pg_temp.falla($$select steam_link_save('00000000-0000-0000-0000-00000001900d', '76561197970190002')$$) like 'V9002|%', 'D no puede vincular la misma');
select pg_temp.ok(pg_temp.falla($$select steam_link_save('00000000-0000-0000-0000-00000001900a', '76561197970190009')$$) like 'P0001|Ya tienes otra%', 'A no la cambia solo');
select pg_temp.ok(pg_temp.falla($$select steam_link_save('00000000-0000-0000-0000-00000001900a', '76561197970190002')$$) = 'no falló', 'repetir la misma no hace nada');
select pg_temp.soy('00000000-0000-0000-0000-00000001900a');
savepoint s;
set local role authenticated;
select pg_temp.ok(pg_temp.falla($$select mm_join('csgo_5v5')$$) = 'no falló', 'con la cuenta, A entra a la cola de CS:GO');
reset role;
rollback to s;

\echo == 4. El grupo: dice a quién le falta
savepoint s;
insert into mm_parties (id, leader_id) values ('00000000-0000-0000-0000-0000000190e1', '00000000-0000-0000-0000-00000001900a');
insert into mm_party_members (party_id, user_id) values ('00000000-0000-0000-0000-0000000190e1', '00000000-0000-0000-0000-00000001900a'),
  ('00000000-0000-0000-0000-0000000190e1', '00000000-0000-0000-0000-00000001900d') on conflict do nothing;
set local role authenticated;
select pg_temp.ok(pg_temp.falla($$select mm_join('csgo_5v5')$$) = 'V9001|A SC1900d le falta vincular su cuenta de Steam', 'nombra al que falta');
reset role;
rollback to s;

\echo == 5. Quién ve la cuenta
set local role authenticated;
select pg_temp.ok((select count(*) from player_steam_accounts) = 1, 'el dueño ve la suya');
select pg_temp.soy('00000000-0000-0000-0000-00000001900b');
select pg_temp.ok((select count(*) from player_steam_accounts) = 0, 'otro jugador no la ve');
select pg_temp.ok((select count(*) from steam_account_log) = 0, 'ni el registro');
select pg_temp.soy('00000000-0000-0000-0000-00000001900f');
select pg_temp.ok((select count(*) from player_steam_accounts) >= 1 and (select count(*) from steam_account_log) >= 1, 'el admin sí');
reset role;
select pg_temp.soy(null);
set local role anon;
select pg_temp.ok(pg_temp.falla('select * from player_steam_accounts') like '42501%', 'sin sesión no se puede leer');
select pg_temp.ok((select has_steam from player_overview_by_game where id = '00000000-0000-0000-0000-0000000190a1' and game = 'csgo'), 'la ficha pública dice que tiene lo suyo vinculado');
select pg_temp.ok((select not has_steam from player_overview_by_game where id = '00000000-0000-0000-0000-0000000190b1' and game = 'csgo'), 'B no, aunque el número coincida');
reset role;

\echo == 6. Una partida de CS:GO: A (T), C sin vincular y otros
create temp table p190 as select jsonb_build_object('schema', '1', 'game', 'csgo', 'match_uid', 'prueba190-1', 'map', 'de_inferno', 'score', '{"a":13,"b":5}'::jsonb,
  'started_at', extract(epoch from now() - interval '40 minutes')::bigint, 'ended_at', extract(epoch from now())::bigint,
  'players', (select jsonb_agg(jsonb_build_object('steamid', csstv_steam2((76561197970190002 + case when i = 0 then 0 else 100 + i end)::text), 'name', 'j' || i,
     'team', case when i < 5 then 'a' else 'b' end, 'rounds', 18, 'kills', 20 - i, 'deaths', 10, 'assists', 2, 'headshots', 5, 'damage', 1500, 'survived', 5) order by i)
     from generate_series(0, 9) i)) p;
create temp table m190 as select csstv_ingest('00000000-0000-0000-0000-000000019051', p) id from p190;
select elo_apply_match(id) from m190;
select pg_temp.ok((select player_id from match_player_stats where match_id = (select id from m190) and steam_id = '76561197970190002') = '00000000-0000-0000-0000-0000000190a1', 'la partida es de A, no de B');
select pg_temp.ok((select game from matches where id = (select id from m190)) = 'csgo'
              and mm_player_elo_game('00000000-0000-0000-0000-0000000190a1', 'csgo') <> 1000 and mm_player_elo_game('00000000-0000-0000-0000-0000000190b1', 'csgo') = 1000
              and not exists (select 1 from player_elo where steam_id = '76561197970190002'), 'el ELO es de A en CS:GO; el de B no se toca');
select pg_temp.ok((select count(*) from game_ranking('csgo', 100, 0) where player_id = '00000000-0000-0000-0000-0000000190a1') = 1, 'A está en el ranking de CS:GO');
select pg_temp.ok(not exists (select 1 from steam_profile_list where steam_id in ('76561197970190103')), 'los de CS:GO sin dueño no salen para reclamar');
select steam_link_save('00000000-0000-0000-0000-00000001900c', '76561197970190103');
select pg_temp.ok((select p.user_id from match_player_stats s join players p on p.id = s.player_id where s.match_id = (select id from m190) and s.steam_id = '76561197970190103') = '00000000-0000-0000-0000-00000001900c'
              and mm_player_elo_game((select id from players where user_id = '00000000-0000-0000-0000-00000001900c'), 'csgo') <> 1000, 'C vincula después y recibe su partida y su ELO');
select pg_temp.ok((select (select id from players where user_id = '00000000-0000-0000-0000-00000001900c') = any(lineup1) from matches where id = (select id from m190)), 'y queda en la alineación');
select pg_temp.ok((select count(*) from points_mixes_of('00000000-0000-0000-0000-00000001900b')) = 0 and (select count(*) from points_mixes_of('00000000-0000-0000-0000-00000001900a')) = 1, 'los puntos del mix son de A');
select pg_temp.ok((select elo_recompute_player('76561197970190002')) >= 0 and mm_player_elo_game('00000000-0000-0000-0000-0000000190a1', 'csgo') <> 1000, 'recalcular a B en v34 no borra el ELO de A en CS:GO');
create temp table elo190 as select elo, matches from player_elo where steam_id = 'csgo:76561197970190002';
select pg_temp.ok((select elo_recompute_player('csgo:76561197970190002')) = 1 and (select e.elo = x.elo and e.matches = x.matches from player_elo e, elo190 x where e.steam_id = 'csgo:76561197970190002'), 'recalcular a A en CS:GO da lo mismo');

\echo == 7. Lo que pregunta el servidor
select pg_temp.ok(csstv_web_nick('tk190-csgo', csstv_steam2('76561197970190002'))->>'nick' = 'SC1900a' and csstv_web_nick('tk190-v34', csstv_steam2('76561197970190002'))->>'nick' = 'SC1900b', 'el alias, según el juego del servidor');
select pg_temp.ok(csstv_whois('tk190-csgo', csstv_steam2('76561197970190002'))->>'player_nick' = 'SC1900a' and (csstv_whois('tk190-csgo', csstv_steam2('76561197970190002'))->>'matches')::int = 1
              and csstv_whois('tk190-v34', csstv_steam2('76561197970190002'))->>'player_nick' = 'SC1900b' and (csstv_whois('tk190-v34', csstv_steam2('76561197970190002'))->>'matches')::int = 0, 'el !whois también');
select pg_temp.ok(csstv_whois('tk190-csgo', null, 'SC1900a')->>'player_nick' = 'SC1900a' and not (csstv_whois('tk190-csgo', null, 'SC1900d')->>'ok')::boolean, 'y buscando por nombre');
select pg_temp.ok(loadout_user('tk190-csgo', csstv_steam2('76561197970190002')) = '00000000-0000-0000-0000-00000001900a', 'las skins son de A');

\echo == 8. La sala
savepoint s;
insert into matches (id, kind, status, team1, team2, map, side1_name, side2_name, server_id) values ('00000000-0000-0000-0000-000000019061', 'mix', 'upcoming', null, null, 'inferno', 'Uno', 'Dos', '00000000-0000-0000-0000-000000019051');
insert into mm_lobbies (id, mode, status, server_id, map, password, match_id, connect_deadline) values ('00000000-0000-0000-0000-000000019071', 'csgo_5v5', 'connecting', '00000000-0000-0000-0000-000000019051', 'inferno', 'x', '00000000-0000-0000-0000-000000019061', now() + interval '5 minutes');
insert into mm_lobby_players (lobby_id, user_id, player_id, team, elo, is_captain, joined_at) values
  ('00000000-0000-0000-0000-000000019071', '00000000-0000-0000-0000-00000001900a', '00000000-0000-0000-0000-0000000190a1', 1, 1000, true, now()),
  ('00000000-0000-0000-0000-000000019071', '00000000-0000-0000-0000-00000001900d', '00000000-0000-0000-0000-0000000190d1', 2, 1000, true, now());
create temp table poll190 as select csstv_mm_poll('tk190-csgo', 'x', null) t;
select pg_temp.ok(t like '%' || E'\nt1=' || csstv_steam2('76561197970190002') || E'\nt2=\n%' and t like '%' || E'\nunlinked=1\n%', 'el plantel lleva la cuenta de Steam, y D figura sin vincular') from poll190;
select pg_temp.ok(csstv_mm_report('tk190-csgo', '00000000-0000-0000-0000-000000019071', 'connected', csstv_steam2('76561197970190002'))
              and not csstv_mm_report('tk190-csgo', '00000000-0000-0000-0000-000000019071', 'connected', csstv_steam2('76561197970190001')), 'se conecta con la cuenta de Steam y no con el SteamID de v34');
select pg_temp.ok(mm_elo_stake('00000000-0000-0000-0000-000000019071', '00000000-0000-0000-0000-00000001900a') is not null, 'la apuesta de ELO se calcula');
select steam_link_save('00000000-0000-0000-0000-00000001900d', '76561197970190005');
select pg_temp.ok(csstv_mm_poll('tk190-csgo', 'x', null) like '%' || E'\nt2=' || csstv_steam2('76561197970190005') || E'\n%', 'al vincular, D entra al plantel');
rollback to s;

\echo == 9. Baneos
savepoint s;
select pg_temp.soy('00000000-0000-0000-0000-00000001900f');
select ban_create('00000000-0000-0000-0000-0000000190b1', null, 'other', 'prueba', now() + interval '1 day', 'v34') is not null;
select pg_temp.ok((select count(*) from ban_active_for('76561197970190002', 'v34')) = 1 and (select count(*) from ban_active_for('76561197970190002', 'csgo')) = 0, 'banear a B en v34 no frena a A en CS:GO');
rollback to s;
savepoint s;
select pg_temp.soy('00000000-0000-0000-0000-00000001900f');
select ban_create('00000000-0000-0000-0000-0000000190b1', null, 'other', 'prueba', now() + interval '1 day', null) is not null;
select pg_temp.ok((csstv_ban_check('tk190-csgo', '76561197970190002')->>'banned')::boolean = false and not mm_user_banned('00000000-0000-0000-0000-00000001900a', 'csgo')
              and mm_user_banned('00000000-0000-0000-0000-00000001900b', 'csgo'), 'ni banearlo en todos los juegos');
select pg_temp.ok(position(csstv_steam0('76561197970190002') in csstv_bans_compact('tk190-csgo')) = 0 and position(csstv_steam0('76561197970190002') in csstv_bans_compact('tk190-v34')) > 0, 'la lista de cada servidor es la de su juego');
rollback to s;
savepoint s;
select pg_temp.soy('00000000-0000-0000-0000-00000001900f');
select ban_create('00000000-0000-0000-0000-0000000190a1', null, 'other', 'prueba', now() + interval '1 day', null) is not null;
select pg_temp.ok((csstv_ban_check('tk190-csgo', '76561197970190002')->>'banned')::boolean and (csstv_ban_check('tk190-v34', '76561197970190001')->>'banned')::boolean
              and not (csstv_ban_check('tk190-v34', '76561197970190002')->>'banned')::boolean, 'banear la ficha de A alcanza su cuenta de Steam y su SteamID, y no a B');
select pg_temp.ok(position(csstv_steam0('76561197970190002') in csstv_bans_compact('tk190-csgo')) > 0 and csstv_bans_since('tk190-csgo')::text like '%76561197970190002%', 'y sale en la lista del servidor de CS:GO');
rollback to s;
savepoint s;
select (csstv_ban_add('tk190-csgo', csstv_steam2('76561197970190002'), 'x', null, 'adm', 10, 'prueba')->>'ok')::boolean;
select pg_temp.ok(mm_user_banned('00000000-0000-0000-0000-00000001900a', 'csgo') and not mm_user_banned('00000000-0000-0000-0000-00000001900b', 'v34')
              and not mm_user_banned('00000000-0000-0000-0000-00000001900b', 'csgo'), 'un !ban en el servidor de CS:GO es de A');
rollback to s;
savepoint s;
select csstv_ban_add('tk190-csgo', csstv_steam2('76561197970190005'), 'x', null, 'adm', 10, 'prueba') is not null;
select steam_link_save('00000000-0000-0000-0000-00000001900d', '76561197970190005');
select pg_temp.ok(mm_block_reason('00000000-0000-0000-0000-00000001900d', 'csgo') like '%baneo%' and mm_block_reason('00000000-0000-0000-0000-00000001900d', 'v34') is null, 'vincular una cuenta ya baneada arrastra su baneo');
rollback to s;

\echo == 10. El !claim, según el servidor
savepoint s;
insert into claim_codes (code, user_id, expires_at) values ('KQWXYD', '00000000-0000-0000-0000-00000001900d', now() + interval '5 minutes');
select pg_temp.ok(r->>'ok' = 'false' and r->>'message' like 'Vincula tu cuenta de Steam en cmleague.lat%', 'en CS:GO no vincula, aunque el código valga: manda a la web') from claim_with_code('tk190-csgo', csstv_steam2('76561197970190005'), 'KQWXYD', 'd') r;
select pg_temp.ok(not exists (select 1 from player_steam_accounts where steam_id = '76561197970190005') and (select used_at is null from claim_codes where code = 'KQWXYD')
              and not exists (select 1 from claim_log where steam_id = '76561197970190005'), 'no guarda la cuenta ni gasta el código');
select steam_link_save('00000000-0000-0000-0000-00000001900d', '76561197970190005');
select pg_temp.ok(r->>'ok' = 'true' and r->>'message' like '%ya está vinculada%' and r->>'alias' is not null, 'con la cuenta vinculada, lo dice, sin código') from claim_with_code('tk190-csgo', csstv_steam2('76561197970190005'), '') r;
insert into claim_codes (code, user_id, expires_at) values ('KQWXYF', '00000000-0000-0000-0000-00000001900d', now() + interval '5 minutes');
select pg_temp.ok(r->>'ok' = 'true', 'en v34 sigue sumando el SteamID') from claim_with_code('tk190-v34', csstv_steam2('76561197970190007'), 'KQWXYF', 'd') r;
select pg_temp.ok((select count(*) from player_steam_all where player_id = '00000000-0000-0000-0000-0000000190d1') = 2, 'queda como adicional');
rollback to s;

\echo == 11. El admin
set local role authenticated;
select pg_temp.soy('00000000-0000-0000-0000-00000001900a');
select pg_temp.ok(pg_temp.falla($$select admin_set_steam_account('00000000-0000-0000-0000-0000000190a1', '76561197970190009', 'prueba')$$) like '42501%'
              and pg_temp.falla($$select admin_remove_steam_account('00000000-0000-0000-0000-0000000190a1', 'prueba')$$) like '42501%', 'el jugador no puede');
select pg_temp.soy('00000000-0000-0000-0000-00000001900f');
select pg_temp.ok(pg_temp.falla($$select admin_set_steam_account('00000000-0000-0000-0000-0000000190a1', '76561197970190009', '')$$) like '%motivo%', 'hace falta el motivo');
select pg_temp.ok(pg_temp.falla($$select admin_set_steam_account('00000000-0000-0000-0000-0000000190a1', '76561197970190103', 'prueba')$$) like 'V9002%', 'no la de otro');
select pg_temp.ok(pg_temp.falla($$select admin_set_steam_account('00000000-0000-0000-0000-0000000190a1', '76561197970190104', 'prueba')$$) like '%misma partida%', 'ni una que jugó en su contra');
select admin_set_steam_account('00000000-0000-0000-0000-0000000190a1', 'https://steamcommunity.com/profiles/76561197970190009', 'cambió de cuenta');
reset role;
select pg_temp.ok(mm_player_elo_game('00000000-0000-0000-0000-0000000190a1', 'csgo') = (select elo from elo190) and not exists (select 1 from player_elo where steam_id = 'csgo:76561197970190002'), 'al cambiarla conserva su ELO');
select pg_temp.ok(exists (select 1 from match_player_extra where match_id = (select id from m190) and steam_id = '76561197970190009')
              and (select player_id from match_player_stats where match_id = (select id from m190) and steam_id = '76561197970190009') = '00000000-0000-0000-0000-0000000190a1'
              and (select count(*) from match_player_extra where match_id = (select id from m190)) = 10, 'y sus partidas, con el detalle');
set local role authenticated;
select admin_remove_steam_account('00000000-0000-0000-0000-0000000190a1', 'era de D');
select pg_temp.ok((select count(*) from steam_account_log where player_id = '00000000-0000-0000-0000-0000000190a1') = 3, 'el registro tiene los tres pasos');
reset role;
select pg_temp.ok((select player_id from match_player_stats where match_id = (select id from m190) and steam_id = '76561197970190009') is null and mm_player_elo_game('00000000-0000-0000-0000-0000000190a1', 'csgo') = 1000, 'al quitarla, la partida y el ELO quedan con la cuenta');
select steam_link_save('00000000-0000-0000-0000-00000001900d', '76561197970190009');
select pg_temp.ok(mm_player_elo_game('00000000-0000-0000-0000-0000000190d1', 'csgo') = (select elo from elo190), 'y D los recibe al vincularla');

\echo == 12. Equipos
select pg_temp.soy('00000000-0000-0000-0000-00000001900c');
set local role authenticated;
select pg_temp.ok(pg_temp.falla($$select team_create('Equipo SC190', 'S190', 'v34')$$) like '%el SteamID%' and pg_temp.falla($$select team_create('Equipo SC190', 'S190', 'csgo')$$) = 'no falló', 'C, solo con Steam, crea equipo en CS:GO y no en v34');
reset role;

\echo == 13. Un baneo de CS:GO sigue al número, y borrar una ficha (QA de admin, 2026-12-18)
insert into bans (source, player_id, steam_id, nick, reason, game) values ('web', '00000000-0000-0000-0000-0000000190d1', '76561197970190009', 'D', 'prueba', 'csgo');
select pg_temp.soy('00000000-0000-0000-0000-00000001900f');
set local role authenticated;
select admin_remove_steam_account('00000000-0000-0000-0000-0000000190d1', 'era de A');
select admin_set_steam_account('00000000-0000-0000-0000-0000000190a1', '76561197970190009', 'prueba');
reset role;
select pg_temp.ok(mm_user_banned('00000000-0000-0000-0000-00000001900a', 'csgo') and not mm_user_banned('00000000-0000-0000-0000-00000001900a', 'v34')
              and exists (select 1 from ban_active_for('76561197970190009', 'csgo')), 'la cuenta baneada sigue baneada con otra ficha, en la web y en el servidor, solo en CS:GO');
insert into players (id, nick, steam_id) values ('00000000-0000-0000-0000-0000000190e1', 'E190', '76561197970190201'), ('00000000-0000-0000-0000-0000000190e2', 'F190', null), ('00000000-0000-0000-0000-0000000190e3', 'G190', '76561197970190203');
insert into player_steam_accounts (player_id, steam_id, source) values ('00000000-0000-0000-0000-0000000190e1', '76561197970190202', 'admin');
select pg_temp.ok(pg_temp.falla($$delete from players where id = '00000000-0000-0000-0000-0000000190e1'$$) like '%cuenta de Steam%', 'no se borra una ficha con cuenta de Steam');
delete from player_steam_accounts where player_id = '00000000-0000-0000-0000-0000000190e1';
insert into bans (source, player_id, steam_id, nick, reason, game) values ('web', '00000000-0000-0000-0000-0000000190e1', '76561197970190201', 'E190', 'prueba', null);
select pg_temp.ok(pg_temp.falla($$delete from players where id = '00000000-0000-0000-0000-0000000190e1'$$) like '%todos los juegos%', 'ni con un baneo activo en todos los juegos');
update bans set lifted_at = now() where player_id = '00000000-0000-0000-0000-0000000190e1';
select pg_temp.ok(pg_temp.falla($$delete from players where id = '00000000-0000-0000-0000-0000000190e1'$$) = 'no falló', 'levantado, sí');
insert into bans (source, player_id, nick, reason, game, lifted_at) values ('web', '00000000-0000-0000-0000-0000000190e2', 'F190', 'prueba', 'csgo', now());
select pg_temp.ok(pg_temp.falla($$delete from players where id = '00000000-0000-0000-0000-0000000190e2'$$) like '%sin SteamID%', 'con un baneo sin SteamID lo explica');
insert into bans (source, player_id, steam_id, nick, reason, game) values ('web', '00000000-0000-0000-0000-0000000190e3', '76561197970190203', 'G190', 'prueba', 'v34');
select pg_temp.ok(pg_temp.falla($$delete from players where id = '00000000-0000-0000-0000-0000000190e3'$$) = 'no falló', 'una ficha baneada solo en v34 se borra como siempre');

\echo == 14. La lista pública de baneos no muestra la cuenta de Steam (QA de usuario, 2026-12-18)
insert into bans (source, steam_id, nick, reason, game) values ('web', '76561197970190301', 'H190', 'prueba14', 'csgo'), ('web', '76561197970190301', 'H190', 'prueba14b', 'v34');
insert into players (id, nick, steam_id) values ('00000000-0000-0000-0000-0000000190f1', 'H190v34', '76561197970190301'), ('00000000-0000-0000-0000-0000000190f2', 'H190csgo', null);
insert into player_steam_accounts (player_id, steam_id, source) values ('00000000-0000-0000-0000-0000000190f2', '76561197970190301', 'admin');
select set_config('request.jwt.claims', '{"role":"anon"}', true), set_config('request.jwt.claim.sub', '', true) \g /dev/null
set local role anon;
select pg_temp.ok((select player_id = '00000000-0000-0000-0000-0000000190f2' and steam_id is null and search_all not like '%76561197970190301%' from ban_list where reason = 'prueba14'),
  'sin sesión: el baneo de CS:GO es de quien tiene esa cuenta de Steam y no muestra el número');
select pg_temp.ok((select player_id = '00000000-0000-0000-0000-0000000190f1' and steam_id = '76561197970190301' from ban_list where reason = 'prueba14b'), 'el de v34, como siempre');
select pg_temp.ok(not exists (select 1 from ban_list where player_id = '00000000-0000-0000-0000-0000000190d1' and steam_id is not null), 'ni el de una ficha');
reset role;
select pg_temp.soy('00000000-0000-0000-0000-00000001900f');
set local role authenticated;
select pg_temp.ok((select steam_id = '76561197970190301' from ban_list where reason = 'prueba14'), 'un admin sí lo ve');
reset role;
rollback;
