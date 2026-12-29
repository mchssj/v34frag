#!/usr/bin/env bash
# PCW sin espectadores de los equipos (reporter 2.13.6), con bots, contra la base LOCAL. Sale de e2e_bots_199.sh.
#   bash e2e_espectadores.sh <carpeta con server/ del plugin a probar> [limpiar|dejar]      Dura unos 3 minutos.
set -u
SRC="${1:?falta la carpeta del plugin}"; FIN="${2:-limpiar}"
REPO="$(cd "$(dirname "$0")/../../../.." && pwd)"
SV="/e/CSS DEDICATED SERVER/server"; CS="$SV/cstrike"; SM="$CS/addons/sourcemod"; CFG="$CS/cfg/sourcemod/csstv_reporter.cfg"
RC="$REPO/docs/bitacora/2026-10-11-qol-servidor/pruebas/rcon.py"; A=127.0.0.1:27098; TMP="$(mktemp -d)"
PW=$(grep -a -m1 '^rcon_password' "$CS/cfg/server.cfg" | sed -E 's/^rcon_password *"?([^" ]*)"?.*/\1/' | tr -d '\r')
P=e2e22600-0000-4000-8000-0000000000
SRV=${P}01; OFI=${P}11; S1=${P}12; S2=${P}13; M=${P}31; TOKEN=tok-e2e226-local
ALFA="Adam Adrian Albert Alfred Allen Andy Bert"; BETA="Bob Brad Brandon Calvin"
OK=0; MAL=0; PID=
sql() { docker exec -i supabase_db_v34frag-api psql -U postgres -v ON_ERROR_STOP=1 -qtA "$@"; }
R() { python "$RC" "$A" "$PW" "$@" 2>&1; }
igual() { if [ "$2" = "$3" ]; then OK=$((OK+1)); echo "  OK: $1 ($2)"; else MAL=$((MAL+1)); echo "  FALLA: $1: esperaba '$3' y hay '$2'"; fi; }
esperar() { for i in $(seq 1 "${3:-40}"); do [ "$(sql -c "$2" 2>/dev/null)" = t ] && { OK=$((OK+1)); echo "  OK: $1 (${i} s)"; return 0; }; sleep 1; done; MAL=$((MAL+1)); echo "  FALLA: $1 (${3:-40} s)"; return 1; }
reserva() { sql -c "select $1 from match_bookings where match_id = '$M'"; }
lados() { R "sm_mm_sides" | grep -a -o 'lados=.*' | cut -d= -f2-; }
en() { lados | tr ';' '\n' | grep -E "^($(echo $1 | tr ' ' '|'))=$2\$" | wc -l | tr -d ' '; }  # cuántos de la lista en ese lado
jugando() { echo $(( $(en "$1" 2) + $(en "$1" 3) )); }
uid() { R status | grep -a "\"$1\"" | sed -E 's/^# *([0-9]+).*/\1/' | head -1; }
borrar() {
  sql >/dev/null <<SQL
delete from matches where parent_match_id = '$M' or server_id = '$SRV' or id = '$M';
delete from pcw_posts where team_id = '$S1'; delete from teams where id in ('$S1', '$S2', '$OFI');
delete from match_player_stats where player_id in (select id from players where nick like 'qa226%');
delete from players where nick like 'qa226%'; delete from game_servers where id = '$SRV';
SQL
}
salir() {
  [ -n "$PID" ] && powershell.exe -NoProfile -Command "Stop-Process -Id $PID -Force" >/dev/null 2>&1
  sleep 2
  cp "$TMP/rep.cfg" "$CFG"; cp "$TMP/rep.smx" "$SM/plugins/csstv_reporter.smx"
  for f in license.txt mm.txt mm_pw.txt; do rm -f "$SM/data/csstv/$f"; [ -f "$TMP/$f" ] && cp "$TMP/$f" "$SM/data/csstv/$f"; done
  rm -f "$SM"/data/csstv/queue/*
  [ "$FIN" = limpiar ] && { borrar && echo "  Datos de la prueba borrados" || echo "  FALLA: quedaron datos de la prueba (e2e226…)"; }
  rm -rf "$TMP"; echo "== $OK bien, $MAL fallas"
}
tasklist 2>/dev/null | grep -qi srcds.exe && { echo "Hay un srcds corriendo: no se toca nada."; exit 1; }
[ -z "$(ls -A "$SM/data/csstv/queue")" ] || { echo "La cola del servidor local no está vacía."; exit 1; }
cp "$CFG" "$TMP/rep.cfg"; cp "$SM/plugins/csstv_reporter.smx" "$TMP/rep.smx"
for f in license.txt mm.txt mm_pw.txt; do [ -f "$SM/data/csstv/$f" ] && cp "$SM/data/csstv/$f" "$TMP/$f"; done
trap salir EXIT
( cd "$SRC/server/addons/sourcemod/scripting" && "$SM/scripting/spcomp.exe" csstv_reporter.sp CSSTV_DEBUG=1 -i"$(cygpath -w "$SM/scripting/include")" -iinclude -o"$(cygpath -w "$TMP")\\p.smx" ) >"$TMP/c.log" || { cat "$TMP/c.log"; exit 1; }
cp "$TMP/p.smx" "$SM/plugins/csstv_reporter.smx"
rm -f "$SM/data/csstv/mm.txt" "$SM/data/csstv/mm_pw.txt"; date +%s > "$SM/data/csstv/license.txt"
echo "== Plugin $(grep -m1 -oE 'PLUGIN_VERSION "[^"]+' "$SRC/server/addons/sourcemod/scripting/csstv_reporter.sp" | cut -d'"' -f2)"
ANON=$(grep '^SUPABASE_ANON_KEY=\|^SUPABASE_PUBLISHABLE_KEY=' "$REPO/web/backend/.dev.vars" | head -1 | cut -d= -f2- | tr -d '\r"')
python - "$CFG" "$ANON" "$TOKEN" "$TMP/bots.sql" $ALFA Bill -- $BETA <<'PY'
import sys, re
p, anon, tok, out, *names = sys.argv[1:]
s = open(p, encoding='utf-8', errors='replace').read()
want = {'csstv_api_url': 'http://127.0.0.1:54321/rest/v1/rpc/ingest_server_chunk', 'csstv_api_key': anon, 'csstv_server_token': tok, 'csstv_send': '1',
        'csstv_include_bots': '1', 'csstv_mm': '1', 'csstv_mm_poll': '2', 'csstv_demo': '0', 'csstv_clips': '0', 'csstv_claim': '0',
        'csstv_ready_knife': '0', 'csstv_overtime': '0', 'csstv_web_names': '0', 'csstv_abandon_players': '0', 'csstv_lo3': '0', 'csstv_halftime_delay': '1'}
for k, v in want.items():
    s, n = re.subn(rf'^{k} .*$', lambda _: f'{k} "{v}"', s, flags=re.M)
    s += '' if n else f'\n{k} "{v}"'
open(p, 'w', encoding='utf-8').write(s + '\n')
def sid(n):
    h = 5381
    for c in n: h = ((h << 5) + h + ord(c)) & 0x7FFFFFFF
    return 76561197960265728 + 2 * (999000000 + (h >> 1) % 100000) + (h & 1)
i = names.index('--')
rows = [f"('{n}','{sid(n)}','{e}',{k})" for e, l in (('A', names[:i]), ('B', names[i+1:])) for k, n in enumerate(l, 1)]
open(out, 'w').write('create temp table bots (nick text, sid text, eq text, n int); insert into bots values ' + ','.join(rows) + ';')
PY
borrar
sql >/dev/null <<SQL || exit 1
$(cat "$TMP/bots.sql")
insert into players (nick, steam_id) select 'qa226' || nick, sid from bots;
insert into teams (id, name, tag, kind, game, parent_team_id) values ('$OFI', 'QA Alfa', 'QAA', 'official', 'v34', null);
insert into teams (id, name, tag, kind, game, parent_team_id) values ('$S1', 'QA Alfa', 'PCW', 'pcw', 'v34', '$OFI'), ('$S2', 'QA Beta', 'PCW', 'pcw', 'v34', null);
insert into team_members (team_id, player_id, joined_at) select '$OFI', p.id, now() from players p join bots b on b.sid = p.steam_id where eq = 'A' and n <= 7;
insert into team_members (team_id, player_id, joined_at) select '$S1', p.id, now() from players p join bots b on b.sid = p.steam_id where eq = 'A' and n <= 4;
insert into team_members (team_id, player_id, joined_at) select '$S2', p.id, now() from players p join bots b on b.sid = p.steam_id where eq = 'B';
insert into game_servers (id, name, token_hash, active, pcw_enabled, connect_address) values ('$SRV', 'E2E 226', encode(sha256(convert_to('$TOKEN', 'UTF8')), 'hex'), true, true, '127.0.0.1:27098');
insert into matches (id, kind, status, best_of, team1, team2) values ('$M', 'pcw', 'upcoming', 3, '$S1', '$S2');
insert into pcw_posts (team_id, by_user, best_of, status, match_id, map_pool) values ('$S1', gen_random_uuid(), 3, 'matched', '$M', array['de_dust2_ob', 'de_cbble', 'de_train']);
insert into match_bookings (match_id, kind, status, server_id, password, wait_minutes, assigned_at) values ('$M', 'pcw', 'assigned', '$SRV', 'qa226', 15, now());
SQL
WD=$(cd "$SV" && pwd -W)
PID=$(powershell.exe -NoProfile -Command "(Start-Process -PassThru -WindowStyle Minimized -FilePath '$WD/srcds.exe' -WorkingDirectory '$WD' -ArgumentList '-console -game cstrike -ip 127.0.0.1 -port 27098 -tickrate 66 -insecure +maxplayers 20 +map de_dust2_ob').Id" | tr -d '\r')
esperar "el servidor toma la reserva" "select taken_at is not null from match_bookings where match_id = '$M'" 60 || exit 1
sleep 3
echo "== Calentamiento: 7 del equipo contra 4"
R "log on" "sv_cheats 1" "bot_stop 1" "bot_quota_mode normal" "bot_join_after_player 0" "mp_autoteambalance 0" "mp_limitteams 0" >/dev/null
for n in $ALFA; do R "bot_add_ct $n" >/dev/null; done; for n in $BETA; do R "bot_add_t $n" >/dev/null; done
sleep 3; echo "  antes de acomodar: $(lados)"
# Cambia el plantel (entra Bill al equipo): el plugin vuelve a acomodar a todos.
sql -c "insert into team_members (team_id, player_id, joined_at) select '$OFI', id, now() from players where nick = 'qa226Fred'" >/dev/null
sleep 6; echo "  acomodados: $(lados)"
igual "5 de QA Alfa jugando" "$(jugando "$ALFA")" 5
igual "4 de QA Beta jugando" "$(jugando "$BETA")" 4
esperar "en regla los dos (5 y 4)" "select side_ok1 and side_ok2 and side_n1 = 5 and side_n2 = 4 from match_bookings where match_id = '$M'" 10
sleep 8; igual "calentamiento: los 2 que sobran se pueden quedar" "$(en "$ALFA" 1)" 2
SOBRAN=$(for n in $ALFA; do [ "$(en $n 1)" = 1 ] && echo $n; done); COACH=$(echo "$SOBRAN" | head -1); SUPLENTE=$(echo "$SOBRAN" | tail -1)
R "csstv_debug_fakecmd $(uid $COACH) sm_coach ct" >/dev/null; sleep 1
echo "  coach: $COACH, suplente: $SUPLENTE"; R "sm_coach_status" | tail -4
adentro() { lados | tr ';' '\n' | grep -c "^$1="; }
echo "== En vivo"
R "sm_live mr1" >/dev/null
esperar "la web la pone en vivo" "select status = 'live' from match_bookings where match_id = '$M'" 30
R "sv_cheats 1" "bot_stop 1" >/dev/null; sleep 9
igual "el suplente sale del servidor" "$(adentro $SUPLENTE)" 0
igual "el coach se queda" "$(adentro $COACH)" 1
igual "siguen los 10" "$(jugando "$ALFA")-$(jugando "$BETA")" "5-4"
DENTRO=$(for n in $ALFA; do [ "$(jugando $n)" = 1 ] && echo $n; done | head -1)
echo "== Con lugar en su equipo tiene 30 s para entrar"
R "sm_team $DENTRO spec" >/dev/null; sleep 14
igual "a los 14 s sigue adentro" "$(adentro $DENTRO)" 1
sleep 21; igual "a los 35 s salió" "$(adentro $DENTRO)" 0
R "sm_team ${BETA%% *} spec" >/dev/null; sleep 8; R "sm_team ${BETA%% *} $([ "$(en "$BETA" 2)" -gt 0 ] && echo t || echo ct)" >/dev/null; sleep 28
igual "el que vuelve a su lado a tiempo no sale" "$(jugando "${BETA%% *}")" 1
for v in 1 2 3 4; do for n in $BETA; do R "sm_slay $n" >/dev/null; done; sleep 9; [ "$(reserva status)" = between ] && break; done
# Los bots pelean mientras se esperan los 30 s: el marcador puede ser cualquiera.
esperar "termina el mapa y suma a la serie" "select b.status = 'between' and jsonb_array_length(m.maps) = 1 from match_bookings b join matches m on m.id = b.match_id where m.id = '$M'" 30
R "bot_add_ct $SUPLENTE" >/dev/null; sleep 2; R "sm_team $SUPLENTE spec" >/dev/null; sleep 9
igual "entre mapas el suplente se puede quedar" "$(adentro $SUPLENTE)" 1
grep -a 'estaba de espectador' "$SM/logs/L$(date +%Y%m%d).log" | tail -3 | cut -c1-170
grep -a -i csstv_reporter "$SM/logs/errors_$(date +%Y%m%d).log" 2>/dev/null | grep -a -v -i licencia | tail -4 | cut -c1-220
