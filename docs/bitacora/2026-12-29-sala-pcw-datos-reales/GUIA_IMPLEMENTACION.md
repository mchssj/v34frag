# La sala de una PCW muestra solo lo que sabe: guía

## Estado

**En producción desde el 2026-12-29** (20:25 a 20:27 UTC, commit `6f96e057`, respaldo `20261229T201940Z`, replanteos probados antes con `rollback`).

## Despliegue

1. **Base**, con respaldo y `lock_timeout`: `200` y `201` (independientes entre sí).
2. **API** y después **web**, en la misma tanda: la web nueva lee `favorites` de `GET /me/clips`.

Con la API o la base anteriores, la sala no muestra ningún escudo de anticheat.

## Pruebas (2026-12-29)

- **Base:** ida y vuelta: `match_booking` vuelve a ser idéntica.
- **Navegador:** la PCW de la prueba completa, puesta en vivo un momento en la copia local (5 y 4 en su lado, un solo jugador con el agente abierto): un escudo, ningún punto, solo el chat general (y envía), y "En juego" en la serie.
- `features/pcw/lib/room.test.ts` y las pruebas de la web y la API.

No se probó con jugadores ni con el agente real.

## Cómo revertir

API y web anteriores, y la inversa del `201`.
