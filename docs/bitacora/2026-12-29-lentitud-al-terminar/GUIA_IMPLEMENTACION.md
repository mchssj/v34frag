# La web se traba al terminar una partida: guía de implementación

## Estado

**Desplegado el 2026-12-30** (base a las 06:24 UTC; API y web `8df1f3c518e3`). Falta medir el próximo final de partida. La base local quedó sin el `202`.

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/202_lentitud_al_terminar.sql` | Nuevo: vista, tres funciones, política e índice |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/202_lentitud_al_terminar.sql` | Nuevo: la inversa |
| `web/backend/src/routes/matches.ts`, `web/backend/src/schemas/matches.ts` | `photo_url` en cada jugador del detalle |
| `web/frontend/src/api/schema.d.ts` | El campo nuevo (a mano, igual a lo que genera `gen:api`) |
| `web/frontend/src/features/mixes/lib/room.ts`, `components/MixHighlights.tsx` | La foto sale de la partida, sin pedir perfiles |
| `web/backend/test/integration/mixes-perfil-ranking.test.ts`, `MixHighlights.test.tsx` | Pruebas de la foto y su privacidad |

## Despliegue (hecho el 2026-12-30)

Sin una sala terminando en ese momento. El orden importa solo entre la API y la web: con la API vieja, los destacados salen con las iniciales.

1. Respaldo de la base del VPS.
2. El `202` por el túnel, como los anteriores. Corre en una transacción y corta a los 5 s si no consigue los bloqueos: si pasa, se repite.
3. API y después web, con `deploy/vps/desplegar.sh` desde un árbol limpio.
4. `select pg_stat_statements_reset();`, para medir desde cero.
5. En el próximo final de partida, comparar con la tabla de "Medición".

No toca los servidores de juego (#1 a #4 ni el de CS:GO).

Resultado:

- Respaldo antes de empezar: `~/respaldos/antes_202_203_202612300622.sql.gz` en el VPS (`public` e `interno`, sin los registros del anticheat).
- En producción, antes y después del `202` y el `203`: iguales los clutches (350 filas), el ELO de todas las fichas, 20 tarjetas y las partidas que ven un admin y alguien sin sesión.
- `GET /players/{id}`: de unos 2 s a 0,04-0,06 s, medido en el VPS sin carga.
- No había salas abiertas durante el reinicio de la API. El chequeo de justo antes falló por un error de comillas; se comprobó después, en la base.
- `pg_stat_statements` en cero desde las 06:24 UTC.

## Medición

En producción, antes (37 finales del 2026-12-26 al 2026-12-29, log de Caddy de la API):

| | 5 a 1 min antes | Primer minuto |
|---|---|---|
| Mitad de los pedidos | 0,05 s | 0,50 s |
| 10 % más lento | 0,53 s | 7,54 s |
| `GET /players/{id}` con 503 | 0 | 294 de 714 |

Ráfaga simulada: 310 pedidos con la mezcla real del primer minuto y 10 conexiones, contra una copia de la base local con la CPU limitada para igualar a la del VPS. No incluye la API ni la web. Se midió con un segundo índice, que después se descartó.

| Versión | Hasta contestar todo |
|---|---|
| Hoy | 22,5 y 22,9 s |
| Hoy con el doble de CPU | 12,5 s |
| Hoy sin pedir perfiles para las fotos | 16,2 s |
| Clutches | 15,2 s |
| Clutches y tarjeta | 9,7 s |
| Todo lo de la base | 7,2 y 7,7 s |

La consulta de clutches, suelta y en producción: de 1.160 a 5 ms, con las mismas filas.

## Pruebas

### Base (local, `pruebas/c202.sh`, termina en rollback)

- Los clutches de todas las fichas y juegos son iguales.
- 416 tarjetas iguales, salvo el mapa favorito en un empate, que mantiene el mismo porcentaje.
- El ELO de todas las fichas y los permisos de las funciones son iguales.
- Con torneos en pruebas y sin aprobar, ven exactamente las mismas partidas: admin, moderador, soporte, el organizador dueño, otro organizador, un jugador y alguien sin sesión.
- La inversa deja las definiciones como estaban.

### API y web

- Tipos de la API y la web, y lint de `features/mixes`: bien.
- Unitarias: 884 de la API y 1004 de la web, bien.
- Integración con el `202` aplicado (6 archivos): 34 de 36. Las 2 que fallan son anteriores:
  - `mixes-perfil-ranking`, "listado único": espera la TV sin sesión, que el replanteo `177` ocultó. La prueba quedó vieja.
  - `historicos-testing`, "solo admin o moderador": falla igual sin el `202`. Es una falla real, ver "Incidentes".

## En qué se apartó del plan

Ninguno.

## Incidentes durante las pruebas

**Aparte de este cambio** (arreglado en el replanteo `203`, [`2026-12-29-listado-de-torneos-ocultos`](../2026-12-29-listado-de-torneos-ocultos/)): el replanteo `185` recreó la vista `event_list` sin `security_invoker`, y en producción está igual. El listado `GET /events` muestra a cualquiera los torneos en pruebas, pendientes o rechazados (el detalle sigue dando 404). El 2026-12-29 no había ninguno en pruebas en producción.

## Cómo revertir

1. La web y la API, a la versión anterior.
2. La inversa: `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/202_lentitud_al_terminar.sql`. No se pierde ningún dato.
