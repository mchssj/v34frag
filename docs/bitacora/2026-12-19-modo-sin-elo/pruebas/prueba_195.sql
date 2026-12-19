-- Pruebas del replanteo 195, ya aplicado. Termina en rollback.
begin;
set local lock_timeout = '5s';
create function pg_temp.jugar(p_modo text, p_elo boolean) returns uuid language plpgsql as $$
declare n int := (select players_per_team from game_modes where code = p_modo); j text := mm_mode_game(p_modo);
  par uuid; g uuid; l uuid; i int;
begin
  insert into matches (kind, status, best_of, side1_name, side2_name, game) values ('mm', 'finished', 1, 'a', 'b', j) returning id into par;
  insert into mm_lobbies (mode, accept_deadline, require_anticheat, affects_elo, status, match_id)
    values (p_modo, now(), false, p_elo, 'finished', par) returning id into l;
  insert into matches (kind, status, best_of, score1, score2, winner_side, played_at, map, game, parent_match_id, parent_side1)
    values ('mix', 'finished', 1, 16, 8, 1, now(), 'de_dust2', j, par, 1) returning id into g;
  for i in 1 .. n * 2 loop
    insert into match_player_stats (match_id, steam_id, team, rounds, rating)
      values (g, (76561199900000000 + i)::text, case when i <= n then 1 else 2 end, 24, 1);
  end loop;
  perform elo_apply_match(g);
  return g;
end $$;
create function pg_temp.movio(g uuid) returns int language sql as $$ select count(*)::int from match_player_stats where match_id = g and elo_after is not null $$;
create function pg_temp.ok(t text, c boolean) returns void language plpgsql as $$
begin raise notice '%  %', case when c then 'OK ' else 'MAL' end, t; end $$;
create function pg_temp.foto() returns text language sql as $$ select md5(string_agg(steam_id || elo || matches, ',' order by steam_id)) from player_elo $$;

do $$
declare a uuid; b uuid; c uuid; f text := pg_temp.foto();
begin
  perform pg_temp.ok('el 2 vs 2 de CS:GO está marcado sin ELO', not (select affects_elo from mm_mode_settings where mode = 'csgo_2v2'));
  a := pg_temp.jugar('csgo_2v2', false);
  perform pg_temp.ok('2 vs 2 de CS:GO sin ELO: nadie se mueve', pg_temp.movio(a) = 0 and pg_temp.foto() = f);
  perform pg_temp.ok('y sus estadísticas quedan guardadas', (select count(*) from match_player_stats where match_id = a) = 4);
  b := pg_temp.jugar('csgo_5v5', true);
  perform pg_temp.ok('5 vs 5 de CS:GO: se mueven los 10', pg_temp.movio(b) = 10);
  perform pg_temp.ok('y solo en CS:GO', (select count(*) = 10 and bool_and(steam_id like 'csgo:%') from player_elo where steam_id ~ '7656119990000000[0-9]|76561199900000010'));
  perform pg_temp.jugar('csgo_2v2', false);
  perform pg_temp.ok('otro 2 vs 2 con los mismos: el ELO del 5 vs 5 no cambia', (select bool_and(matches = 1) from player_elo where steam_id like 'csgo:765611999000000%'));
  c := pg_temp.jugar('5v5', true);
  perform pg_temp.ok('5 vs 5 de v34: se mueven los 10, aparte', pg_temp.movio(c) = 10 and (select count(*) from player_elo where steam_id like '765611999000000%') = 10);
  update mm_lobbies set affects_elo = true where match_id = (select parent_match_id from matches where id = a);
  perform elo_apply_match(a);
  perform pg_temp.ok('si la sala tuviera ELO, sí se aplicaría', pg_temp.movio(a) = 4);
end $$;
rollback;
