# El estado de Jugar cuenta las partidas de una cuenta sin leer las de todos: guía de implementación

## Estado

**En producción desde el 2026-12-31 (22:20 UTC)**. La base local quedó sin el `207`. Falta medir una hora pico.

## Medición

| | Hoy | Con el `207` |
|---|---|---|
| Producción, la cuenta de partidas (una cuenta, con `explain`) | 10,7 ms | 1,1 ms |
| Producción, `mm_my_live` sin sala (12 cuentas, justo antes y después) | 34,3 ms, de los que 19 son esto | 14,0 ms, de los que 1,3 son esto |
| Local con el `202`, `mm_my_live` sin sala | 13,3 ms | 4,7 ms |
| Local con el `202`, `mm_my_live` con sala abierta | 51,2 ms | 36,2 ms |

**No es lo que decía el reporte.** Estimaba hasta 160 ms menos sobre una media de 251 ms, pero sin carga la llamada tarda 30 ms: el resto de esa media depende de la carga del momento. El 2026-12-31, por HTTP y con poca gente, la mitad tardaba 0,053 s; el día anterior, 0,157 s. Falta ver cuánto bajó en una hora pico con el [pool de Auth](../2026-12-31-pool-de-auth/).

## Pruebas

- `pruebas/c207.sh` (local, termina en rollback): el mismo número en 811 cuentas (176 con partidas, 351 sin ficha), la misma decisión sobre el anticheat, los mismos permisos, y la inversa deja la función como estaba.
- Con la consulta cambiada a propósito, la prueba falla (85 cuentas distintas).
- En producción, solo lectura: la consulta nueva da el mismo número en las 346 cuentas (190 con partidas).
- Las seis funciones que intervienen y la vista eran idénticas en local y en producción.

## Despliegue (hecho el 2026-12-31, 22:20 UTC)

Solo la base. Corre en una transacción y no reinicia nada:

```bash
ssh ubuntu@<VPS> 'sudo docker exec -i supabase-db psql -U supabase_admin -d postgres -X -v ON_ERROR_STOP=1' < supabase/replanteo/207_partidas_de_la_cuenta.sql
```

**Va como `supabase_admin`:** en producción, las funciones del anticheat son de ese usuario. El primer intento, con `postgres`, dio `must be owner of function ac_user_matches` y no cambió nada.

Antes y después, en producción: el mismo número en las 346 cuentas, y el mismo dueño y permisos. Ningún 5xx de la API en los 35 segundos siguientes. No depende del `205` ni del `206`, que son de otros requerimientos.

## Lo que queda

Con una sala abierta, lo que más pesa son las tarjetas de los 10 jugadores (`mm_player_card` y `mm_meetings`), que el `202` ya mejoró.

## Cómo revertir

La inversa, también como `supabase_admin`. No se pierde ningún dato.
