-- Prueba del replanteo 184 (etapa 2: partidas, ranking, perfil, temporadas y medallas por juego).
-- Corre en una copia de la base con el 184 aplicado. Todo dentro de una transacción que se deshace: no deja nada.
-- Carga una partida de CS:GO de prueba (csgo_prueba gana 13-7 a csgo_sinvip), comprueba que lo de v34 no cambia y que
-- lo de CS:GO va aparte, y cierra la temporada para ver la tabla, las medallas, el reinicio y los resúmenes de cada juego.

begin;
set local client_min_messages = notice;

create temp table antes as
  select (select count(*) from player_stats) as stats, (select sum(maps) from player_stats) as maps,
         (select count(*) from player_ranking_search) as ranking, (select count(*) from season_standings_list) as standings,
         (select count(*) from match_list) as matches, ((match_search('{}'::jsonb))->>'total')::int as searched, (select count(*) from mix_list) as mixes;

-- La partida de CS:GO (el servidor es de CS:GO: el trigger le pone el juego).
insert into matches (id, kind, status, map, score1, score2, winner_side, starts_at, played_at, server_id, side1_name, side2_name)
values ('184e0000-0000-0000-0000-000000000001', 'mix', 'finished', 'de_mirage', 13, 7, 1, now() - interval '40 minutes',
        now() - interval '5 minutes', '03cd457d-32b9-4961-91ba-45b382009e9b', 'A', 'B');
insert into match_player_stats (match_id, steam_id, team, player_id, nick, kills, deaths, assists, headshots, damage, rounds,
                                k1, k2, k3, k4, k5, rating, elo_before, elo_after, elo_delta)
values ('184e0000-0000-0000-0000-000000000001', '76561197960265728', 1, '00000000-0000-0000-0000-0000000c5601', 'prueba',
        25, 10, 4, 12, 2500, 20, 10, 4, 1, 1, 0, 1.45, 1000, 1025, 25),
       ('184e0000-0000-0000-0000-000000000001', '76561190000000002', 2, '250243bc-d120-47e2-bd60-52ca6f3a1619', 'sinvip',
        10, 25, 2, 3, 1200, 20, 6, 2, 0, 0, 0, 0.62, 1000, 975, -25);
insert into player_elo (steam_id, elo, peak_elo, matches) values
  ('csgo:76561197960265728', 1025, 1025, 1), ('csgo:76561190000000002', 975, 1000, 1)
on conflict (steam_id) do update set elo = excluded.elo, peak_elo = excluded.peak_elo, matches = excluded.matches;

do $$
declare a antes%rowtype; n int; r record;
begin
  select * into a from antes;
  -- 1. Lo de siempre sigue siendo de v34.
  if (select count(*) from player_stats) <> a.stats or (select sum(maps) from player_stats) <> a.maps then
    raise exception '1: player_stats cambió con una partida de CS:GO'; end if;
  if (select count(*) from player_ranking_search) <> a.ranking then raise exception '1: el ranking de v34 cambió'; end if;
  if exists (select 1 from player_stats where player_id = '00000000-0000-0000-0000-0000000c5601') then
    raise exception '1: csgo_prueba aparece en las estadísticas de v34'; end if;
  raise notice '1 ok: lo de v34 no cambia';

  -- 2. Lo de CS:GO va aparte.
  select * into r from player_stats_by_game where player_id = '00000000-0000-0000-0000-0000000c5601' and game = 'csgo';
  if r.maps <> 1 or r.kills <> 25 or r.wins <> 1 then raise exception '2: player_stats_by_game csgo: %', row_to_json(r); end if;
  select * into r from player_overview_by_game where id = '00000000-0000-0000-0000-0000000c5601' and game = 'csgo';
  if r.elo <> 1025 or r.maps <> 1 then raise exception '2: player_overview_by_game csgo: elo % maps %', r.elo, r.maps; end if;
  select * into r from player_ranking_search_by_game where game = 'csgo' order by position;
  if r.id <> '00000000-0000-0000-0000-0000000c5601' or r.position <> 1 or r.fav_map <> 'mirage' then
    raise exception '2: ranking csgo: %', row_to_json(r); end if;
  if (select count(*) from player_ranking_search_by_game where game = 'v34') <> a.ranking then
    raise exception '2: el ranking v34 por juego no da lo mismo que el de siempre'; end if;
  if (select count(*) from player_map_stats_by_game where game = 'csgo' and map_name = 'de_mirage') <> 2 then
    raise exception '2: mapas csgo'; end if;
  if (select game from match_list where id = '184e0000-0000-0000-0000-000000000001') <> 'csgo' then raise exception '2: match_list.game'; end if;
  if (select count(*) from match_list) <> a.matches + 1 then raise exception '2: match_list'; end if;
  if ((match_search('{"game":"csgo"}'::jsonb))->>'total')::int <> 1 then raise exception '2: match_search csgo'; end if;
  if ((match_search('{"game":"v34"}'::jsonb))->>'total')::int <> a.searched then raise exception '2: match_search v34'; end if;
  if (select players_recent from mix_stats_by_game where game = 'csgo') <> 2 then raise exception '2: mix_stats_by_game'; end if;
  select * into r from players_together('00000000-0000-0000-0000-0000000c5601', '250243bc-d120-47e2-bd60-52ca6f3a1619', 'csgo');
  if r.against_matches <> 1 or r.a_wins <> 1 then raise exception '2: players_together csgo'; end if;
  select * into r from players_together('00000000-0000-0000-0000-0000000c5601', '250243bc-d120-47e2-bd60-52ca6f3a1619');
  if r.against_matches <> 0 then raise exception '2: players_together v34 cuenta CS:GO'; end if;
  raise notice '2 ok: CS:GO va aparte (estadísticas, ranking, mapas, partidas, búsqueda, comparador)';

  -- 3. La temporada en vivo, por juego.
  select count(*) into n from season_live_standings where game = 'csgo';
  if n <> 2 then raise exception '3: tabla en vivo csgo: % filas', n; end if;
  if (select count(*) from season_live_standings where game = 'v34') <> (select count(*) from season_live_standings) - 2 then
    raise exception '3: tabla en vivo v34'; end if;
  if (select count(*) from season_standings_search where game = 'csgo') <> 2 then raise exception '3: season_standings_search csgo'; end if;
  if (select count(*) from season_standings_list) <> a.standings + 2 then raise exception '3: season_standings_list'; end if;
  raise notice '3 ok: la tabla en vivo es por juego';

  -- 4. Tarjetas, widget y cola.
  if (widget_player('00000000-0000-0000-0000-0000000c5601', 'all', null, 'csgo')->>'elo')::int <> 1025 then raise exception '4: widget csgo'; end if;
  if (widget_player('00000000-0000-0000-0000-0000000c5601', 'all', null, 'csgo')->'period'->>'kills')::int <> 25 then raise exception '4: widget csgo kills'; end if;
  if (player_card('00000000-0000-0000-0000-0000000c5601', null, 'csgo')->>'matches')::int <> 1 then raise exception '4: player_card csgo'; end if;
  if (player_card('00000000-0000-0000-0000-0000000c5601')->>'matches')::int <> 0 then raise exception '4: player_card v34 cuenta CS:GO'; end if;
  if (mm_player_card('00000000-0000-0000-0000-0000000c5601', null, null, 'csgo')->>'elo')::int <> 1025 then raise exception '4: mm_player_card csgo'; end if;
  if jsonb_array_length(mm_player_card('00000000-0000-0000-0000-0000000c5601', null)->'form') <> 0 then raise exception '4: mm_player_card v34 con forma de CS:GO'; end if;
  if mm_player_elo_game('250243bc-d120-47e2-bd60-52ca6f3a1619', 'csgo') <> 975 then raise exception '4: mm_player_elo_game'; end if;
  raise notice '4 ok: widget, tarjeta y cola con el ELO del juego';
end $$;

-- 5. Medallas: una de CS:GO y otra de v34 con la misma condición.
insert into medal_definitions (key, template, scope, title, description, design, metric, aggregation, filters, target, status,
                               activated_at, game)
values ('prueba184_kills_csgo', 'medalla', 'player', 'Prueba CS:GO', 'Prueba', '{}', 'kills', 'total', '{}', 20, 'active', now(), 'csgo'),
       ('prueba184_kills_v34', 'medalla', 'player', 'Prueba v34', 'Prueba', '{}', 'kills', 'total', '{}', 100000, 'active', now(), 'v34');

do $$
declare n int; v_id uuid;
begin
  select id into v_id from medal_definitions where key = 'prueba184_kills_csgo';
  n := medals_award(array['00000000-0000-0000-0000-0000000c5601'::uuid, '250243bc-d120-47e2-bd60-52ca6f3a1619'::uuid], array[v_id]);
  if n <> 1 then raise exception '5: medalla csgo: % otorgadas (esperaba 1)', n; end if;
  if (select game from player_medals where definition_id = v_id) <> 'csgo' then raise exception '5: player_medals.game'; end if;
  if (select value from medal_progress('250243bc-d120-47e2-bd60-52ca6f3a1619') where definition_id = v_id) <> 10 then
    raise exception '5: medal_progress csgo'; end if;
  if (select value from medal_progress('00000000-0000-0000-0000-0000000c5601')
       where definition_id = (select id from medal_definitions where key = 'prueba184_kills_v34')) <> 0 then
    raise exception '5: la medalla de v34 cuenta kills de CS:GO'; end if;
  -- Una de temporada queda sin juego.
  if exists (select 1 from medal_definitions where aggregation = 'season_rank' and game is not null) then raise exception '5: temporada con juego'; end if;
  begin
    update medal_definitions set game = 'v34' where id = v_id;
    raise exception '5: se pudo cambiar el juego de una medalla activa';
  exception when raise_exception then
    if sqlerrm like '5:%' then raise; end if;
  end;
  raise notice '5 ok: las medallas de logros cuentan solo su juego';
end $$;

-- 6. Cierre de la temporada: tabla, medallas, reinicio y resúmenes de cada juego.
update seasons set min_matches = 1 where status = 'active';
do $$
declare v jsonb; s uuid; n int;
begin
  select id into s from seasons where status = 'active';
  v := season_close_run(s, null);
  if (select count(*) from season_standings where season_id = s and game = 'csgo') <> 2 then raise exception '6: tabla csgo'; end if;
  if (select rank from season_standings where season_id = s and game = 'csgo' and player_id = '00000000-0000-0000-0000-0000000c5601') <> 1 then
    raise exception '6: puesto csgo'; end if;
  if (select count(*) from season_standings where season_id = s and game = 'v34') = 0 then raise exception '6: tabla v34 vacía'; end if;
  select count(*) into n from player_medals where season_id = s and game = 'csgo';
  if n <> 2 then raise exception '6: medallas de temporada csgo: %', n; end if;
  if not exists (select 1 from player_medals where season_id = s and game = 'csgo' and title like '% · CS:GO · #1') then
    raise exception '6: título de la medalla de CS:GO'; end if;
  if (select champion_id from season_list_by_game where id = s and game = 'csgo') <> '00000000-0000-0000-0000-0000000c5601' then
    raise exception '6: campeón csgo'; end if;
  if (select champion_id from season_list where id = s) = '00000000-0000-0000-0000-0000000c5601' then raise exception '6: campeón v34'; end if;
  if (select count(*) from season_recaps where season_id = s and game = 'csgo') <> 2 then raise exception '6: recaps csgo'; end if;
  if (select (data->'mixes'->>'matches')::int from season_recaps where season_id = s and game = 'csgo' and player_id = '00000000-0000-0000-0000-0000000c5601') <> 1 then
    raise exception '6: recap csgo'; end if;
  if (select (data->'games'->>'mixes')::int from season_summaries where season_id = s and game = 'csgo') <> 1 then raise exception '6: resumen csgo'; end if;
  if (select (data->'games'->>'mixes')::int from season_summaries where season_id = s and game = 'v34') = 0 then raise exception '6: resumen v34'; end if;
  if (select count(*) from player_season_list where season_id = s and game = 'csgo') <> 2 then raise exception '6: player_season_list'; end if;
  if (select players from player_season_list where season_id = s and game = 'csgo' limit 1) <> 2 then raise exception '6: players por juego'; end if;
  -- El reinicio también baja el ELO de CS:GO (al piso o al porcentaje, según la configuración).
  raise notice '6 ok: cierre % | ELO csgo después: %', v, (select elo from player_elo where steam_id = 'csgo:76561197960265728');
end $$;

rollback;
