-- Un 2 vs 2 que termina 8-8, por el mismo camino que el resultado del servidor (csstv_link_game). Termina en rollback.
begin;
create function pg_temp.ok(t text, c boolean) returns void language plpgsql as $$
begin raise notice '%  %', case when c then 'OK ' else 'MAL' end, t; end $$;
do $$
declare par uuid; g uuid; l mm_lobbies; u record; n int := 0; f text := (select md5(string_agg(steam_id || elo || matches, ',' order by steam_id)) from player_elo); j jsonb;
begin
  perform pg_temp.ok('7 mapas en el 2 vs 2', (select count(*) from mm_mode_maps where mode = 'csgo_2v2' and game = 'csgo') = 7);
  perform pg_temp.ok('9 mapas en el 5 vs 5', (select count(*) from mm_mode_maps where mode = 'csgo_5v5' and game = 'csgo') = 9);
  insert into matches (kind, status, best_of, side1_name, side2_name, game, link_code) values ('mm', 'live', 1, 'team_a', 'team_b', 'csgo', 'ZZPRA') returning id into par;
  insert into mm_lobbies (mode, accept_deadline, require_anticheat, affects_elo, status, match_id, map)
    values ('csgo_2v2', now(), false, false, 'live', par, 'de_lake') returning * into l;
  for u in select id, user_id from players where user_id is not null order by id limit 4 loop
    n := n + 1;
    insert into mm_lobby_players (lobby_id, user_id, player_id, team, elo, joined_at) values (l.id, u.user_id, u.id, case when n <= 2 then 1 else 2 end, 1000, now());
  end loop;
  insert into matches (kind, status, best_of, score1, score2, winner_side, played_at, map, game)
    values ('mix', 'finished', 1, 8, 8, null, now(), 'de_lake', 'csgo') returning id into g;
  insert into match_player_stats (match_id, steam_id, team, rounds, rating) select g, (76561199900000000 + i)::text, case when i <= 2 then 1 else 2 end, 16, 1 from generate_series(1, 4) i;
  perform pg_temp.ok('el resultado se vincula a su sala', csstv_link_game(g, 'ZZPRA', 1));
  perform elo_apply_match(g);
  select * into l from mm_lobbies where id = l.id;
  perform pg_temp.ok('la sala termina, sin ganador', l.status = 'finished' and l.winner_team is null and l.end_reason = 'result');
  perform pg_temp.ok('la partida queda 8-8', (select score1 = 8 and score2 = 8 and status = 'finished' from matches where id = par));
  perform pg_temp.ok('nadie mueve su ELO', f = (select md5(string_agg(steam_id || elo || matches, ',' order by steam_id)) from player_elo));
  perform pg_temp.ok('ni quedan sanciones', not exists (select 1 from mm_lobby_players where lobby_id = l.id and abandoned));
  j := to_jsonb(mm_lobby_json(l.id, (select user_id from mm_lobby_players where lobby_id = l.id limit 1)));
  raise notice 'sala: %', left(jsonb_pretty(j -> 'result'), 300);
exception when undefined_function then raise notice 'mm_lobby_json: %', sqlerrm;
end $$;
rollback;
