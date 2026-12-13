-- Prueba del replanteo 186 (etapa 3b: ajustes del ELO, balance, nivel, tierlists, clips y Administración por juego).
-- Corre en una copia de la base con el 186 aplicado. Todo dentro de una transacción que se deshace: no deja nada.

begin;
set local client_min_messages = notice;

-- Como admin (daniloev): los ajustes, las listas de Administración y las tierlists piden sesión.
select set_config('request.jwt.claims', '{"sub":"186c2d21-9fdb-4d09-9ffc-5fc5c7c0ed37","role":"authenticated"}', true);

create temp table antes as
  select (select count(*) from elo_adjustments) as ajustes,
         (select md5(string_agg(e::text, '' order by e.steam_id)) from player_elo e where e.steam_id !~ ':') as elo_v34,
         (select md5(string_agg(t::text, '' order by t.id)) from (select id, name, kind, featured from tierlists) t) as tierlists_md5,
         (select count(*) from tierlists) as tierlists;

create temp table f as select * from (values
  ('a1', 'ec72e6aa-f83c-4f0d-9983-66f6b172392e'::uuid), ('a2', 'bcc2eb62-8866-47be-b617-58bb0bdfb8de'::uuid)) x(k, id);

-- a1 con ELO de CS:GO (1800, nivel 8); a2 sin ELO de CS:GO.
insert into player_elo (steam_id, elo, peak_elo, matches)
select 'csgo:' || p.steam_id, 1800, 1800, 3 from players p where p.id = (select id from f where k = 'a1')
on conflict (steam_id) do update set elo = excluded.elo, matches = excluded.matches;
delete from player_elo where steam_id = 'csgo:' || (select steam_id from players where id = (select id from f where k = 'a2'));

-- Un equipo de CS:GO y uno de v34, para las tierlists.
insert into teams (id, name, tag, kind, game, captain_id, owner_id, founded_at) values
  ('186e0000-0000-4000-8000-00000000000a', 'Prueba186 Alfa', 'P186A', 'official', 'csgo', null, null, now()),
  ('186e0000-0000-4000-8000-00000000000c', 'Prueba186 Vieja', 'P186V', 'official', 'v34', null, null, now());

do $$
declare a antes%rowtype; a1 uuid; a2 uuid; s1 text; s2 text; r record; v int; adj bigint; tl uuid; tl34 uuid; j jsonb;
        mid uuid; tok text := 'token-prueba-186';
begin
  select * into a from antes;
  select id into a1 from f where k = 'a1'; select id into a2 from f where k = 'a2';
  select steam_id into s1 from players where id = a1; select steam_id into s2 from players where id = a2;

  -- 1. Ajustes a mano del ELO: el del juego elegido.
  select * into r from elo_adjust_players(array[a1], 50, null, 'Prueba 186', 'csgo');
  if r.elo_before <> 1800 or r.elo_after <> 1850 then raise exception '1: ajuste de CS:GO % → %', r.elo_before, r.elo_after; end if;
  adj := r.adjustment_id;
  if (select steam_id from elo_adjustments where id = adj) <> 'csgo:' || s1 then raise exception '1: la clave del ajuste'; end if;
  if (select md5(string_agg(e::text, '' order by e.steam_id)) from player_elo e where e.steam_id !~ ':') <> a.elo_v34 then
    raise exception '1: el ajuste de CS:GO tocó v34'; end if;
  select * into r from admin_elo_adjustment_list where id = adj;
  if r.game <> 'csgo' or r.steam_id <> s1 or r.player_id <> a1 then raise exception '1: admin_elo_adjustment_list %', row_to_json(r); end if;
  if (select game from player_elo_adjustment_list where id = adj) is distinct from 'csgo' then raise exception '1: player_elo_adjustment_list'; end if;
  if (select count(*) from admin_elo_adjustment_list where game = 'v34') <> a.ajustes then raise exception '1: ajustes de v34'; end if;
  if not exists (select 1 from notifications where type = 'elo_adjusted' and data->>'game' = 'csgo' and created_at >= now()) then
    raise exception '1: el aviso no dice el juego'; end if;
  -- El recálculo de CS:GO lo vuelve a aplicar (sin mixes: el ELO inicial más el ajuste).
  perform set_config('cml.elo_game', 'csgo', true);
  perform elo_recompute_player_base(s1);
  perform set_config('cml.elo_game', '', true);
  select elo into v from player_elo where steam_id = 'csgo:' || s1;
  if v <> (select start_elo from elo_config where id = 1) + 50 then raise exception '1: recálculo de CS:GO dio %', v; end if;
  -- Fijar el ELO de v34 sigue igual.
  select * into r from elo_adjust_players(array[a2], null, 1234, 'Prueba 186 v34');
  if r.elo_after <> 1234 or (select elo from player_elo where steam_id = s2) <> 1234 then raise exception '1: fijar en v34'; end if;
  if exists (select 1 from player_elo where steam_id = 'csgo:' || s2) then raise exception '1: fijar en v34 tocó CS:GO'; end if;
  -- (QA) Deshacer el único ajuste de CS:GO de alguien sin partidas de CS:GO lo deja sin ELO de CS:GO.
  select * into r from elo_adjust_players(array[a2], 225, null, 'Prueba 186 deshacer', 'csgo');
  if not exists (select 1 from player_elo where steam_id = 'csgo:' || s2) then raise exception '1: el ajuste no creó el ELO de CS:GO'; end if;
  perform elo_remove_adjustment(r.adjustment_id);
  if exists (select 1 from player_elo where steam_id = 'csgo:' || s2) then raise exception '1: deshacer dejó ELO de CS:GO'; end if;
  if (select elo from player_elo where steam_id = s2) <> 1234 then raise exception '1: deshacer en CS:GO tocó v34'; end if;
  raise notice '1 ok';

  -- 2. Balance del matchmaking: el ajuste del juego del modo.
  update mm_config set balance_rating = false;
  perform mm_balance_override_set(a1, 100, 'Prueba 186', 'prueba', 30, 'csgo');
  if (mm_balance_elos(array[a1], array[1000], 'csgo'))[1] <> 1100 then raise exception '2: balance de CS:GO'; end if;
  if mm_balance_elos(array[a1], array[1000], 'v34') is not null then raise exception '2: el ajuste de CS:GO pesó en v34'; end if;
  if mm_balance_elos(array[a1], array[1000]) is not null then raise exception '2: sin juego, v34'; end if;
  perform mm_balance_override_set(a1, -40, 'Prueba 186 v34', 'prueba', 30);
  if (mm_balance_elos(array[a1], array[1000], 'v34'))[1] <> 960 then raise exception '2: balance de v34'; end if;
  if not mm_balance_override_clear(a1, 'Prueba 186', 'prueba', 'csgo') then raise exception '2: borrar el de CS:GO'; end if;
  if not exists (select 1 from mm_balance_overrides where player_id = a1 and game = 'v34') then raise exception '2: borró el de v34'; end if;
  if (select count(*) from mm_balance_override_log where player_id = a1 and game = 'csgo') <> 2 then raise exception '2: registro'; end if;
  raise notice '2 ok';

  -- 3. Nivel: el del juego (a1 quedó con el ELO del recálculo, v).
  if player_level_game(a1, 'csgo') <> elo_level(v) then raise exception '3: nivel de CS:GO'; end if;
  if player_level_game(a2, 'csgo') is not null then raise exception '3: sin ELO de CS:GO tiene nivel'; end if;
  if player_level_game(a2, 'v34') <> elo_level(mm_player_elo(a2)) then raise exception '3: nivel de v34'; end if;
  if exists (select 1 from jsonb_array_elements(staff_public()->'admins') x
              where (x->>'level')::int is distinct from elo_level(mm_player_elo((x->>'player_id')::uuid))) then
    raise exception '3: Quiénes somos en v34'; end if;
  if exists (select 1 from jsonb_array_elements(staff_public('csgo')->'admins') x
              where (x->>'level')::int is distinct from player_level_game((x->>'player_id')::uuid, 'csgo')) then
    raise exception '3: Quiénes somos en CS:GO'; end if;
  if (tierlist_author_json(a1, 'csgo')->>'level')::int <> elo_level(v) then raise exception '3: autor de tierlist'; end if;
  -- El muro: un comentario de a1 en el perfil de a2.
  insert into profile_comments (player_id, author, body) values (a2, (select user_id from players where id = a1), 'Prueba 186');
  if (select user_id from players where id = a1) is not null then
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    j := profile_wall(a2, null, 'csgo');
    if j->'items' is not null and jsonb_array_length(j->'items') > 0
       and ((j->'items'->0->'author'->>'level')::int is distinct from elo_level(v)) then
      raise exception '3: el muro en CS:GO: %', j->'items'->0->'author'; end if;
    perform set_config('request.jwt.claims', '{"sub":"186c2d21-9fdb-4d09-9ffc-5fc5c7c0ed37","role":"authenticated"}', true);
  end if;
  raise notice '3 ok';

  -- 4. Tierlists por juego.
  tl := tierlist_create('Prueba 186', 'teams', 'csgo');
  if (select game from tierlists where id = tl) <> 'csgo' then raise exception '4: juego de la tierlist'; end if;
  if exists (select 1 from tierlist_items i join teams t on t.id = i.ref_team where i.tierlist_id = tl and t.game <> 'csgo') then
    raise exception '4: el banco trae equipos de otro juego'; end if;
  begin
    perform tierlist_save(tl, jsonb_build_object('name', 'Prueba 186', 'tiers', '[{"label": "S", "items": []}]'::jsonb,
                                                 'bank', jsonb_build_array(jsonb_build_object('team', '186e0000-0000-4000-8000-00000000000c'))));
    raise exception '4: aceptó un equipo de v34';
  exception when others then
    if sqlerrm not like 'Uno de los equipos es de otro juego: esta tierlist es de CS:GO%' then raise; end if;
  end;
  perform tierlist_save(tl, jsonb_build_object('name', 'Prueba 186', 'tiers', '[{"label": "S", "items": []}]'::jsonb,
                                               'bank', jsonb_build_array(jsonb_build_object('team', '186e0000-0000-4000-8000-00000000000a'))));
  tl34 := tierlist_create('Prueba 186 v34', 'players');
  if (select game from tierlists where id = tl34) <> 'v34' then raise exception '4: sin juego, v34'; end if;
  perform tierlist_feature(tl34, true);
  perform tierlist_feature(tl, true);
  if not (select featured from tierlists where id = tl34) then raise exception '4: destacar en CS:GO quitó la de v34'; end if;
  j := tierlists_of((select player_id from tierlists where id = tl), 'csgo');
  if jsonb_array_length(j->'items') <> 1 or j->'items'->0->>'game' <> 'csgo' then raise exception '4: tierlists_of CS:GO %', j; end if;
  j := tierlist_get(tl);
  if j->>'game' <> 'csgo' then raise exception '4: tierlist_get sin juego'; end if;
  -- Un jugador de CS:GO: el banco sale del ranking de CS:GO.
  tl := tierlist_create('Prueba 186 jug', 'players', 'csgo');
  if exists (select 1 from tierlist_items i where i.tierlist_id = tl
              and not exists (select 1 from player_ranking_by_game rk where rk.id = i.ref_player and rk.game = 'csgo' and rk.elo is not null)) then
    raise exception '4: banco de jugadores de CS:GO'; end if;
  raise notice '4 ok';

  -- 5. Clips: un mix de CS:GO con demo; el renderizador no lo toma.
  insert into render_workers (name, token_hash) values ('Prueba 186', encode(sha256(convert_to(tok, 'UTF8')), 'hex'));
  insert into matches (kind, status, server_id, map, played_at, demo_status, tickrate, starts_at)
  values ('mix', 'live', '03cd457d-32b9-4961-91ba-45b382009e9b', 'de_mirage', now() - interval '2 years', 'uploaded', 128, now() - interval '2 years')
  returning id into mid;
  insert into match_clips (match_id, round, player_steamid, player_name, round_won, kill_ticks)
  values (mid, 3, s1, 'prueba', true, array[100, 200, 300, 400]);
  update matches set status = 'finished' where id = mid;
  if (select game from matches where id = mid) <> 'csgo' then raise exception '5: la partida no es de CS:GO'; end if;
  if not exists (select 1 from match_clip_list where match_id = mid and game = 'csgo') then raise exception '5: match_clip_list.game'; end if;
  update match_clips set video_status = 'skipped' where video_status is null and match_id <> mid;   -- que no haya otra de v34 en la cola
  j := clip_render_claim(tok);
  if j is not null then raise exception '5: el renderizador tomó %', j->'match'->>'id'; end if;
  if (select video_status from match_clips where match_id = mid) is not null then raise exception '5: la jugada de CS:GO cambió'; end if;
  -- (QA 2) El aviso de mix interrumpido dice el juego.
  insert into match_crashes (match_id, max_rounds, source) values (mid, 24, 'admin');
  if not exists (select 1 from notifications where type = 'admin_mix_review' and data->>'match_id' = mid::text and data->>'game' = 'csgo') then
    raise exception '5: el aviso de mix interrumpido no dice el juego'; end if;
  raise notice '5 ok';

  -- 6. Administración por juego.
  if exists (select 1 from jsonb_array_elements(mm_admin_lists('servers', null, 'csgo')) x
              where x->>'id' <> '03cd457d-32b9-4961-91ba-45b382009e9b') then raise exception '6: servidores de CS:GO'; end if;
  if jsonb_array_length(mm_admin_lists('servers', null, 'v34')) <> (select count(*) from game_servers where game = 'v34') then
    raise exception '6: servidores de v34'; end if;
  if jsonb_array_length(mm_admin_lists('servers')) <> (select count(*) from game_servers) then raise exception '6: sin juego, todos'; end if;
  if exists (select 1 from jsonb_array_elements(mm_admin_lists('stats', '3650', 'csgo')) x where mm_mode_game(x->>'mode') <> 'csgo') then
    raise exception '6: métricas de CS:GO'; end if;
  if jsonb_array_length(mm_admin_lists('stats', '3650', 'v34')) + jsonb_array_length(mm_admin_lists('stats', '3650', 'csgo'))
     <> jsonb_array_length(mm_admin_lists('stats', '3650')) then raise exception '6: métricas por juego no suman'; end if;
  if (select count(*) from mm_admin_accept_times(365, 'v34')) + (select count(*) from mm_admin_accept_times(365, 'csgo'))
     < (select count(*) from mm_admin_accept_times(365)) then raise exception '6: aceptaciones'; end if;
  if (select count(*) from admin_demo_list where game = 'csgo') <> (select count(*) from matches where game = 'csgo' and demo_status <> 'none') then
    raise exception '6: demos de CS:GO'; end if;
  if (select uploaded from admin_demo_summary_by_game where game = 'csgo') < 1 then raise exception '6: resumen de demos de CS:GO'; end if;
  if (select sum(pending + uploaded + missing + expired) from admin_demo_summary_by_game)
     <> (select pending + uploaded + missing + expired from admin_demo_summary) then raise exception '6: el resumen no suma'; end if;
  raise notice '6 ok';

  -- 7. v34 sin cambios: lo de antes sigue igual.
  delete from tierlists where name like 'Prueba 186%';
  if (select md5(string_agg(t::text, '' order by t.id)) from (select id, name, kind, featured from tierlists) t) <> a.tierlists_md5 then
    raise exception '7: tierlists de v34'; end if;
  if exists (select 1 from tierlists where game <> 'v34') then raise exception '7: tierlists de otro juego'; end if;
  raise notice '7 ok';
end $$;

rollback;
