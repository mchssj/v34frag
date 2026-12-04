# Arma la base c172 (copia local): 168, 169 con su catálogo y 172 con sus stickers.
export PGCLIENTENCODING=UTF8; R=/c/Users/Agus/Documents/v34frag/csgo_port
cd /c/csgo_ds/pg; P="./pgsql/bin/psql.exe -p 5499 -U postgres"
$P -qc "drop database if exists c172" && $P -qc "create database c172 template copia_lista"
for f in supabase/168_juegos.sql supabase/169_cuchillos_y_skins.sql skins/catalogo_csgo.sql supabase/172_nombre_stattrak_stickers.sql skins/catalogo_stickers.sql; do
  $P -d c172 -v ON_ERROR_STOP=1 -q -f $R/$f >/dev/null 2>&1 || { echo "falló $f"; exit 1; }
done
echo "c172 lista: $($P -d c172 -Atc "select count(*) from shop_items where kind = 'weapon_sticker'") stickers"
