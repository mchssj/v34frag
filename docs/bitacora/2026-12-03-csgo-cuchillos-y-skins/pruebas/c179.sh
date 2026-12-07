export PGCLIENTENCODING=UTF8; R=/c/Users/Agus/Documents/v34frag/csgo_port
cd /c/csgo_ds/pg; P="./pgsql/bin/psql.exe -p 5499 -U postgres"
$P -qc "drop database if exists c179" && $P -qc "create database c179 template copia_lista"
$P -d c179 -v ON_ERROR_STOP=1 -q -f $R/supabase/178_juegos.sql >/dev/null 2>&1 && echo "178 ok"
$P -d c179 -v ON_ERROR_STOP=1 -q -f $R/supabase/179_cuchillos_y_skins.sql 2>&1 | grep -iE "error|psql:"
$P -d c179 -v ON_ERROR_STOP=1 -q -f $R/skins/catalogo_csgo.sql 2>&1 | grep -iE "error|psql:"
echo "179 y catálogo ok"
