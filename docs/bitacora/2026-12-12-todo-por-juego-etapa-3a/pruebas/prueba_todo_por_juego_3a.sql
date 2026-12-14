-- Prueba del replanteo 185 (etapa 3a: torneos, draft, PCW, Resultados y mapas por juego).
-- Corre en una copia de la base con el 185 aplicado. Todo dentro de una transacción que se deshace: no deja nada.
-- Arma dos equipos de CS:GO, un torneo 2v2 de CS:GO, una PCW de CS:GO y un draft de CS:GO, y comprueba que v34 no cambia.

begin;
set local client_min_messages = notice;

-- Como admin (daniloev): event_register, create_pcw_post y las demás piden sesión.
select set_config('request.jwt.claims', '{"sub":"186c2d21-9fdb-4d09-9ffc-5fc5c7c0ed37","role":"authenticated"}', true);

create temp table antes as
  select (select count(*) from map_pool where game = 'v34') as mapas_v34, (select count(*) from event_list) as torneos,
         (select count(*) from pcw_post_list) as pcw, (select count(*) from matches) as partidas,
         (select md5(string_agg(e::text, '' order by e.id)) from (select id, name, status, champion_id, teams from event_list) e) as eventos_md5,
         (select md5(string_agg(p::text, '' order by p.name)) from (select name, versions, position, active, mixes, veto_default, image_url
                                                                       from map_pool where game = 'v34') p) as mapas_md5;

-- Fichas de prueba (con SteamID) y dos equipos oficiales de CS:GO, más uno de v34.
create temp table f as select * from (values
  ('a1', 'ec72e6aa-f83c-4f0d-9983-66f6b172392e'::uuid), ('a2', 'bcc2eb62-8866-47be-b617-58bb0bdfb8de'::uuid),
  ('a3', '76bab549-0195-4269-9589-7d878fd48151'::uuid), ('a4', '6cbbbfef-2171-454c-9467-bac157621340'::uuid),
  ('b1', 'bbfc0213-18af-4629-b4ed-2c8b8dcc6638'::uuid), ('b2', 'cadc32cc-8036-4a36-af85-803f7769f6a4'::uuid),
  ('b3', 'd37e89e5-8c3e-4ec8-a462-a2415668b457'::uuid), ('b4', '802d3e22-5048-449e-835f-6db0c9229843'::uuid)) x(k, id);

insert into teams (id, name, tag, kind, game, captain_id, owner_id, founded_at) values
  ('185e0000-0000-4000-8000-00000000000a', 'Prueba185 Alfa', 'P185A', 'official', 'csgo', '186c2d21-9fdb-4d09-9ffc-5fc5c7c0ed37', '186c2d21-9fdb-4d09-9ffc-5fc5c7c0ed37', now()),
  ('185e0000-0000-4000-8000-00000000000b', 'Prueba185 Beta', 'P185B', 'official', 'csgo', null, null, now()),
  ('185e0000-0000-4000-8000-00000000000c', 'Prueba185 Vieja', 'P185V', 'official', 'v34', '0114c44f-74f4-44ba-814c-95333b874908', '0114c44f-74f4-44ba-814c-95333b874908', now());
insert into team_members (team_id, player_id, joined_at)
select '185e0000-0000-4000-8000-00000000000a'::uuid, id, now() from f where k in ('a1', 'a2', 'a3', 'a4')
union all select '185e0000-0000-4000-8000-00000000000b', id, now() from f where k in ('b1', 'b2', 'b3', 'b4')
union all select '185e0000-0000-4000-8000-00000000000c', id, now() from f where k in ('a3', 'a4');

-- ELO de CS:GO de los de Alfa (más alto) y de Beta, para la siembra.
insert into player_elo (steam_id, elo, peak_elo, matches)
select 'csgo:' || p.steam_id, case when f.k like 'a%' then 2000 else 1000 end, 2000, 1 from f join players p on p.id = f.id
on conflict (steam_id) do update set elo = excluded.elo;

do $$
declare a antes%rowtype; ev uuid; n int; r record; mid uuid; post uuid; ofr uuid; tok text := 'token-prueba-185';
begin
  select * into a from antes;

  -- 1. Mapas: un catálogo por juego.
  if (select count(*) from map_pool where game = 'csgo') <> 7 then raise exception '1: mapas de CS:GO'; end if;
  if exists (select 1 from mm_mode_maps x join game_modes g on g.code = x.mode where x.game <> g.game) then
    raise exception '1: mm_mode_maps con el juego mal'; end if;
  perform map_pool_check(array['de_mirage', 'de_vertigo'], null, 2, 'csgo');
  begin
    perform map_pool_check(array['de_dust2_ob', 'de_mirage'], null, 2, 'csgo');
    raise exception '1: un mapa de v34 pasó en CS:GO';
  exception when others then
    if sqlerrm not like 'El mapa de_dust2_ob no es de CS:GO%' then raise; end if;
  end;
  begin
    perform map_pool_check(array['de_vertigo', 'de_dust2_ob'], null, 2, 'v34');
    raise exception '1: de_vertigo sigue en v34';
  exception when others then
    if sqlerrm not like 'El mapa de_vertigo no es de CS:S v34%' then raise; end if;
  end;
  if (select count(*) from map_pool where game = 'v34') <> a.mapas_v34 then raise exception '1: el catálogo de v34 cambió'; end if;
  raise notice '1 ok: mapas por juego';

  -- 2. Torneo de CS:GO: el juego sale del modo; solo equipos de CS:GO.
  insert into events (name, game_mode, template, config, subs_max) values ('Prueba 185', 'csgo_2v2', 'single', '{}', 0) returning id into ev;
  if event_game(ev) <> 'csgo' then raise exception '2: el torneo no es de CS:GO'; end if;
  if (select game from event_list where id = ev) <> 'csgo' then raise exception '2: event_list.game'; end if;
  perform event_register(ev, '185e0000-0000-4000-8000-00000000000a', (select array_agg(id) from f where k in ('a1', 'a2')), '{}');
  perform event_register(ev, '185e0000-0000-4000-8000-00000000000b', (select array_agg(id) from f where k in ('b1', 'b2')), '{}');
  begin
    perform event_register(ev, '185e0000-0000-4000-8000-00000000000c', (select array_agg(id) from f where k in ('a3', 'a4')), '{}');
    raise exception '2: se inscribió un equipo de v34';
  exception when others then
    if sqlerrm not like 'Ese equipo es de otro juego: el torneo es de CS:GO%' then raise; end if;
  end;
  begin
    update events set game_mode = '2v2' where id = ev;
    raise exception '2: el torneo cambió de juego con equipos inscritos';
  exception when others then
    if sqlerrm not like 'Con equipos inscritos el torneo no cambia de juego%' then raise; end if;
  end;
  if (event_seed_ranking(ev))[1] <> '185e0000-0000-4000-8000-00000000000a' then raise exception '2: la siembra no usa el ELO de CS:GO'; end if;
  begin
    update events set map_pool = array['de_dust2_ob', 'de_mirage', 'de_inferno', 'de_nuke', 'de_vertigo'] where id = ev;
    raise exception '2: un torneo de CS:GO aceptó un mapa de v34';
  exception when others then
    if sqlerrm not like 'El mapa de_dust2_ob no es de CS:GO%' then raise; end if;
  end;
  perform set_config('v34.engine', '1', true);
  perform event_generate(ev);
  perform set_config('v34.engine', '', true);
  if not exists (select 1 from matches where event_id = ev) then raise exception '2: el fixture no se generó'; end if;
  if exists (select 1 from matches where event_id = ev and game <> 'csgo') then raise exception '2: partidas del torneo que no son de CS:GO'; end if;
  select id into mid from matches where event_id = ev and team1 is not null and team2 is not null limit 1;
  if exists (select 1 from match_map_pool(mid) where game <> 'csgo') or (select count(*) from match_map_pool(mid)) <> 7 then
    raise exception '2: el pool del veto no es el de CS:GO'; end if;
  if (select count(*) from team_eligible_modes('185e0000-0000-4000-8000-00000000000a') where code not like 'csgo%') > 0 then
    raise exception '2: modos de v34 para un equipo de CS:GO'; end if;
  raise notice '2 ok: torneo de CS:GO (% partidas)', (select count(*) from matches where event_id = ev);

  -- 3. Servidor: !match solo en un servidor del juego; la reserva busca uno del juego.
  update game_servers set token_hash = encode(sha256(convert_to(tok || g.id::text, 'UTF8')), 'hex')
    from (select id from game_servers where id in ('03cd457d-32b9-4961-91ba-45b382009e9b', '96bb5060-a639-483a-94ef-f15135c57b1b')) g
   where game_servers.id = g.id;
  if csstv_match_lookup(tok || '96bb5060-a639-483a-94ef-f15135c57b1b', (select link_code from matches where id = mid))
     not like '%error=Esa partida es de CS:GO: vincúlala en un servidor de ese juego%' then
    raise exception '3: un servidor de v34 vinculó una partida de CS:GO: %',
      csstv_match_lookup(tok || '96bb5060-a639-483a-94ef-f15135c57b1b', (select link_code from matches where id = mid)); end if;
  if csstv_match_lookup(tok || '03cd457d-32b9-4961-91ba-45b382009e9b', (select link_code from matches where id = mid)) not like 'ok=1%' then
    raise exception '3: el servidor de CS:GO no vinculó: %',
      csstv_match_lookup(tok || '03cd457d-32b9-4961-91ba-45b382009e9b', (select link_code from matches where id = mid)); end if;
  update game_servers set pcw_enabled = true where id in ('03cd457d-32b9-4961-91ba-45b382009e9b', '96bb5060-a639-483a-94ef-f15135c57b1b');
  insert into mm_server_state (server_id, last_poll_at) values ('03cd457d-32b9-4961-91ba-45b382009e9b', now()), ('96bb5060-a639-483a-94ef-f15135c57b1b', now())
  on conflict (server_id) do update set last_poll_at = now(), unavailable_until = null;
  insert into match_bookings (match_id, kind, status, wait_minutes) values (mid, 'official', 'queued', 15);
  if not booking_assign((select id from match_bookings where match_id = mid)) then raise exception '3: no asignó servidor'; end if;
  if (select server_id from match_bookings where match_id = mid) <> '03cd457d-32b9-4961-91ba-45b382009e9b' then
    raise exception '3: la reserva tomó un servidor de otro juego'; end if;
  raise notice '3 ok: servidores del juego';

  -- 4. PCW de CS:GO.
  post := create_pcw_post('Alfa', 1, null, now() + interval '1 hour', null, (select array_agg(id) from f where k like 'a%'), '{}',
                          '185e0000-0000-4000-8000-00000000000a', null);
  if (select game from pcw_post_list where id = post) <> 'csgo' then raise exception '4: la PCW no es de CS:GO'; end if;
  if (pcw_my_context('csgo') -> 'team' ->> 'id') <> '185e0000-0000-4000-8000-00000000000a' then raise exception '4: pcw_my_context csgo'; end if;
  if (pcw_my_context('v34') -> 'team' ->> 'id') = '185e0000-0000-4000-8000-00000000000a' then raise exception '4: pcw_my_context v34 da el de CS:GO'; end if;
  if ((pcw_my_context('csgo') -> 'plantel') is null) and ((pcw_my_context('csgo') -> 'team' -> 'plantel' -> 0 ->> 'elo')::int) <> 2000 then
    raise exception '4: el plantel no trae el ELO de CS:GO'; end if;
  -- Las ofertas las manda otra cuenta (csgo_sinvip, capitana del equipo de v34).
  perform set_config('request.jwt.claims', '{"sub":"0114c44f-74f4-44ba-814c-95333b874908","role":"authenticated"}', true);
  begin
    perform pcw_offer_send(post, 'Vieja', (select array_agg(id) from f where k like 'b%'), '{}', '185e0000-0000-4000-8000-00000000000c');
    raise exception '4: un equipo de v34 le ofreció a una PCW de CS:GO';
  exception when others then
    if sqlerrm not like 'Ese equipo es de otro juego%' then raise; end if;
  end;
  ofr := pcw_offer_send(post, 'Beta', (select array_agg(id) from f where k like 'b%'), '{}', null);
  perform set_config('request.jwt.claims', '{"sub":"186c2d21-9fdb-4d09-9ffc-5fc5c7c0ed37","role":"authenticated"}', true);
  mid := pcw_offer_choose(ofr);
  if (select game from matches where id = mid) <> 'csgo' then raise exception '4: la partida de la PCW no es de CS:GO'; end if;
  if exists (select 1 from match_map_pool(mid) where game <> 'csgo') then raise exception '4: el pool de la PCW no es el de CS:GO'; end if;
  raise notice '4 ok: PCW de CS:GO';

  -- 5. Draft: baneos, pozo y equipos del juego del torneo.
  insert into bans (player_id, reason, game, created_by, source) values ((select id from f where k = 'a1'), 'prueba 185', 'csgo', '186c2d21-9fdb-4d09-9ffc-5fc5c7c0ed37', 'web');
  if not draft_banned((select id from f where k = 'a1'), 'csgo') or draft_banned((select id from f where k = 'a1'), 'v34') then
    raise exception '5: draft_banned no es por juego'; end if;
  insert into events (name, game_mode, template, config, subs_max, team_source) values ('Draft 185', 'csgo_2v2', 'single', '{}', 0, 'draft')
  returning id into ev;
  insert into event_drafts (event_id, signup_closes_at) values (ev, now() + interval '1 day');
  insert into event_draft_entries (event_id, player_id, status) select ev, id, 'accepted' from f where k in ('a2', 'b1');
  if (select count(*) from draft_scores(ev)) <> 2 then raise exception '5: draft_scores repite jugadores'; end if;
  if exists (select 1 from draft_scores(ev) where mixes > 0) then raise exception '5: el pozo cuenta mixes de otro juego'; end if;
  if (select count(*) from draft_eligible('csgo')) <> (select count(distinct player_id) from draft_eligible('csgo')) then
    raise exception '5: draft_eligible repite'; end if;
  if (select count(*) from draft_eligible('v34')) <> (select count(*) from season_live_standings s join players p on p.id = s.player_id
       where s.game = 'v34' and s.eligible and p.user_id is not null and not draft_banned(s.player_id, 'v34')) then
    raise exception '5: draft_eligible v34'; end if;
  raise notice '5 ok: draft del juego del torneo';

  -- 6. v34 no cambia.
  if (select md5(string_agg(e::text, '' order by e.id)) from (select id, name, status, champion_id, teams from event_list
       where game = 'v34') e) <> a.eventos_md5 then raise exception '6: los torneos de v34 cambiaron'; end if;
  if (select md5(string_agg(p::text, '' order by p.name)) from (select name, versions, position, active, mixes, veto_default, image_url
       from map_pool where game = 'v34') p) <> a.mapas_md5 then raise exception '6: los mapas de v34 cambiaron'; end if;
  if exists (select 1 from event_list where game <> 'v34' and id not in (select id from events where name in ('Prueba 185', 'Draft 185'))) then
    raise exception '6: torneos viejos que no son de v34'; end if;
  if exists (select 1 from matches where game <> 'v34' and kind <> 'mix' and id <> mid and coalesce(event_id::text, '') not in (select id::text from events where name in ('Prueba 185', 'Draft 185'))) then
    raise exception '6: partidas viejas de torneo o PCW que no son de v34'; end if;
  raise notice '6 ok: v34 sin cambios';

  -- 7. Arreglos de la QA.
  -- La partida de un torneo de CS:GO no acepta un servidor de v34 y no deja de ser de CS:GO.
  select id into mid from matches where event_id = (select id from events where name = 'Prueba 185') and team1 is not null and team2 is not null limit 1;
  begin
    update matches set server_id = '96bb5060-a639-483a-94ef-f15135c57b1b' where id = mid;
    raise exception '7: una partida de CS:GO aceptó un servidor de v34';
  exception when others then
    if sqlerrm not like 'Ese servidor es de CS:S v34: la partida es de CS:GO%' then raise; end if;
  end;
  update matches set server_id = null where id = mid;
  if (select game from matches where id = mid) <> 'csgo' then raise exception '7: sin servidor dejó de ser de CS:GO'; end if;
  update matches set server_id = '03cd457d-32b9-4961-91ba-45b382009e9b' where id = mid;
  if (select game from matches where id = mid) <> 'csgo' then raise exception '7: con el servidor de CS:GO no es de CS:GO'; end if;
  if (select game from game_servers_public where id = '03cd457d-32b9-4961-91ba-45b382009e9b') <> 'csgo' then
    raise exception '7: game_servers_public sin el juego'; end if;
  -- El pool que llega con el cambio de modo se valida contra el juego nuevo y se guarda; sin pool, se vacía.
  insert into events (name, game_mode, template, config, subs_max, map_pool) values ('Pool 185', 'csgo_5v5', 'single', '{}', 0,
    array['de_mirage', 'de_inferno', 'de_nuke']) returning id into ev;
  begin
    update events set game_mode = '5v5', map_pool = array['de_ancient', 'de_anubis', 'de_vertigo'] where id = ev;
    raise exception '7: un torneo pasado a v34 aceptó mapas de CS:GO';
  exception when others then
    if sqlerrm not like 'El mapa de_ancient no es de CS:S v34%' then raise; end if;
  end;
  update events set game_mode = '5v5', map_pool = array['de_dust2_ob', 'de_inferno', 'de_cache'] where id = ev;
  if (select map_pool from events where id = ev) is distinct from array['de_dust2_ob', 'de_inferno', 'de_cache'] then
    raise exception '7: el pool que llegó con el cambio de modo se perdió'; end if;
  update events set game_mode = 'csgo_5v5' where id = ev;
  if (select map_pool from events where id = ev) is not null then raise exception '7: el pool de v34 quedó en un torneo de CS:GO'; end if;
  -- Los equipos parecidos, del juego del torneo.
  if not exists (select 1 from historic_team_similar('Prueba185', 'csgo') where team_id = '185e0000-0000-4000-8000-00000000000a')
     or exists (select 1 from historic_team_similar('Prueba185', 'csgo') where team_id = '185e0000-0000-4000-8000-00000000000c')
     or not exists (select 1 from historic_team_similar('Prueba185', 'v34') where team_id = '185e0000-0000-4000-8000-00000000000c') then
    raise exception '7: historic_team_similar no es por juego'; end if;
  -- El rating de la sala, del juego.
  select count(*) into n from player_recent_rating(array(select player_id from match_player_stats s join matches m on m.id = s.match_id
    where m.status = 'finished' and m.game = 'v34' and s.player_id is not null order by m.played_at desc nulls last limit 200), 365, 'v34');
  if n = 0 then raise exception '7: player_recent_rating v34 vacío'; end if;
  if exists (select 1 from player_recent_rating(array(select player_id from match_player_stats s join matches m on m.id = s.match_id
    where m.status = 'finished' and m.game = 'v34' and s.player_id is not null order by m.played_at desc nulls last limit 200), 365, 'csgo')) then
    raise exception '7: player_recent_rating de CS:GO trae partidas de v34'; end if;
  -- El error de inscripción, con el nombre del modo.
  insert into events (name, game_mode, template, config, subs_max) values ('Insc 185', 'csgo_2v2', 'single', '{}', 0) returning id into ev;
  begin
    perform event_register(ev, '185e0000-0000-4000-8000-00000000000b', (select array_agg(id) from f where k = 'b3'), '{}');
    raise exception '7: se inscribió con un jugador';
  exception when others then
    if sqlerrm not like 'Cada equipo inscribe 2 jugadores activos (modo 2 vs 2)%' then raise; end if;
  end;
  raise notice '7 ok: arreglos de la QA';
end $$;

rollback;
