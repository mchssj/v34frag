-- 184: partidas, ranking, perfil, temporadas y medallas por juego (docs/bitacora/2026-12-12-todo-por-juego-etapa-2,
-- Daniel 2026-12-12). Etapa 2 de 3. Va después del 183.
-- PROPUESTA: no aplicar en producción sin el visto bueno de Daniel.
--
--   partidas     match_list.game; match_search filtra por juego; mix_stats_by_game.
--   estadísticas player_stats, player_map_stats, player_clutches, player_overview, player_ranking, player_filters y
--                player_ranking_search tienen su versión *_by_game (con la columna game). Las de siempre siguen con las
--                mismas columnas y pasan a ser las de v34, para que la API y la web de hoy no se rompan.
--   temporadas  Una sola, con las mismas fechas (Daniel). season_standings, season_recaps y season_summaries llevan el
--                juego en la clave: al cerrar, cada juego arma su tabla, sus medallas, su reinicio de ELO y sus resúmenes.
--   medallas    Por juego (Daniel). medal_definitions.game (las de temporada, sin juego: las usan los dos) y
--                player_medals.game. Las de logros cuentan solo las partidas de su juego.
--   cola         Los grupos, los reemplazos y las tarjetas de la sala usan el ELO del juego.
--   widget       widget_player y player_card reciben el juego.
--
-- Respaldo de lo que cambia en replanteo184_respaldo, para la inversa (reversas/184_todo_por_juego_2.sql).

begin;

do $$ begin
  if to_regclass('public.replanteo184_respaldo') is not null then raise exception 'replanteo 184: ya se aplicó'; end if;
  if to_regclass('public.replanteo183_respaldo') is null then raise exception 'replanteo 184: falta el 183'; end if;
end $$;

-- ---------- respaldo y ayudantes (los mismos del 183) ----------

create table public.replanteo184_respaldo (
  orden int generated always as identity primary key, tipo text not null, firma text not null unique, nueva text,
  def text not null, acl aclitem[], opciones text[], comentario text);
alter table public.replanteo184_respaldo enable row level security;
revoke all on public.replanteo184_respaldo from public, anon, authenticated;

create or replace function pg_temp.poner_acl(kind text, obj text, acl aclitem[], v_owner oid) returns void language plpgsql as $$
declare r record;
begin
  execute format('revoke all on %s %s from public, anon, authenticated, service_role', kind, obj);
  if acl is null then
    if kind = 'function' then execute format('grant execute on function %s to public', obj); end if;
    return;
  end if;
  for r in select a.privilege_type, a.grantee from aclexplode(acl) a where a.grantee <> v_owner loop
    execute format('grant %s on %s %s to %s', r.privilege_type, kind, obj,
                   case when r.grantee = 0 then 'public' else quote_ident(r.grantee::regrole::text) end);
  end loop;
end $$;

create or replace function pg_temp.guardar(fn regprocedure) returns void language sql as $$
  insert into public.replanteo184_respaldo (tipo, firma, def, acl, comentario)
  select 'function', oid::regprocedure::text, pg_get_functiondef(oid), proacl, obj_description(oid, 'pg_proc') from pg_proc where oid = fn $$;

create or replace function pg_temp.cambiar(d text, fn text, cambios text[][]) returns text language plpgsql as $$
declare i int; a text; b text;
begin
  d := replace(d, E'\r', ''); -- en producción hay cuerpos con CRLF
  for i in 1 .. array_length(cambios, 1) loop
    a := replace(cambios[i][1], E'\r', ''); b := replace(cambios[i][2], E'\r', '');
    if position(a in d) = 0 then raise exception 'replanteo 184: en % no se encontró: %', fn, left(a, 120); end if;
    d := replace(d, a, b);
  end loop;
  return d;
end $$;

-- Cambia el cuerpo: misma firma, mismos permisos.
create or replace function pg_temp.reemplazar(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
begin
  perform pg_temp.guardar(fn);
  execute pg_temp.cambiar(pg_get_functiondef(fn), fn::text, cambios);
end $$;

-- Cambia también los argumentos: se borra y se crea, para que no queden dos versiones (PostgREST no sabría cuál llamar).
create or replace function pg_temp.cambiar_firma(fn regprocedure, cambios text[][]) returns void language plpgsql as $$
declare v_firma text := fn::text; v_name name := (select proname from pg_proc where oid = fn); d text; v_acl aclitem[]; v_nueva regprocedure; v_com text;
begin
  perform pg_temp.guardar(fn);
  d := pg_temp.cambiar(pg_get_functiondef(fn), v_firma, cambios);
  select proacl, obj_description(oid, 'pg_proc') into v_acl, v_com from pg_proc where oid = fn;
  execute 'drop function ' || v_firma;
  execute d;
  select oid into strict v_nueva from pg_proc where proname = v_name and pronamespace = 'public'::regnamespace;
  perform pg_temp.poner_acl('function', v_nueva::text, v_acl, (select proowner from pg_proc where oid = v_nueva));
  if v_com is not null then execute format('comment on function %s is %L', v_nueva, v_com); end if;
  update public.replanteo184_respaldo set nueva = v_nueva::text where firma = v_firma;
end $$;

-- Una vista nueva con los permisos de la de siempre (la API la lee con la clave pública).
create or replace function pg_temp.como(nueva text, vieja text) returns void language plpgsql as $$
begin
  perform pg_temp.poner_acl('table', 'public.' || nueva, (select relacl from pg_class where oid = ('public.' || vieja)::regclass),
                            (select relowner from pg_class where oid = ('public.' || nueva)::regclass));
end $$;

insert into public.replanteo184_respaldo (tipo, firma, def, acl, opciones, comentario)
select 'view', relname, pg_get_viewdef(oid), relacl, reloptions, obj_description(oid, 'pg_class')
  from pg_class where relnamespace = 'public'::regnamespace
   and relname in ('player_stats', 'player_map_stats', 'player_clutches', 'player_filters', 'match_list', 'mix_list',
                   'season_live_standings', 'season_standings_list', 'season_standings_search', 'player_season_list', 'season_list');

-- ---------- 1. Columnas ----------

alter table public.season_standings add column game text not null default 'v34' references public.games(code);
alter table public.season_standings drop constraint season_standings_pkey;
alter table public.season_standings add constraint season_standings_pkey primary key (season_id, game, player_id);
drop index public.season_standings_rank;
create index season_standings_rank on public.season_standings (season_id, game, rank);
comment on column public.season_standings.game is 'El juego de la tabla: cada juego tiene la suya en la misma temporada. Replanteo 184';

alter table public.season_recaps add column game text not null default 'v34' references public.games(code);
alter table public.season_recaps drop constraint season_recaps_pkey;
alter table public.season_recaps add constraint season_recaps_pkey primary key (season_id, game, player_id);
alter table public.season_summaries add column game text not null default 'v34' references public.games(code);
alter table public.season_summaries drop constraint season_summaries_pkey;
alter table public.season_summaries add constraint season_summaries_pkey primary key (season_id, game);

alter table public.medal_definitions add column game text default 'v34' references public.games(code);
update public.medal_definitions set game = null where aggregation = 'season_rank';
alter table public.medal_definitions add constraint medal_definitions_game check ((aggregation = 'season_rank') = (game is null));
comment on column public.medal_definitions.game is
  'El juego cuyas partidas cuentan. Las de temporada (season_rank), null: las usan todos los juegos. Replanteo 184';

alter table public.player_medals add column game text not null default 'v34' references public.games(code);
create index player_medals_game on public.player_medals (player_id, game);
comment on column public.player_medals.game is
  'El juego de la medalla: el de su definición, el de la tabla de la temporada o v34 (torneos). Replanteo 184';

-- Los juegos que tienen temporada: v34 y los que tienen algún servidor.
create function public.season_game_list() returns setof text language sql stable security definer set search_path = public as $$
  select g.code from games g where g.code = 'v34' or exists (select 1 from game_servers s where s.game = g.code) order by g.sort, g.code $$;
comment on function public.season_game_list() is 'Los juegos con tabla de temporada: v34 y los que tienen servidores. Replanteo 184';

-- ---------- 2. Estadísticas y ranking por juego ----------
-- Las *_by_game tienen la columna game. Las de siempre leen de ellas con game = 'v34', con las mismas columnas.

create view public.player_stats_by_game with (security_invoker = true) as
 SELECT s.player_id,
    m.game,
    (count(*))::integer AS maps,
    (COALESCE(sum(s.rounds), (0)::bigint))::integer AS rounds,
    (COALESCE(sum(s.kills), (0)::bigint))::integer AS kills,
    (COALESCE(sum(s.deaths), (0)::bigint))::integer AS deaths,
    (COALESCE(sum(s.assists), (0)::bigint))::integer AS assists,
    (COALESCE(sum(s.damage), (0)::bigint))::integer AS damage,
    csstv_rating((sum(s.kills))::numeric, (sum(s.deaths))::numeric, (sum(s.rounds))::numeric, (sum(s.k1))::numeric, (sum(s.k2))::numeric, (sum(s.k3))::numeric, (sum(s.k4))::numeric, (sum(s.k5))::numeric) AS rating,
    round(((sum(s.kills))::numeric / (GREATEST(sum(s.deaths), (1)::bigint))::numeric), 2) AS kd,
        CASE
            WHEN (sum(s.kills) > 0) THEN round((((sum(s.headshots))::numeric * 100.0) / (sum(s.kills))::numeric), 1)
            ELSE NULL::numeric
        END AS hs,
        CASE
            WHEN (sum(s.rounds) > 0) THEN round(((sum(s.damage))::numeric / (sum(s.rounds))::numeric), 1)
            ELSE NULL::numeric
        END AS adr,
    (count(*) FILTER (WHERE (m.winner_side = s.team)))::integer AS wins,
    (count(*) FILTER (WHERE ((m.winner_side IS NOT NULL) AND (m.winner_side <> s.team))))::integer AS losses,
    (COALESCE(sum(s.k2), (0)::bigint))::integer AS k2,
    (COALESCE(sum(s.k3), (0)::bigint))::integer AS k3,
    (COALESCE(sum(s.k4), (0)::bigint))::integer AS k4,
    (COALESCE(sum(s.k5), (0)::bigint))::integer AS k5,
    (COALESCE(sum(s.first_kills), (0)::bigint))::integer AS first_kills,
    (COALESCE(sum(s.first_deaths), (0)::bigint))::integer AS first_deaths,
    (COALESCE(sum(s.plants), (0)::bigint))::integer AS plants,
    (COALESCE(sum(s.defuses), (0)::bigint))::integer AS defuses
   FROM (match_player_stats s
     JOIN matches m ON ((m.id = s.match_id)))
  WHERE ((s.player_id IS NOT NULL) AND (m.status = 'finished'::text))
  GROUP BY s.player_id, m.game;
select pg_temp.como('player_stats_by_game', 'player_stats');

create or replace view public.player_stats with (security_invoker = true) as
 select player_id, maps, rounds, kills, deaths, assists, damage, rating, kd, hs, adr, wins, losses, k2, k3, k4, k5,
        first_kills, first_deaths, plants, defuses
   from public.player_stats_by_game where game = 'v34';

create view public.player_map_stats_by_game with (security_invoker = true) as
 SELECT s.player_id,
    m.game,
    m.map AS map_name,
    (count(*))::integer AS maps,
    csstv_rating((sum(s.kills))::numeric, (sum(s.deaths))::numeric, (sum(s.rounds))::numeric, (sum(s.k1))::numeric, (sum(s.k2))::numeric, (sum(s.k3))::numeric, (sum(s.k4))::numeric, (sum(s.k5))::numeric) AS rating,
    round(((sum(s.kills))::numeric / (GREATEST(sum(s.deaths), (1)::bigint))::numeric), 2) AS kd,
        CASE
            WHEN (sum(s.rounds) > 0) THEN round(((sum(s.damage))::numeric / (sum(s.rounds))::numeric), 1)
            ELSE NULL::numeric
        END AS adr,
    (count(*) FILTER (WHERE (m.winner_side = s.team)))::integer AS wins,
    (count(*) FILTER (WHERE ((m.winner_side IS NOT NULL) AND (m.winner_side <> s.team))))::integer AS losses
   FROM (match_player_stats s
     JOIN matches m ON ((m.id = s.match_id)))
  WHERE ((s.player_id IS NOT NULL) AND (m.status = 'finished'::text) AND (m.map IS NOT NULL))
  GROUP BY s.player_id, m.game, m.map;
select pg_temp.como('player_map_stats_by_game', 'player_map_stats');

create or replace view public.player_map_stats with (security_invoker = true) as
 select player_id, map_name, maps, rating, kd, adr, wins, losses from public.player_map_stats_by_game where game = 'v34';

create view public.player_clutches_by_game with (security_invoker = true) as
 SELECT steam_owner(mc.steam_id) AS player_id,
    m.game,
    mc.vs,
    (sum(mc.won))::integer AS won
   FROM (match_clutches mc
     JOIN matches m ON ((m.id = mc.match_id)))
  WHERE ((m.kind = 'mix'::text) AND (m.status = 'finished'::text) AND (steam_owner(mc.steam_id) IS NOT NULL))
  GROUP BY (steam_owner(mc.steam_id)), m.game, mc.vs;
select pg_temp.como('player_clutches_by_game', 'player_clutches');

create or replace view public.player_clutches with (security_invoker = true) as
 select player_id, vs, won from public.player_clutches_by_game where game = 'v34';

-- Una fila por jugador y juego: el ELO de ese juego (clave csgo:<SteamID>), sus estadísticas y sus equipos.
create view public.player_overview_by_game with (security_invoker = true) as
 SELECT p.id,
    g.code AS game,
    p.nick,
    (p.user_id IS NOT NULL) AS has_account,
    (p.steam_id IS NOT NULL) AS has_steam,
    COALESCE(p.photo_url, d.avatar_url) AS photo_url,
    p.privacy,
    e.elo,
    e.peak_elo,
    COALESCE(e.matches, 0) AS elo_matches,
    s.maps,
    s.rating,
    s.kd,
    s.wins,
    s.losses,
    COALESCE(( SELECT jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'tag', t.tag, 'game', t.game) ORDER BY (team_primary_order(tm.player_id, tm.team_id)), tm.joined_at NULLS FIRST, t.name) AS jsonb_agg
           FROM (team_members tm
             JOIN teams t ON ((t.id = tm.team_id)))
          WHERE ((tm.player_id = p.id) AND (tm.left_at IS NULL) AND (t.kind = 'official'::text) AND (t.game = g.code))), '[]'::jsonb) AS teams,
    search_norm(((p.nick || ' '::text) || COALESCE(( SELECT string_agg(((t.name || ' '::text) || COALESCE(t.tag, ''::text)), ' '::text) AS string_agg
           FROM (team_members tm
             JOIN teams t ON ((t.id = tm.team_id)))
          WHERE ((tm.player_id = p.id) AND (tm.left_at IS NULL) AND (t.kind = 'official'::text) AND (t.game = g.code))), ''::text))) AS search
   FROM ((((players p
     CROSS JOIN games g)
     LEFT JOIN player_elo e ON ((e.steam_id = CASE WHEN (g.code = 'v34'::text) THEN p.steam_id ELSE ((g.code || ':'::text) || p.steam_id) END)))
     LEFT JOIN player_stats_by_game s ON (((s.player_id = p.id) AND (s.game = g.code))))
     LEFT JOIN profile_details d ON ((d.user_id = p.user_id)));
select pg_temp.como('player_overview_by_game', 'player_overview');

create view public.player_ranking_by_game with (security_invoker = true) as
 SELECT o.id,
    o.game,
    o.nick,
    o.photo_url,
    o.elo,
    o.peak_elo,
    o.elo_matches,
    o.maps,
    o.rating,
    o.kd,
    o.wins,
    o.losses,
    o.teams,
    o.search,
    (rank() OVER (PARTITION BY o.game ORDER BY o.elo DESC))::integer AS "position",
    d.country,
    d.game_role
   FROM ((player_overview_by_game o
     JOIN players p ON ((p.id = o.id)))
     LEFT JOIN profile_details d ON ((d.user_id = p.user_id)))
  WHERE (o.elo IS NOT NULL);
select pg_temp.como('player_ranking_by_game', 'player_ranking');

create view public.player_filters_by_game with (security_invoker = true) as
 SELECT p.id AS player_id,
    g.code AS game,
    s.hs,
    d.country,
    (EXISTS ( SELECT 1
           FROM vip_public v
          WHERE (v.player_id = p.id))) AS vip,
    act.last_played_at,
    act.fav_map
   FROM ((((players p
     CROSS JOIN games g)
     LEFT JOIN player_stats_by_game s ON (((s.player_id = p.id) AND (s.game = g.code))))
     LEFT JOIN profile_details d ON ((d.user_id = p.user_id)))
     LEFT JOIN ( SELECT x.player_id,
            x.game,
            max(x.at) AS last_played_at,
            mode() WITHIN GROUP (ORDER BY x.map) FILTER (WHERE ((x.kind = 'mix'::text) AND (x.map IS NOT NULL))) AS fav_map
           FROM ( SELECT ps.player_id,
                    m.game,
                    m.kind,
                    COALESCE(m.played_at, m.starts_at) AS at,
                    regexp_replace(m.map, '^(de|cs)_'::text, ''::text) AS map
                   FROM (match_player_stats ps
                     JOIN matches m ON ((m.id = ps.match_id)))
                  WHERE ((ps.player_id IS NOT NULL) AND (m.status = 'finished'::text) AND (m.kind <> 'mm'::text))) x
          GROUP BY x.player_id, x.game) act ON (((act.player_id = p.id) AND (act.game = g.code))));
select pg_temp.como('player_filters_by_game', 'player_filters');

create or replace view public.player_filters with (security_invoker = true) as
 select player_id, hs, country, vip, last_played_at, fav_map from public.player_filters_by_game where game = 'v34';

create view public.player_ranking_search_by_game with (security_invoker = true) as
 WITH r AS MATERIALIZED (
         SELECT player_ranking_by_game.id, player_ranking_by_game.game, player_ranking_by_game.nick,
            player_ranking_by_game.photo_url, player_ranking_by_game.elo, player_ranking_by_game.peak_elo,
            player_ranking_by_game.elo_matches, player_ranking_by_game.maps, player_ranking_by_game.rating,
            player_ranking_by_game.kd, player_ranking_by_game.wins, player_ranking_by_game.losses,
            player_ranking_by_game.teams, player_ranking_by_game.search, player_ranking_by_game."position",
            player_ranking_by_game.country, player_ranking_by_game.game_role
           FROM player_ranking_by_game
        ), f AS MATERIALIZED (
         SELECT player_filters_by_game.player_id, player_filters_by_game.game, player_filters_by_game.hs,
            player_filters_by_game.country, player_filters_by_game.vip, player_filters_by_game.last_played_at,
            player_filters_by_game.fav_map
           FROM player_filters_by_game
        )
 SELECT r.id,
    r.game,
    r.nick,
    r.photo_url,
    r.elo,
    r.elo_matches,
    r.maps,
    r.rating,
    r.kd,
    r.teams,
    r.search,
    r."position",
    r.country,
    r.game_role,
    (r.teams <> '[]'::jsonb) AS has_team,
    f.hs,
    f.vip,
    f.last_played_at,
    f.fav_map
   FROM (r
     JOIN f ON (((f.player_id = r.id) AND (f.game = r.game))));
select pg_temp.como('player_ranking_search_by_game', 'player_ranking_search');

-- El comparador: las partidas juntos, de un juego.
select pg_temp.cambiar_firma('public.players_together(uuid, uuid)', array[
  ['p_b uuid)', 'p_b uuid, p_game text DEFAULT ''v34''::text)'],
  ['m.kind = ''mix'' and m.status = ''finished''', 'm.kind = ''mix'' and m.status = ''finished'' and m.game = p_game /* (replanteo 184) */']]);

-- ---------- 3. Partidas y mixes ----------

do $$
declare d text;
begin
  d := pg_temp.cambiar(pg_get_viewdef('public.match_list'::regclass), 'match_list', array[
    [E'AS player_search\n   FROM', E'AS player_search,\n    m.game\n   FROM']]);
  execute 'create or replace view public.match_list with (security_invoker = true) as ' || d;
  -- El ELO del MVP, el de su juego.
  d := pg_temp.cambiar(pg_get_viewdef('public.mix_list'::regclass), 'mix_list', array[
    ['ON ((mve.steam_id = COALESCE(mvp.steam_id, mv.steam_id))))',
     'ON ((mve.steam_id = elo_key_game(COALESCE(mvp.steam_id, mv.steam_id), l.game))))'],
    ['ON ((mve.steam_id = COALESCE(mvp.steam_id, elo_key(mv.steam_id)))))',
     'ON ((mve.steam_id = CASE WHEN (m.game = ''v34''::text) THEN COALESCE(mvp.steam_id, elo_key(mv.steam_id)) ELSE elo_key_game(COALESCE(mvp.steam_id, mv.steam_id), m.game) END)))']]);
  execute 'create or replace view public.mix_list as ' || d;
end $$;

select pg_temp.reemplazar('public.match_search(jsonb, text, text, integer, integer)', array[
  [E'where l.bye = false\n', E'where l.bye = false and (not p ? ''game'' or l.game = p->>''game'') -- (replanteo 184)\n']]);

create view public.mix_stats_by_game with (security_invoker = true) as
 SELECT g.code AS game,
    ( SELECT (count(*))::integer AS count
           FROM live_match_list l
          WHERE ((NOT l.stale) AND (l.game = g.code))) AS live_now,
    ( SELECT (count(DISTINCT COALESCE((s.player_id)::text, s.steam_id)))::integer AS count
           FROM (match_player_stats s
             JOIN matches m ON ((m.id = s.match_id)))
          WHERE ((m.kind = 'mix'::text) AND (m.status = 'finished'::text) AND (m.game = g.code)
            AND (COALESCE(m.played_at, m.starts_at) >= (now() - '30 days'::interval)))) AS players_recent,
    ( SELECT m.map
           FROM matches m
          WHERE ((m.kind = 'mix'::text) AND (m.status = 'finished'::text) AND (m.game = g.code) AND (m.map IS NOT NULL)
            AND (COALESCE(m.played_at, m.starts_at) >= (now() - '30 days'::interval)))
          GROUP BY m.map
          ORDER BY (count(*)) DESC, m.map
         LIMIT 1) AS top_map,
    ( SELECT round(avg((COALESCE(m.score1, 0) + COALESCE(m.score2, 0))), 1) AS round
           FROM matches m
          WHERE ((m.kind = 'mix'::text) AND (m.status = 'finished'::text) AND (m.game = g.code)
            AND (COALESCE(m.played_at, m.starts_at) >= (now() - '30 days'::interval)))) AS avg_rounds,
    30 AS window_days
   FROM games g;
select pg_temp.como('mix_stats_by_game', 'mix_stats');

-- ---------- 4. Temporadas: una sola, con una tabla por juego ----------

-- Dependen de season_rank y season_player_stats: se borran y se vuelven a crear abajo, con sus permisos.
drop view public.season_standings_search, public.season_standings_list, public.season_live_standings;

create or replace function pg_temp.permisos_de_antes(v text) returns void language sql as $$
  select pg_temp.poner_acl('table', 'public.' || v, (select acl from public.replanteo184_respaldo where tipo = 'view' and firma = v),
                           (select relowner from pg_class where oid = ('public.' || v)::regclass)) $$;

-- p_game: las partidas de ese juego y su ELO (clave csgo:<SteamID>). Los ajustes del staff de ese juego cuentan como actividad.
select pg_temp.cambiar_firma('public.season_rank(timestamptz, timestamptz, integer)', array[
  ['p_min_matches integer)', 'p_min_matches integer, p_game text DEFAULT ''v34''::text)'],
  ['where m.kind = ''mix'' and m.status = ''finished'' and ps.elo_after is not null',
   'where m.kind = ''mix'' and m.status = ''finished'' and ps.elo_after is not null and m.game = p_game /* (replanteo 184) */'],
  ['from elo_adjustments a join player_steam_all x on x.steam_id = a.steam_id',
   'from elo_adjustments a join player_steam_all x on x.steam_id = regexp_replace(a.steam_id, ''^(csgo|csso):'', '''')'],
  ['where a.applied_at > p_from',
   'where a.steam_id ~ (case when p_game = ''v34'' then ''^[^:]*$'' else ''^'' || p_game || '':'' end) and a.applied_at > p_from'],
  ['join player_elo e on e.steam_id = p.steam_id',
   'join player_elo e on e.steam_id = case when p_game = ''v34'' then p.steam_id else p_game || '':'' || p.steam_id end']]);

select pg_temp.cambiar_firma('public.season_mix_rows(timestamptz, timestamptz)', array[
  ['p_until timestamp with time zone)', 'p_until timestamp with time zone, p_game text DEFAULT ''v34''::text)'],
  ['where m.kind = ''mix'' and m.status = ''finished'' and ps.elo_after is not null',
   'where m.kind = ''mix'' and m.status = ''finished'' and ps.elo_after is not null and m.game = p_game /* (replanteo 184) */']]);

select pg_temp.cambiar_firma('public.season_player_stats(timestamptz, timestamptz)', array[
  ['p_until timestamp with time zone)', 'p_until timestamp with time zone, p_game text DEFAULT ''v34''::text)'],
  ['where m.kind = ''mix'' and m.status = ''finished'' and ps.elo_after is not null',
   'where m.kind = ''mix'' and m.status = ''finished'' and ps.elo_after is not null and m.game = p_game /* (replanteo 184) */']]);

select pg_temp.cambiar_firma('public.season_player_totals(timestamptz, timestamptz)', array[
  ['p_until timestamp with time zone)', 'p_until timestamp with time zone, p_game text DEFAULT ''v34''::text)'],
  ['season_mix_rows(p_from, p_until)', 'season_mix_rows(p_from, p_until, p_game)']]);

select pg_temp.cambiar_firma('public.season_final_rows(uuid, timestamptz)', array[
  ['p_until timestamp with time zone)', 'p_until timestamp with time zone, p_game text DEFAULT ''v34''::text)'],
  ['where ss.season_id = s.id', 'where ss.season_id = s.id and ss.game = p_game'],
  ['season_rank(s.starts_at, p_until, s.min_matches)', 'season_rank(s.starts_at, p_until, s.min_matches, p_game)']]);

select pg_temp.cambiar_firma('public.season_recap_compute(uuid, timestamptz)', array[
  ['p_until timestamp with time zone)', 'p_until timestamp with time zone, p_game text DEFAULT ''v34''::text)'],
  ['season_mix_rows(s.starts_at, p_until)', 'season_mix_rows(s.starts_at, p_until, p_game)'],
  ['season_player_totals(s.starts_at, p_until)', 'season_player_totals(s.starts_at, p_until, p_game)'],
  ['season_final_rows(s.id, p_until)', 'season_final_rows(s.id, p_until, p_game)'],
  ['sr.season_id = prev.id', 'sr.season_id = prev.id and sr.game = p_game'],
  ['''closed_at'', s.closed_at, ''until'', p_until,', '''closed_at'', s.closed_at, ''until'', p_until, ''game'', p_game,']]);

-- El resumen de la temporada de un juego: sus mixes, sus salas y su cola. Lo de la comunidad es común.
select pg_temp.cambiar_firma('public.season_summary_compute(uuid, timestamptz)', array[
  ['p_until timestamp with time zone)', 'p_until timestamp with time zone, p_game text DEFAULT ''v34''::text)'],
  ['season_mix_rows(s.starts_at, p_until)', 'season_mix_rows(s.starts_at, p_until, p_game)'],
  ['where l.created_at > s.starts_at and l.created_at <= p_until', 'where l.created_at > s.starts_at and l.created_at <= p_until and mm_mode_game(l.mode) = p_game'],
  ['where x.joined_at > s.starts_at and x.joined_at <= p_until', 'where x.joined_at > s.starts_at and x.joined_at <= p_until and mm_mode_game(x.mode) = p_game'],
  ['where mt.status = ''finished'' and', 'where mt.status = ''finished'' and mt.game = p_game and'],
  ['from mm_replacements x where x.created_at > s.starts_at and x.created_at <= p_until',
   'from mm_replacements x where x.created_at > s.starts_at and x.created_at <= p_until and x.lobby_id in (select lob.id from lob)'],
  ['from mm_reports x where x.created_at > s.starts_at and x.created_at <= p_until',
   'from mm_reports x where x.created_at > s.starts_at and x.created_at <= p_until and mm_report_game(x.lobby_id, x.match_id) = p_game'],
  ['from mm_penalty_log x where x.created_at > s.starts_at and x.created_at <= p_until',
   'from mm_penalty_log x where x.created_at > s.starts_at and x.created_at <= p_until and x.game = p_game'],
  ['from mm_bans x where x.created_at > s.starts_at and x.created_at <= p_until',
   'from mm_bans x where x.created_at > s.starts_at and x.created_at <= p_until and x.game = p_game'],
  ['''min_matches'', s.min_matches, ''top_n'', s.top_n)', '''min_matches'', s.min_matches, ''top_n'', s.top_n, ''game'', p_game)']]);

select pg_temp.cambiar_firma('public.season_recap_live(uuid, uuid)', array[
  ['p_player uuid)', 'p_player uuid, p_game text DEFAULT ''v34''::text)'],
  ['season_recap_compute(p_season, now())', 'season_recap_compute(p_season, now(), p_game)']]);
select pg_temp.cambiar_firma('public.season_summary_live(uuid)', array[
  ['(p_season uuid)', '(p_season uuid, p_game text DEFAULT ''v34''::text)'],
  ['season_summary_compute(p_season, now())', 'season_summary_compute(p_season, now(), p_game)']]);

-- La vista previa del cierre, de un juego.
select pg_temp.cambiar_firma('public.season_preview(integer, integer, integer, integer, boolean)', array[
  ['p_reset_all boolean DEFAULT false)', 'p_reset_all boolean DEFAULT false, p_game text DEFAULT ''v34''::text)'],
  ['season_rank(v_from, now(), p_min_matches)', 'season_rank(v_from, now(), p_min_matches, p_game)']]);
select pg_temp.cambiar_firma('public.season_preview_summary(integer, integer, integer, integer, boolean)', array[
  ['p_reset_all boolean DEFAULT false)', 'p_reset_all boolean DEFAULT false, p_game text DEFAULT ''v34''::text)'],
  ['season_preview(p_top_n, p_min_matches, p_reset_pct, p_reset_floor, p_reset_all)', 'season_preview(p_top_n, p_min_matches, p_reset_pct, p_reset_floor, p_reset_all, p_game)']]);

-- Recap y resumen de cada juego.
select pg_temp.reemplazar('public.season_recap_build(uuid)', array[
  ['insert into season_recaps(season_id, player_id, data) select s.id, c.player_id, c.data from season_recap_compute(s.id, s.closed_at) c;',
   'insert into season_recaps(season_id, game, player_id, data) -- (replanteo 184) cada juego
    select s.id, g, c.player_id, c.data from season_game_list() g, season_recap_compute(s.id, s.closed_at, g) c;'],
  [E'insert into season_summaries(season_id, data) values (s.id, season_summary_compute(s.id, s.closed_at))\n    on conflict (season_id) do update',
   E'insert into season_summaries(season_id, game, data) select s.id, g, season_summary_compute(s.id, s.closed_at, g) from season_game_list() g\n    on conflict (season_id, game) do update']]);

-- El cierre: tabla, medallas y resúmenes de cada juego. El reinicio, a todas las claves de ELO.
select pg_temp.reemplazar('public.season_close_run(uuid, uuid)', array[
  ['insert into season_standings(season_id, player_id, rank, eligible, elo, peak_elo, matches, wins, losses, elo_after, tier, icon, rating, kd)
  select s.id, r.player_id,',
   'insert into season_standings(season_id, game, player_id, rank, eligible, elo, peak_elo, matches, wins, losses, elo_after, tier, icon, rating, kd)
  select s.id, g, r.player_id,'],
  ['from season_rank(s.starts_at, v_at, s.min_matches) r', 'from season_game_list() g, season_rank(s.starts_at, v_at, s.min_matches, g) r -- (replanteo 184)'],
  ['left join season_player_stats(s.starts_at, v_at) ps on ps.player_id = r.player_id',
   'left join season_player_stats(s.starts_at, v_at, g) ps on ps.player_id = r.player_id'],
  ['insert into player_medals(player_id, title, icon, season_id, rank, tier, definition_id, source)
  select player_id, s.name || '' · #'' || rank,',
   'insert into player_medals(player_id, title, icon, season_id, rank, tier, definition_id, source, game)
  select player_id, s.name || case when game <> ''v34'' then '' · '' || (select gm.name from games gm where gm.code = game) else '''' end || '' · #'' || rank,'],
  ['season_tier_definition(s.tiers, rank, s.top_n)), ''season''', 'season_tier_definition(s.tiers, rank, s.top_n)), ''season'', game']]);

select pg_temp.reemplazar('public.elo_season_event(uuid, boolean)', array[
  [' and steam_id !~ ''^(csgo|csso):''; -- (replanteo 178) -- (replanteo 37)', '; -- (replanteo 184: todos los juegos) -- (replanteo 37)'],
  [' and steam_id !~ ''^(csgo|csso):''; -- (replanteo 178)', '; -- (replanteo 184: todos los juegos)']]);

-- El aviso de cierre y el de la medalla dicen de qué juego son.
select pg_temp.reemplazar('public.tg_notify_season_standings()', array[
  ['''rank'', new.rank,', '''game'', new.game, ''rank'', new.rank,']]);
select pg_temp.reemplazar('public.tg_notify_player_medals()', array[
  ['jsonb_build_object(''title'', new.title)', 'jsonb_build_object(''title'', new.title, ''game'', new.game)']]);

-- El aviso de "la temporada termina": uno por juego en el que jugó.
select pg_temp.reemplazar('public.notify_due()', array[
  ['select s.id as season_id, s.number, s.name, s.ends_at, s.min_matches, k.player_id, k.matches,',
   'select s.id as season_id, s.number, s.name, s.ends_at, s.min_matches, k.player_id, k.matches, g as game,'],
  ['from seasons s, season_rank(s.starts_at, v_now, s.min_matches) k',
   'from seasons s, season_game_list() g, season_rank(s.starts_at, v_now, s.min_matches, g) k -- (replanteo 184)'],
  ['''ends_at'', p.ends_at, ''position'', p.position,', '''ends_at'', p.ends_at, ''game'', p.game, ''position'', p.position,']]);

-- Vistas: la tabla en vivo y la guardada, con su juego.
create view public.season_live_standings with (security_invoker = true) as
 SELECT s.id AS season_id,
    r.player_id,
    p.nick,
    COALESCE(p.photo_url, d.avatar_url) AS photo_url,
    r.rank,
    r.eligible,
    r.elo,
    r.peak_elo,
    r.matches,
    r.wins,
    r.losses,
    season_reset_elo(r.elo, s.reset_pct, s.reset_floor, s.reset_all) AS elo_after,
    t.name AS tier,
    t.icon,
    search_norm(p.nick) AS search,
    ps.rating,
    ps.kd,
    g.g AS game
   FROM ((((((seasons s
     CROSS JOIN LATERAL season_game_list() g(g))
     CROSS JOIN LATERAL season_rank(s.starts_at, now(), s.min_matches, g.g) r(player_id, elo, peak_elo, matches, wins, losses, last_at, eligible, rank))
     JOIN players p ON ((p.id = r.player_id)))
     LEFT JOIN profile_details d ON ((d.user_id = p.user_id)))
     LEFT JOIN LATERAL season_tier(s.tiers, r.rank, s.top_n) t(name, icon) ON (true))
     LEFT JOIN LATERAL season_player_stats(s.starts_at, now(), g.g) ps(player_id, rating, kd) ON ((ps.player_id = r.player_id)))
  WHERE (s.status = 'active'::text);

create view public.season_standings_list with (security_invoker = true) as
 SELECT season_id,
    player_id,
    nick,
    photo_url,
    rank,
    eligible,
    elo,
    peak_elo,
    matches,
    wins,
    losses,
    elo_after,
    tier,
    icon,
    search,
    rating,
    kd,
    COALESCE(( SELECT jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'tag', t.tag) ORDER BY (team_primary_order(tm.player_id, tm.team_id)), tm.joined_at NULLS FIRST, t.name) AS jsonb_agg
           FROM (team_members tm
             JOIN teams t ON ((t.id = tm.team_id)))
          WHERE ((tm.player_id = u.player_id) AND (tm.left_at IS NULL) AND (t.kind = 'official'::text) AND (t.game = u.game))), '[]'::jsonb) AS teams,
    game
   FROM ( SELECT st.season_id,
            st.player_id,
            p.nick,
            COALESCE(p.photo_url, d.avatar_url) AS photo_url,
            st.rank,
            st.eligible,
            st.elo,
            st.peak_elo,
            st.matches,
            st.wins,
            st.losses,
            st.elo_after,
            st.tier,
            st.icon,
            search_norm(p.nick) AS search,
            st.rating,
            st.kd,
            st.game
           FROM ((season_standings st
             JOIN players p ON ((p.id = st.player_id)))
             LEFT JOIN profile_details d ON ((d.user_id = p.user_id)))
        UNION ALL
         SELECT l.season_id, l.player_id, l.nick, l.photo_url, l.rank, l.eligible, l.elo, l.peak_elo, l.matches, l.wins,
            l.losses, l.elo_after, l.tier, l.icon, l.search, l.rating, l.kd, l.game
           FROM season_live_standings l) u;

create view public.season_standings_search with (security_invoker = true) as
 WITH f AS MATERIALIZED (
         SELECT player_filters_by_game.player_id, player_filters_by_game.game, player_filters_by_game.hs,
            player_filters_by_game.country, player_filters_by_game.vip, player_filters_by_game.last_played_at,
            player_filters_by_game.fav_map
           FROM player_filters_by_game
        )
 SELECT l.season_id,
    l.player_id,
    l.nick,
    l.photo_url,
    l.rank,
    l.eligible,
    l.elo,
    l.peak_elo,
    l.matches,
    l.wins,
    l.losses,
    l.elo_after,
    l.tier,
    l.icon,
    l.search,
    l.rating,
    l.kd,
    l.teams,
    (l.teams <> '[]'::jsonb) AS has_team,
    f.hs,
    f.country,
    f.vip,
    f.last_played_at,
    f.fav_map,
    l.game
   FROM (season_standings_list l
     JOIN f ON (((f.player_id = l.player_id) AND (f.game = l.game))));
select pg_temp.permisos_de_antes('season_live_standings'), pg_temp.permisos_de_antes('season_standings_list'),
       pg_temp.permisos_de_antes('season_standings_search');

create or replace view public.player_season_list with (security_invoker = true) as
 SELECT st.player_id,
    s.id AS season_id,
    s.number,
    s.name,
    st.rank,
    st.eligible,
    st.elo,
    st.peak_elo,
    st.matches,
    st.wins,
    st.losses,
    st.elo_after,
    st.tier,
    st.icon,
    s.closed_at AS ended_at,
    ( SELECT (count(*))::integer AS count
           FROM season_standings x
          WHERE ((x.season_id = s.id) AND (x.game = st.game) AND (x.rank IS NOT NULL))) AS players,
    st.game
   FROM (season_standings st
     JOIN seasons s ON ((s.id = st.season_id)));

-- El campeón y las medallas de cada juego. season_list sigue dando los de v34.
create view public.season_list_by_game with (security_invoker = true) as
 SELECT s.id,
    s.number,
    s.name,
    s.status,
    s.starts_at,
    s.ends_at,
    s.closed_at,
    s.top_n,
    s.min_matches,
    s.reset_pct,
    s.reset_floor,
    s.tiers,
    ch.player_id AS champion_id,
    cp.nick AS champion_nick,
    (( SELECT count(*) AS count
           FROM player_medals pm
          WHERE ((pm.season_id = s.id) AND (pm.game = g.code))))::integer AS medals,
    s.reset_all,
    g.code AS game
   FROM (((seasons s
     CROSS JOIN games g)
     LEFT JOIN season_standings ch ON (((ch.season_id = s.id) AND (ch.game = g.code) AND (ch.rank = 1))))
     LEFT JOIN players cp ON ((cp.id = ch.player_id)));
select pg_temp.como('season_list_by_game', 'season_list');

create or replace view public.season_list with (security_invoker = true) as
 select id, number, name, status, starts_at, ends_at, closed_at, top_n, min_matches, reset_pct, reset_floor, tiers,
        champion_id, champion_nick, medals, reset_all
   from public.season_list_by_game where game = 'v34';

-- ---------- 5. Medallas por juego ----------

-- Las de logros cuentan solo las partidas de su juego.
select pg_temp.cambiar_firma('public.medal_metric_values(text, text, jsonb, uuid[])', array[
  ['p_players uuid[] DEFAULT NULL::uuid[])', 'p_players uuid[] DEFAULT NULL::uuid[], p_game text DEFAULT ''v34''::text)'],
  ['where ml.status = ''finished'' and', 'where ml.status = ''finished'' and ml.game = p_game and'],
  ['where m.status = ''finished'' and m.kind = ''mix'' order by', 'where m.status = ''finished'' and m.kind = ''mix'' and m.game = p_game order by'],
  ['join matches m on m.id = s.match_id and m.status = ''finished''', 'join matches m on m.id = s.match_id and m.status = ''finished'' and m.game = p_game /* (replanteo 184) */']]);

select pg_temp.cambiar_firma('public.medal_preview(text, text, jsonb, numeric)', array[
  ['p_target numeric)', 'p_target numeric, p_game text DEFAULT ''v34''::text)'],
  ['medal_metric_values(p_metric, p_aggregation, p_filters, null)', 'medal_metric_values(p_metric, p_aggregation, p_filters, null, p_game)']]);

select pg_temp.reemplazar('public.medal_progress(uuid)', array[
  ['medal_metric_values(d.metric, d.aggregation, d.filters, array[p_player])', 'medal_metric_values(d.metric, d.aggregation, d.filters, array[p_player], d.game)']]);

select pg_temp.reemplazar('public.medals_award(uuid[], uuid[])', array[
  ['insert into player_medals(player_id, title, icon, definition_id, source)', 'insert into player_medals(player_id, title, icon, definition_id, source, game)'],
  ['select v.player_id, d.title, null, d.id, ''auto''', 'select v.player_id, d.title, null, d.id, ''auto'', d.game'],
  ['medal_metric_values(d.metric, d.aggregation, d.filters, p_players)', 'medal_metric_values(d.metric, d.aggregation, d.filters, p_players, d.game)']]);

-- Una de temporada no tiene juego (la usan todos); las demás, sí. El juego no cambia después de activarla.
select pg_temp.reemplazar('public.tg_medal_definitions()', array[
  ['  new.updated_at := now();', E'  -- (replanteo 184)\n  if new.aggregation = ''season_rank'' then new.game := null; elsif new.game is null then new.game := ''v34''; end if;\n  new.updated_at := now();'],
  ['(new.template, new.metric, new.aggregation, new.filters, new.target, new.key)', '(new.template, new.metric, new.aggregation, new.filters, new.target, new.key, new.game)'],
  ['(old.template, old.metric, old.aggregation, old.filters, old.target, old.key)', '(old.template, old.metric, old.aggregation, old.filters, old.target, old.key, old.game)']]);

-- Una medalla de una definición con juego (logros o del admin) es de ese juego.
create function public.tg_player_medals_game() returns trigger language plpgsql set search_path = public as $$
begin
  if new.definition_id is not null then
    new.game := coalesce((select d.game from medal_definitions d where d.id = new.definition_id), new.game);
  end if;
  return new;
end $$;
create trigger player_medals_game before insert on public.player_medals for each row execute function public.tg_player_medals_game();

-- Copia las medallas de logros de un juego a otro, como borradores: el admin las revisa (armas y mapas cambian) y las activa.
create function public.medal_copy_game(p_from text, p_to text) returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not is_admin() then raise exception 'Solo un admin copia medallas' using errcode = '42501'; end if;
  if p_from = p_to or not exists (select 1 from games where code = p_from) or not exists (select 1 from games where code = p_to) then
    raise exception 'Elige dos juegos distintos';
  end if;
  insert into medal_definitions (key, template, scope, title, description, design, metric, aggregation, filters, target,
                                 series, series_order, status, retroactive, data_since, created_by, updated_by, game)
  select left(d.key, 59 - length(p_to)) || '_' || p_to, d.template, d.scope, d.title, d.description, d.design, d.metric,
         d.aggregation, d.filters, d.target, d.series, d.series_order, 'draft', false, d.data_since, auth.uid(), auth.uid(), p_to
    from medal_definitions d
   where d.game = p_from and d.status <> 'archived' and d.aggregation not in ('season_rank', 'manual', 'event_result')
     and not exists (select 1 from medal_definitions x where x.key = left(d.key, 59 - length(p_to)) || '_' || p_to)
  on conflict (key) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.medal_copy_game(text, text) from public, anon;
grant execute on function public.medal_copy_game(text, text) to authenticated;
comment on function public.medal_copy_game(text, text) is 'Copia las medallas de logros de un juego a otro, como borradores. Solo admin. Replanteo 184';

-- ---------- 6. La cola: el ELO del juego ----------

select pg_temp.reemplazar('public.mm_after_claim(uuid)', array[
  ['update mm_queue set player_id = v_player, elo = mm_player_elo(v_player) where user_id = p_user;',
   'update mm_queue set player_id = v_player, elo = mm_player_elo_game(v_player, mm_mode_game(mode)) where user_id = p_user; -- (replanteo 184)'],
  ['update mm_lobby_players set elo = mm_player_elo(v_player) where',
   'update mm_lobby_players set elo = mm_player_elo_game(v_player, (select mm_mode_game(l.mode) from mm_lobbies l where l.id = v_lobby)) where']]);

select pg_temp.reemplazar('public.mm_replace_take(text)', array[
  ['x.team, mm_player_elo(v_player), now()', 'x.team, mm_player_elo_game(v_player, (select mm_mode_game(l.mode) from mm_lobbies l where l.id = x.lobby_id)), now()']]);

-- Un grupo no es de ningún juego hasta que entra a la cola: la diferencia de ELO se mira en el juego elegido arriba.
select pg_temp.cambiar_firma('public.mm_party_invite(uuid)', array[
  ['(p_player uuid)', '(p_player uuid, p_game text DEFAULT ''v34''::text)'],
  ['select mm_player_elo(id) id_elo from players where user_id = me', 'select mm_player_elo_game(id, p_game) id_elo from players where user_id = me'],
  ['mm_player_elo(p_player)', 'mm_player_elo_game(p_player, p_game)']]);

-- El grupo y las invitaciones, con el ELO del juego elegido.
select pg_temp.cambiar_firma('public.mm_my_live(boolean)', array[
  ['p_full boolean DEFAULT false)', 'p_full boolean DEFAULT false, p_game text DEFAULT ''v34''::text)'],
  ['elo_level(mm_player_elo(p.id)), ''elo'', mm_player_elo(p.id)', 'elo_level(mm_player_elo_game(p.id, p_game)), ''elo'', mm_player_elo_game(p.id, p_game)']]);

-- La tarjeta de un jugador: en una sala, lo de su juego; si no, lo del juego pedido (por defecto v34).
select pg_temp.cambiar_firma('public.mm_player_card(uuid, uuid, mm_lobby_players)', array[
  ['p_lp mm_lobby_players DEFAULT NULL::mm_lobby_players)', 'p_lp mm_lobby_players DEFAULT NULL::mm_lobby_players, p_game text DEFAULT NULL::text)'],
  ['mm_player_elo(p.id)', 'mm_player_elo_game(p.id, g.game)'],
  ['from player_map_stats where player_id = p.id and', 'from player_map_stats_by_game where player_id = p.id and game = g.game and'],
  ['from player_matches where player_id = p.id ', 'from player_matches where player_id = p.id and game = g.game '],
  ['from players p where p.id = p_player',
   'from players p cross join lateral (select coalesce(p_game, (select mm_mode_game(l.mode) from mm_lobbies l where l.id = (p_lp).lobby_id), ''v34'') as game) g /* (replanteo 184) */ where p.id = p_player']]);

-- El desglose de mi ELO (/elo), del juego elegido: sus mixes y sus claves de ELO.
select pg_temp.cambiar_firma('public.my_elo_breakdown(integer, integer)', array[
  ['p_offset integer DEFAULT 0)', 'p_offset integer DEFAULT 0, p_game text DEFAULT ''v34''::text)'],
  ['and m.kind = ''mix'' and m.status = ''finished''', 'and m.kind = ''mix'' and m.status = ''finished'' and m.game = p_game'],
  ['mm_elo_abandoned(p.match_id, elo_key(p.steam_id))', 'mm_elo_abandoned(p.match_id, elo_key_game(p.steam_id, p_game))'],
  ['mm_elo_delta(c.match_id, elo_key(c.steam_id),', 'mm_elo_delta(c.match_id, elo_key_game(c.steam_id, p_game),']]);

-- Mi tarjeta, mis amigos y mis solicitudes, del juego elegido.
select pg_temp.cambiar_firma('public.mm_my_profile()', array[
  ['mm_my_profile()', 'mm_my_profile(p_game text DEFAULT ''v34''::text)'],
  ['jsonb_build_object(  -- (replanteo 180)', 'jsonb_build_object(''v34'', mm_player_elo_game(v_player.id, ''v34''),  -- (replanteo 180, 184)'],
  ['mm_player_card(v_player.id, me)', 'mm_player_card(v_player.id, me, null, p_game)'],
  ['from player_matches where player_id = v_player.id and won is not null', 'from player_matches where player_id = v_player.id and game = p_game and won is not null'],
  ['elo_level(mm_player_elo(p.id))', 'elo_level(mm_player_elo_game(p.id, p_game))']]);

-- ---------- 7. Tarjeta para compartir y widget de OBS, de un juego ----------

select pg_temp.cambiar_firma('public.player_card(uuid, timestamptz)', array[
  ['p_from timestamp with time zone DEFAULT NULL::timestamp with time zone)', 'p_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_game text DEFAULT ''v34''::text)'],
  ['declare o player_overview%rowtype;', 'declare o player_overview_by_game%rowtype;'],
  ['select * into o from player_overview where id = p_player;', 'select * into o from player_overview_by_game where id = p_player and game = p_game;'],
  ['and m.kind = ''mix'' and m.status = ''finished''', 'and m.kind = ''mix'' and m.status = ''finished'' and m.game = p_game']]);

select pg_temp.cambiar_firma('public.widget_player(uuid, text, timestamptz)', array[
  ['p_since timestamp with time zone DEFAULT NULL::timestamp with time zone)', 'p_since timestamp with time zone DEFAULT NULL::timestamp with time zone, p_game text DEFAULT ''v34''::text)'],
  ['o       player_overview%rowtype;', 'o       player_overview_by_game%rowtype;'],
  ['select * into o from player_overview where id = p_player;', 'select * into o from player_overview_by_game where id = p_player and game = p_game;'],
  ['from player_ranking r where r.id = p_player;', 'from player_ranking_by_game r where r.id = p_player and r.game = p_game;'],
  ['from player_ranking r where r.country = v_cty)', 'from player_ranking_by_game r where r.country = v_cty and r.game = p_game)'],
  ['and m.kind = ''mix'' and m.status = ''finished''', 'and m.kind = ''mix'' and m.status = ''finished'' and m.game = p_game'],
  ['''settings'', v_query', '''settings'', v_query, ''game'', p_game']]);

notify pgrst, 'reload schema';
commit;
