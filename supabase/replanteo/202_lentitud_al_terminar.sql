-- 202: la web se traba al terminar una partida (docs/bitacora/2026-12-29-lentitud-al-terminar).
--   Las mismas respuestas con mucho menos CPU: clutches del perfil, tarjeta de la sala, permiso de las partidas y espera de la cola.
--   Va después de la 198. Sin cambios de firma. Inversa en docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/202_lentitud_al_terminar.sql

begin;
set local lock_timeout = '5s';

do $$ begin
  if to_regprocedure('interno.steam_de(uuid,text)') is null then raise exception 'replanteo 202: falta la 190'; end if;
  if to_regclass('public.mm_queue_log_espera') is not null then raise exception 'replanteo 202: ya se aplicó'; end if;
end $$;

-- 1. Los clutches de una ficha, desde sus SteamID: antes se buscaba el dueño de cada clip de la base (1,1 s por perfil).
--    CS:GO sigue con la función: player_steam_accounts no es pública y esta vista corre con los permisos de quien mira.
create or replace view public.player_clutches_by_game with (security_invoker = true) as
 select s.player_id, m.game, c.clutch_vs as vs, count(*)::integer as won
   from match_clips c
   join matches m on m.id = c.match_id
   join player_steam_all s on s.steam_id = c.player_steamid
  where c.clutch_vs between 1 and 5 and c.round_won and m.kind = 'mix' and m.status = 'finished' and m.game <> 'csgo'
  group by s.player_id, m.game, c.clutch_vs
 union all
 select interno.steam_owner_in(c.player_steamid, m.game), m.game, c.clutch_vs, count(*)::integer
   from match_clips c
   join matches m on m.id = c.match_id
  where c.clutch_vs between 1 and 5 and c.round_won and m.kind = 'mix' and m.status = 'finished' and m.game = 'csgo'
    and interno.steam_owner_in(c.player_steamid, m.game) is not null
  group by 1, 2, 3;

-- 2. La tarjeta de la sala: el historial del jugador se lee una vez (h), no una por dato.
create or replace function public.mm_player_elo(p_player uuid)
  returns integer language sql stable as $$
  select coalesce((select e.elo from players p join player_elo e on e.steam_id = p.steam_id where p.id = p_player), 1000) $$;

create or replace function public.mm_meetings(p_viewer uuid, p_player uuid, p_same boolean)
  returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('match_id', x.match_id, 'map', x.map, 'played_at', x.played_at, 'won', x.won, 'score', x.score) order by x.played_at desc), '[]')
    from (select m.id match_id, m.map, coalesce(m.played_at, m.starts_at) played_at, a.team = m.winner_side as won, m.score1 || ' : ' || m.score2 as score
            from match_player_stats a join match_player_stats b on b.match_id = a.match_id and b.player_id = p_player
            join matches m on m.id = a.match_id
           where a.player_id = (select id from players where user_id = p_viewer) and a.player_id <> p_player and m.status = 'finished'
             and (a.team = b.team) = p_same and coalesce(m.played_at, m.starts_at) is not null
           order by 3 desc limit 10) x $$;

create or replace function public.mm_player_card(p_player uuid, p_viewer uuid, p_lp mm_lobby_players default null, p_game text default null)
  returns jsonb language sql stable security definer set search_path to 'public' as $$
  with g as (select coalesce(p_game, (select mm_mode_game(l.mode) from mm_lobbies l where l.id = (p_lp).lobby_id), 'v34') as game),
  h as materialized (
       select m.map, coalesce(m.played_at, m.starts_at) played_at, s.team = m.winner_side won, m.winner_side, s.team,
              s.kills, s.deaths, s.assists, s.damage, s.rounds, s.rating, s.elo_delta
         from match_player_stats s join matches m on m.id = s.match_id
        where s.player_id = p_player and m.status = 'finished' and m.game = (select game from g))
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
    'form', coalesce((select jsonb_agg(case when x.won then 'W' else 'L' end) from (select won from h where won is not null order by played_at desc limit 5) x), '[]'),
    'fav_map', (select jsonb_build_object('map', map, 'win_pct', round(100.0 * w / nullif(w + l, 0))) from (
          select map, count(*) n, count(*) filter (where winner_side = team) w, count(*) filter (where winner_side is not null and winner_side <> team) l from h where map is not null group by map) f
         where w + l > 0 order by 1.0 * w / (w + l) desc, n desc, map limit 1),
    'elo_trend', (select elo_delta from h where elo_delta is not null order by played_at desc limit 1),
    'recent', (select jsonb_build_object('matches', count(*), 'win_pct', round(100.0 * count(*) filter (where won) / nullif(count(*), 0)),
                  'rating', round(coalesce(avg(rating), 0), 2), 'k', round(coalesce(avg(kills), 0)), 'd', round(coalesce(avg(deaths), 0)), 'a', round(coalesce(avg(assists), 0)),
                  'kd', round(coalesce(sum(kills)::numeric / nullif(sum(deaths), 0), 0), 2), 'kr', round(coalesce(sum(kills)::numeric / nullif(sum(rounds), 0), 0), 2),
                  'adr', round(coalesce(sum(damage)::numeric / nullif(sum(rounds), 0), 0), 1))
                from (select * from h order by played_at desc limit 30) r having count(*) > 0),
    'meetings', jsonb_build_object('with', mm_meetings(p_viewer, p.id, true), 'against', mm_meetings(p_viewer, p.id, false)))
  from players p, g where p.id = p_player $$;

-- 3. Los torneos que ve quien mira, una vez por consulta y no por partida. La política de events ("torneos: ver") es la
--    misma regla que event_visible: si cambia una, cambia la otra.
drop policy "partidas: ver" on public.matches;
create policy "partidas: ver" on public.matches for select using (event_id is null or event_id in (select e.id from public.events e));

-- 4. El tiempo estimado de la cola (mm_my_live).
create index mm_queue_log_espera on public.mm_queue_log (mode, left_at) where outcome = 'matched';

commit;
