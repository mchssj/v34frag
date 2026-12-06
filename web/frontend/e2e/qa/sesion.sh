#!/usr/bin/env bash
# Sesión del frontend para entrar como un rol en la copia LOCAL (Supabase de Docker), sin contraseña.
# Uso: bash e2e/qa/sesion.sh <admin|moderator|support|organizer|user|tag|uuid>
#   -> imprime {"accessToken","refreshToken","expiresAt"} (lo que la web guarda en localStorage "csstv.session").
# Con un rol toma la primera cuenta de ese rol (por tag); con un tag o un uuid, esa cuenta.
# Solo funciona contra la Supabase local: se niega si API_URL no es localhost.
set -euo pipefail
ARG="${1:?Uso: sesion.sh <rol|tag|uuid>}"
DB=supabase_db_v34frag-api
cd "$(dirname "$0")/../../../backend"
eval "$(pnpm exec supabase status -o env 2>/dev/null | grep -E '^(API_URL|SERVICE_ROLE_KEY|ANON_KEY)=')"
case "$API_URL" in http://127.0.0.1:*|http://localhost:*) ;; *) echo "sesion.sh: API_URL no es local ($API_URL)" >&2; exit 1;; esac
q() { docker exec -i "$DB" psql -U postgres -At -v ON_ERROR_STOP=1 -c "$1"; }
esc=${ARG//\'/\'\'}
case "$ARG" in
  admin|moderator|support|organizer|user)
    uid=$(q "select id from profiles where role = '$esc' order by tag limit 1") ;;
  *-*-*-*-*) uid="$ARG" ;;
  *) uid=$(q "select id from profiles where tag = '$esc' limit 1") ;;
esac
[ -n "$uid" ] || { echo "sesion.sh: no hay cuenta para '$ARG'" >&2; exit 1; }
email=$(q "select email from auth.users where id = '$uid'")
hash=$(curl -s "$API_URL/auth/v1/admin/generate_link" -H "apikey: $SERVICE_ROLE_KEY" -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
  -H 'Content-Type: application/json' -d "{\"type\":\"magiclink\",\"email\":\"$email\"}" \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);process.stdout.write(j.hashed_token||j.properties?.hashed_token||"")})')
curl -s "$API_URL/auth/v1/verify" -H "apikey: $ANON_KEY" -H 'Content-Type: application/json' -d "{\"type\":\"magiclink\",\"token_hash\":\"$hash\"}" \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);if(!j.access_token){console.error("sesion.sh: Auth no dio sesión");process.exit(1)}console.log(JSON.stringify({accessToken:j.access_token,refreshToken:j.refresh_token,expiresAt:j.expires_at*1000}))})'
