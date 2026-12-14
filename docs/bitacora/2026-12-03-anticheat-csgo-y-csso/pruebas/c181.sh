# Arma la base c181 (copia local): 176 y 179. Corre la prueba y la ida y vuelta con la inversa.
export PGCLIENTENCODING=UTF8; R=/c/Users/Agus/Documents/v34frag/csgo_port; D=$(cd "$(dirname "$0")" && pwd)
cd /c/csgo_ds/pg; P="./pgsql/bin/psql.exe -p 5499 -U postgres"
dump() { ./pgsql/bin/pg_dump.exe -p 5499 -U postgres -s -d c181 | grep -v '^--' | grep -v '^.\(un\)\?restrict' ; }
$P -qc "drop database if exists c181" && $P -qc "create database c181 template copia_lista"
$P -d c181 -v ON_ERROR_STOP=1 -q -f $R/supabase/178_juegos.sql >/dev/null 2>&1 || { echo "falló el 178"; exit 1; }
dump > /tmp/antes171.sql
$P -d c181 -v ON_ERROR_STOP=1 -q -f $R/supabase/181_anticheat_juegos.sql >/dev/null || { echo "falló el 181"; exit 1; }
$P -d c181 -v ON_ERROR_STOP=1 -q -f $R/supabase/reversas/181_anticheat_juegos.sql >/dev/null || { echo "falló la inversa"; exit 1; }
dump > /tmp/despues171.sql
if diff -q /tmp/antes171.sql /tmp/despues171.sql >/dev/null; then echo "inversa: idéntica"; else echo "inversa: DISTINTA"; diff /tmp/antes171.sql /tmp/despues171.sql | head -20; fi
$P -d c181 -v ON_ERROR_STOP=1 -q -f $R/supabase/181_anticheat_juegos.sql >/dev/null || { echo "falló el 181 otra vez"; exit 1; }
$P -d c181 -q -f $R/pruebas/prueba_181.sql > $D/salida_prueba_181.txt 2>&1; echo "prueba: código $?"
