# Menos consultas a la base desde el menú, Jugar y el matchmaking: documentación

## Qué hace

- **`GET /api/v1/matches`** ya no devuelve `counts` (partidas por tipo). Ninguna pantalla lo usaba y cada pedido hacía 4 conteos de más. Lo piden el contador "en vivo" del menú, el Inicio, Partidas, PCW y los equipos.
- **El panel de Jugar** pide cada parte según cuánto cambia:

| Parte | Cada cuánto |
|---|---|
| En vivo | 30 segundos |
| Mis partidas y el ranking | 5 minutos, y apenas termina una partida propia |
| Catálogo de mapas | Junto con mis partidas, y con "En vivo" solo si hay algo en vivo |

- **`mm_tick`** sigue cada 2 segundos. La limpieza de `mm_queue_log` (180 días) usa un índice en lugar de leer la tabla entera (replanteo `208`).

```mermaid
flowchart LR
  J[Jugar abierto] -->|30 s| V[En vivo]
  J -->|5 min o al terminar una partida| R[Ranking y mis partidas]
```

Cuándo terminó una partida lo dice `last_lobby_ref.rev` del estado, que ya llega por el socket.

## Qué cambia para cada rol

| Rol | Cambio |
|---|---|
| Jugador | En Jugar, los 5 primeros del ranking pueden verse hasta 5 minutos atrasados. Ranking sigue igual |

Sin cambios en el manual: no cambia ninguna tarea.

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Listado de partidas | `web/backend/src/routes/matches.ts` |
| Panel de Jugar | `liveOptions` y `feedOptions`, en `web/frontend/src/features/matchmaking/queries.ts` |
| Índice | `supabase/replanteo/208_indice_limpieza_de_la_cola.sql` |
