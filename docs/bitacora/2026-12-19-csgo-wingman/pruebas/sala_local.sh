#!/usr/bin/env bash
# Sala de prueba en la base LOCAL para el CS:GO local de pruebas: daniloev y otras cuentas sin Steam, ya con mapa.
# Contraseña del servidor con la sala: prueba. Sin sala, el plugin pone una al azar.
# Uso: sala_local.sh <csgo_2v2|csgo_5v5> <mapa>   cancela la anterior y crea otra; el servidor la toma en unos segundos.
#      sala_local.sh fin                          cancela la que haya.
set -euo pipefail
M="${1:?modo o fin}"; MAPA="${2:-}"
[[ "$M" =~ ^(csgo_2v2|csgo_5v5|fin)$ && "$MAPA" =~ ^[a-z0-9_]*$ ]] || { echo "parámetros inválidos" >&2; exit 1; }
docker exec -i supabase_db_v34frag-api psql -U postgres -d postgres -X -q -At -v ON_ERROR_STOP=1 -v modo="$M" -v mapa="$MAPA" <<'SQL'
select id as srv from game_servers where name = 'CS:GO local de pruebas' \gset
begin;
update matches set status = 'cancelled' where id in (select match_id from mm_lobbies where server_id = :'srv' and status not in ('finished', 'cancelled'));
update mm_lobbies set status = 'cancelled', ended_at = now(), end_reason = 'prueba' where server_id = :'srv' and status not in ('finished', 'cancelled');
select :'modo' <> 'fin' as crear \gset
\if :crear
insert into matches (kind, status, best_of, side1_name, side2_name, game, link_code, server_id)
  values ('mm', 'upcoming', 1, 'team_daniloev', 'team_prueba', 'csgo',
    (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 5)), :'srv') returning id as partida \gset
insert into mm_lobbies (mode, server_id, accept_deadline, connect_deadline, require_anticheat, affects_elo, status, match_id, map, password)
  select :'modo', :'srv', now(), now() + interval '2 hours', false, affects_elo, 'connecting', :'partida', :'mapa', 'prueba' from mm_mode_settings where mode = :'modo' returning id as sala \gset
insert into mm_lobby_players (lobby_id, user_id, player_id, team, elo, joined_at, is_captain)
  select :'sala', user_id, id, case when n <= total / 2 then 1 else 2 end, 1000, now(), n in (1, total / 2 + 1)
    from (select p.user_id, p.id, row_number() over (order by (pr.tag = 'daniloev') desc, pr.tag) n, 2 * (select players_per_team from game_modes where code = :'modo') total
            from players p join profiles pr on pr.id = p.user_id
           where pr.tag = 'daniloev' or not exists (select 1 from player_steam_accounts a where a.player_id = p.id)) x where n <= total;
select 'sala ' || :'sala' || ' ' || :'modo' || ' en ' || :'mapa' || ', ' || count(*) || ' jugadores' from mm_lobby_players where lobby_id = :'sala';
\endif
commit;
SQL
