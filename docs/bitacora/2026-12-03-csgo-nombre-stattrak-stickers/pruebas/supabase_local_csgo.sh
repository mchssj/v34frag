# Carga lo de CS:GO (176 a 180 y los catálogos) en la Supabase LOCAL de Docker (pnpm db:start de web/backend) y le avisa a
# PostgREST. Nunca toca la base real: el contenedor es el de la Supabase local.
set -euo pipefail
R=/c/Users/Agus/Documents/v34frag/csgo_port
C=supabase_db_v34frag-api
for f in supabase/178_juegos.sql supabase/179_cuchillos_y_skins.sql skins/catalogo_csgo.sql supabase/180_elo_por_juego.sql \
         supabase/181_anticheat_juegos.sql supabase/182_nombre_stattrak_stickers.sql skins/catalogo_stickers.sql; do
  echo "  $f"
  docker exec -i $C psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q < "$R/$f" >/dev/null
done
docker exec -i $C psql -U postgres -d postgres -q -c "notify pgrst, 'reload schema';"
docker exec -i $C psql -U postgres -d postgres -At -c "select kind, count(*) from shop_items where game = 'csgo' group by 1 order by 1"
