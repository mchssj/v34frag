#!/usr/bin/env bash
# La PCW completa en local: tres cuentas la publican, ofertan, eligen, marcan listos y vetan desde la página; los bots juegan
# el BO3 entero en el servidor local y se mira cada paso en la web (e2e_completa.spec.ts, con capturas en
# web/frontend/e2e/qa/capturas/pcw-completa/). Necesita la base, la API (8787) y la web (5173) locales, y el replanteo 199.
#
#   bash e2e_completa.sh [limpiar|dejar]       Dura unos 9 minutos (60 s de espera entre mapas).
set -u
FIN="${1:-limpiar}"
REPO="$(cd "$(dirname "$0")/../../../.." && pwd)"; SRC="$REPO"; AQUI="$(cd "$(dirname "$0")" && pwd)"
SV="/e/CSS DEDICATED SERVER/server"; CS="$SV/cstrike"; SM="$CS/addons/sourcemod"; CFG="$CS/cfg/sourcemod/csstv_reporter.cfg"
RC="$REPO/docs/bitacora/2026-10-11-qol-servidor/pruebas/rcon.py"; A=127.0.0.1:27098; TMP="$(mktemp -d)"
PW=$(grep -a -m1 '^rcon_password' "$CS/cfg/server.cfg" | sed -E 's/^rcon_password *"?([^" ]*)"?.*/\1/' | tr -d '\r')
P=e2e19900-0000-4000-8000-0000000000
SRV=${P}01; OFI=${P}11; S1=${P}12; S2=${P}13; M=${P}31; TOKEN=tok-e2e199-local
ALFA="Arnold Brett Kurt Kyle Moe Zach Chad Fred Ivan"; BETA="Quade Quintin Rip Norm Hank"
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
create temp table t as select id from teams where id::text like 'e2e199%' or parent_team_id::text like 'e2e199%';
create temp table m as select id from matches where team1 in (select id from t) or team2 in (select id from t) or server_id = '$SRV';
insert into m select id from matches where parent_match_id in (select id from m);
delete from matches where id in (select id from m); delete from teams where id in (select id from t);
delete from match_player_stats where player_id in (select id from players where nick like 'qa199%');
delete from players where nick like 'qa199%'; delete from auth.users where email like 'qa199%@test.local'; delete from game_servers where id = '$SRV';
SQL
}
salir() {
  [ -n "${TICK:-}" ] && kill "$TICK" 2>/dev/null
  rm -f "$REPO/web/frontend/e2e/_qa-completa.tmp.spec.ts"
  [ -n "$PID" ] && powershell.exe -NoProfile -Command "Stop-Process -Id $PID -Force" >/dev/null 2>&1
  sleep 2
  cp "$TMP/rep.cfg" "$CFG"; cp "$TMP/rep.smx" "$SM/plugins/csstv_reporter.smx"
  for f in license.txt mm.txt mm_pw.txt; do rm -f "$SM/data/csstv/$f"; [ -f "$TMP/$f" ] && cp "$TMP/$f" "$SM/data/csstv/$f"; done
  rm -f "$SM"/data/csstv/queue/*
  [ "$FIN" = limpiar ] && { borrar && echo "  Datos de la prueba borrados" || echo "  FALLA: quedaron datos de la prueba (e2e199…)"; }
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
python - "$CFG" "$ANON" "$TOKEN" "$TMP/bots.sql" $ALFA -- $BETA <<'PY'
import sys, re
p, anon, tok, out, *names = sys.argv[1:]
s = open(p, encoding='utf-8', errors='replace').read()
want = {'csstv_api_url': 'http://127.0.0.1:54321/rest/v1/rpc/ingest_server_chunk', 'csstv_api_key': anon, 'csstv_server_token': tok, 'csstv_send': '1',
        'csstv_include_bots': '1', 'csstv_mm': '1', 'csstv_mm_poll': '2', 'csstv_series_next_delay': '60', 'csstv_half_alltalk': '0', 'csstv_demo': '0', 'csstv_clips': '0', 'csstv_claim': '0',
        'csstv_overtime': '0', 'csstv_web_names': '0', 'csstv_abandon_players': '0', 'csstv_lo3': '0', 'csstv_halftime_delay': '1'}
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
eval "$(cd "$REPO/web/backend" && pnpm exec supabase status -o env 2>/dev/null | grep -E '^(API_URL|SERVICE_ROLE_KEY)=')"
case "$API_URL" in http://127.0.0.1:*|http://localhost:*) ;; *) echo "La base no es local"; exit 1;; esac
for n in $ALFA $BETA; do
  curl -s -o /dev/null "$API_URL/auth/v1/admin/users" -H "apikey: $SERVICE_ROLE_KEY" -H "Authorization: Bearer $SERVICE_ROLE_KEY" -H 'Content-Type: application/json' \
    -d "{\"email\":\"qa199$n@test.local\",\"password\":\"qa199-local-$RANDOM$RANDOM\",\"email_confirm\":true,\"user_metadata\":{\"tag\":\"qa199$n\"}}" &
done; wait $(jobs -p)
OFB=${P}14
sql >/dev/null <<SQL || exit 1
$(cat "$TMP/bots.sql")
insert into players (nick, steam_id, user_id) select 'qa199' || nick, sid, (select id from profiles where tag = 'qa199' || nick) from bots
  on conflict do nothing;
update players p set steam_id = b.sid, user_id = pr.id from bots b join profiles pr on pr.tag = 'qa199' || b.nick where p.nick = 'qa199' || b.nick;
insert into teams (id, name, tag, kind, game, owner_id, captain_id)
  select x.id::uuid, x.n, x.t, 'official', 'v34', pr.id, pr.id from (values ('$OFI', 'QA Alfa', 'QAA', 'qa199Arnold'), ('$OFB', 'QA Beta', 'QAB', 'qa199Quade')) x(id, n, t, c) join profiles pr on pr.tag = x.c;
insert into team_members (team_id, player_id, joined_at) select case eq when 'A' then '$OFI'::uuid else '$OFB'::uuid end, p.id, now() from players p join bots b on p.nick = 'qa199' || b.nick
  on conflict do nothing;
insert into vip_memberships (user_id, source, ends_at) select id, 'manual', now() + interval '1 day' from profiles where tag = 'qa199Arnold';
insert into game_servers (id, name, token_hash, active, pcw_enabled, connect_address) values ('$SRV', 'E2E 199', encode(sha256(convert_to('$TOKEN', 'UTF8')), 'hex'), true, true, '127.0.0.1:27098');
SQL
echo "  cuentas: $(sql -c "select count(*) from profiles where tag like 'qa199%'"), miembros: $(sql -c "select string_agg(n::text, ' y ') from (select count(*) n from team_members where team_id in ('$OFI', '$OFB') group by team_id order by 1 desc) q")"
WD=$(cd "$SV" && pwd -W)
PID=$(powershell.exe -NoProfile -Command "(Start-Process -PassThru -WindowStyle Minimized -FilePath '$WD/srcds.exe' -WorkingDirectory '$WD' -ArgumentList '-console -game cstrike -ip 127.0.0.1 -port 27098 -tickrate 66 -insecure +maxplayers 20 +map de_dust2_ob').Id" | tr -d '\r')
esperar "el servidor consulta a la base" "select exists (select 1 from mm_server_state where server_id = '$SRV' and last_poll_at > now() - interval '10 seconds')" 60 || exit 1
# Lo que en producción hace el worker del matchmaking con las reservas (fila, plazos del veto y espera).
( while true; do sql -c "select booking_tick()" >/dev/null 2>&1; sleep 1; done ) & TICK=$!
cp "$AQUI/e2e_completa.spec.ts" "$REPO/web/frontend/e2e/_qa-completa.tmp.spec.ts"
R "log on" >/dev/null
export ALFA BETA SRV RCON="$(cygpath -w "$RC")" PY="$(cygpath -w "$(which python)")" SERVIDOR=$A CLAVE="$PW" OFI_A=$OFI
export CAP_A=$(sql -c "select id from profiles where tag = 'qa199Arnold'") CAP_B=$(sql -c "select id from profiles where tag = 'qa199Quade'")
export MAPAS_SERVIDOR="$(ls "$CS/maps" | sed -n 's/\.bsp$//p' | tr '\n' ' ')"
( cd "$REPO/web/frontend" && pnpm exec playwright test e2e/_qa-completa.tmp.spec.ts --project=chromium --no-deps --output=test-results/qa-completa --reporter=line 2>&1 | grep -E '^PCW|Error:|waiting for|passed|failed|^ +[>]? *[0-9]+ \|' | cut -c1-260 )
grep -a -i csstv_reporter "$SM/logs/errors_$(date +%Y%m%d).log" 2>/dev/null | grep -a -v -i licencia | tail -4 | cut -c1-220
