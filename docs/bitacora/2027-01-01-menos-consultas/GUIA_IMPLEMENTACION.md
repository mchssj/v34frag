# Menos consultas a la base desde el menú, Jugar y el matchmaking: guía de implementación

## Estado

**En producción desde el 2027-01-01** (`53501cb9`): el `208`, la API (20:20 UTC) y la web. La base local quedó sin el `208`. Falta medir una hora pico.

## Qué se ahorra

Calculado, sin medir en producción:

| | Antes | Después |
|---|---|---|
| Consultas a la base por cada `GET /matches` (sin contar las fichas de las filas) | 5 | 1 |
| Pedidos del panel de Jugar, por hora y pestaña, sin partidas en vivo | 480 | 156 |
| Limpieza de `mm_queue_log` en cada vuelta de `mm_tick` (local, 16.000 filas) | 5,45 ms | 0,02 ms |

Según el reporte del 2026-12-30, los contadores eran el 3,5 % del trabajo de la base, y el ranking y mis partidas de Jugar, hasta el 12 %. `mm_tick` usa 1,3 % de un núcleo: el `208` es una mejora chica.

## Pruebas

- API: 890 unitarias, bien. Nueva: `GET /matches` hace una sola consulta.
- Web: 1034 unitarias, bien. Nueva: cuándo se refresca cada parte del panel.
- Tipos y lint: bien.
- Integración (`pendientes-frontend` y `vip-extras`): 21, bien. Una esperaba un equipo sin `game`, que se devuelve desde CS:GO: era de antes y se corrigió.
- `pruebas/c208.sh` (termina en rollback): usa el índice, borra las 40 vencidas y ninguna más, y la inversa lo saca.
- En el navegador, con una cuenta con partidas y adelantando el reloj: en 4 minutos, "En vivo" 8 pedidos y ranking y mis partidas ninguno; pasados los 5 minutos, uno de cada. Jugar, Partidas e Inicio, sin errores.
- **Sin probar en el navegador:** que mis partidas se actualicen al terminar una partida real (lo cubre una prueba unitaria).

## En qué se apartó del plan

`mm_tick` no se toca: un índice logra lo mismo que limpiar una vez por hora, sin cambiar la función de la que dependen los plazos.

## Despliegue (hecho)

1. Base: el `208`. Crea el índice en una tabla de unas 16.000 filas.
2. API y web, en cualquier orden. Las pestañas abiertas con la web vieja no usan `counts`.

En producción, la limpieza pasó de 6,1 a 0,03 ms. Sin salas abiertas; las 7 personas en cola siguieron en cola. Un solo 502 al reiniciar la API.

## Cómo revertir

La API y la web, a la versión anterior, y la inversa del `208`.
