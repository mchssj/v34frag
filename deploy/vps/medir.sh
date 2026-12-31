#!/usr/bin/env bash
# CMLeague: mide el rendimiento en producción, solo lectura (docs/bitacora/2026-12-30-agente-rendimiento).
# Uso: deploy/vps/medir.sh [horas]   (por defecto 6; el log de la base cubre unas 18)
# Manda medir.py por la entrada estándar: no deja nada instalado en el VPS. Una sola conexión SSH (ufw corta a más de 6 en 30 s).
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
horas="${1:-6}"
[[ "$horas" =~ ^[1-9][0-9]?$ ]] || { echo "Uso: $0 [horas, de 1 a 99]" >&2; exit 1; }

HOST="${VPS_HOST:-$(grep -E '^VPS_HOST=' "$RAIZ/.env" | tail -1 | cut -d= -f2- | tr -d '"\r')}"
[[ -n "$HOST" ]] || { echo "Falta VPS_HOST (entorno o .env)." >&2; exit 1; }
if [[ -z "${SSH:-}" ]]; then
  if [[ -x /c/Windows/System32/OpenSSH/ssh.exe ]]; then SSH=/c/Windows/System32/OpenSSH/ssh.exe; else SSH=ssh; fi
fi

# Las rutas de la API salen del contrato: lo que no está ahí se junta en "(otra)", para no mostrar nombres ni ids.
rutas="$(grep -oE '^    "/[^"]*"' "$RAIZ/web/frontend/src/api/schema.d.ts" | tr -d ' ' | paste -sd, -)"
[[ -n "$rutas" ]] || { echo "No encontré las rutas en schema.d.ts." >&2; exit 1; }

{ echo "RUTAS = [$rutas]"; cat "$RAIZ/deploy/vps/medir.py"; } |
  "$SSH" -o BatchMode=yes -o ConnectTimeout=15 "ubuntu@$HOST" "sudo nice -n 19 ionice -c3 python3 -I - $horas"
