-- Inversa de la 202: vuelve a las definiciones de antes (las de la 184 y la 190).

begin;
set local lock_timeout = '5s';

create or replace view public.player_clutches_by_game with (security_invoker = true) as
 SELECT interno.steam_owner_in(mc.steam_id, m.game) AS player_id,
    m.game,
    mc.vs,
    (sum(mc.won))::integer AS won
   FROM (match_clutches mc
     JOIN matches m ON ((m.id = mc.match_id)))
  WHERE ((m.kind = 'mix'::text) AND (m.status = 'finished'::text) AND (interno.steam_owner_in(mc.steam_id, m.game) IS NOT NULL))
  GROUP BY (interno.steam_owner_in(mc.steam_id, m.game)), m.game, mc.vs;

CREATE OR REPLACE FUNCTION public.mm_meetings(p_viewer uuid, p_player uuid, p_same boolean)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('match_id', x.match_id, 'map', x.map, 'played_at', x.played_at, 'won', x.won, 'score', x.score) order by x.played_at desc), '[]')
    from (select a.match_id, a.map, a.played_at, a.won, a.score1 || ' : ' || a.score2 as score
            from player_matches a join player_matches b on b.match_id = a.match_id and b.player_id = p_player
           where a.player_id = (select id from players where user_id = p_viewer) and a.player_id <> p_player
             and (a.side = b.side) = p_same and a.played_at is not null
           order by a.played_at desc limit 10) x $function$
;

CREATE OR REPLACE FUNCTION public.mm_player_card(p_player uuid, p_viewer uuid, p_lp mm_lobby_players DEFAULT NULL::mm_lobby_players, p_game text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'player_id', p.id, 'nick', p.nick, 'photo_url', mm_player_photo(p.id),
    -- En una sala, el ELO con el que entró: el resumen calcula el cambio desde ese valor.
    'elo', coalesce((p_lp).elo, mm_player_elo_game(p.id, g.game)), 'level', elo_level(coalesce((p_lp).elo, mm_player_elo_game(p.id, g.game))),
    'vip', coalesce(is_vip(p.user_id), false), 'verified', p.verified, 'is_me', p.user_id = p_viewer, 'linked', interno.steam_de(p.id, g.game) is not null /* (replanteo 190) */, 'country', (select country from profile_details d where d.user_id = p.user_id),
    'team', (p_lp).team, 'party_id', (p_lp).party_id, 'is_captain', coalesce((p_lp).is_captain, false),
    'accepted', (p_lp).accepted_at is not null, 'connected', (p_lp).connected_at is not null,
    'left_until', (p_lp).left_at + make_interval(mins => (select reconnect_minutes from mm_config)),
    'abandoned', coalesce((p_lp).abandoned, false),
    'replacement', (p_lp).replaces_user_id is not null, 'replaced', (p_lp).replaced_by is not null,
    'anticheat', exists (select 1 from ac_devices d where d.user_id = p.user_id and d.revoked_at is null and d.last_seen_at > now() - interval '90 seconds'),
    'form', coalesce((select jsonb_agg(case when x.won then 'W' else 'L' end) from (
        select won from player_matches where player_id = p.id and game = g.game and won is not null order by played_at desc limit 5) x), '[]'),
    'fav_map', (select jsonb_build_object('map', map_name, 'win_pct', round(100.0 * wins / nullif(wins + losses, 0)))
                  from player_map_stats_by_game where player_id = p.id and game = g.game and wins + losses > 0
                 order by 1.0 * wins / (wins + losses) desc, maps desc limit 1),
    'elo_trend', (select elo_delta from player_matches where player_id = p.id and game = g.game and elo_delta is not null order by played_at desc limit 1),
    'recent', (select jsonb_build_object('matches', count(*), 'win_pct', round(100.0 * count(*) filter (where won) / nullif(count(*), 0)),
                  'rating', round(coalesce(avg(rating), 0), 2), 'k', round(coalesce(avg(kills), 0)), 'd', round(coalesce(avg(deaths), 0)), 'a', round(coalesce(avg(assists), 0)),
                  'kd', round(coalesce(sum(kills)::numeric / nullif(sum(deaths), 0), 0), 2), 'kr', round(coalesce(sum(kills)::numeric / nullif(sum(rounds), 0), 0), 2),
                  'adr', round(coalesce(sum(damage)::numeric / nullif(sum(rounds), 0), 0), 1))
                from (select * from player_matches where player_id = p.id and game = g.game order by played_at desc limit 30) r having count(*) > 0),
    'meetings', jsonb_build_object(
      'with', mm_meetings(p_viewer, p.id, true), 'against', mm_meetings(p_viewer, p.id, false)))
  from players p cross join lateral (select coalesce(p_game, (select mm_mode_game(l.mode) from mm_lobbies l where l.id = (p_lp).lobby_id), 'v34') as game) g /* (replanteo 184) */ where p.id = p_player $function$
;

CREATE OR REPLACE FUNCTION public.mm_player_elo(p_player uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE
AS $function$ select coalesce((select elo from player_overview where id = p_player), 1000) $function$
;

drop policy "partidas: ver" on public.matches;
create policy "partidas: ver" on public.matches for select using (event_id is null or event_visible(event_id));

drop index public.mm_queue_log_espera;

commit;
