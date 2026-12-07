# Arma la base c182 (copia local): 176, 177 con su catálogo y 180 con sus stickers.
export PGCLIENTENCODING=UTF8; R=/c/Users/Agus/Documents/v34frag/csgo_port
cd /c/csgo_ds/pg; P="./pgsql/bin/psql.exe -p 5499 -U postgres"
$P -qc "drop database if exists c182" && $P -qc "create database c182 template copia_lista"
for f in supabase/178_juegos.sql supabase/179_cuchillos_y_skins.sql skins/catalogo_csgo.sql supabase/182_nombre_stattrak_stickers.sql skins/catalogo_stickers.sql; do
  $P -d c182 -v ON_ERROR_STOP=1 -q -f $R/$f >/dev/null 2>&1 || { echo "falló $f"; exit 1; }
done
echo "c182 lista: $($P -d c182 -Atc "select count(*) from shop_items where kind = 'weapon_sticker'") stickers"
