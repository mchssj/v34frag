#!/usr/bin/env bash
# Corre la 163 y prueba_163.sql en una sola transacción que termina en rollback: no deja nada.
# Uso: probar_163.sh <base>   base = local (la copia local) o vps (producción, por SSH, como supabase_admin).
set -euo pipefail
aqui="$(cd "$(dirname "$0")" && pwd)"
raiz="$(cd "$aqui/../../../.." && pwd)"
mig="$raiz/supabase/replanteo/163_anticheat_por_riesgo.sql"
armar() {
  echo 'begin;'
  sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$mig"
  cat "$aqui/prueba_163.sql"
  echo 'rollback;'
}
case "${1:-}" in
  local) armar | docker exec -i supabase_db_v34frag-api psql -X -q -U supabase_admin -d postgres ;;
  vps)
    env="$raiz/.env"; [[ -f "$env" ]] || env="$(git -C "$raiz" worktree list --porcelain | sed -n '1s/^worktree //p')/.env"
    host="$(grep -E '^VPS_HOST=' "$env" | tail -1 | cut -d= -f2- | tr -d '"\r')"
    ssh="${SSH:-/c/Windows/System32/OpenSSH/ssh.exe}"
    armar | "$ssh" -o BatchMode=yes "ubuntu@$host" "sudo docker exec -i supabase-db psql -X -q -U supabase_admin -d postgres" ;;
  *) echo "Uso: $0 <local|vps>" >&2; exit 1 ;;
esac
