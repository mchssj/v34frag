# La cola de cada juego por separado: documentación

## Qué hace

En **Jugar** y en la tarjeta de **Inicio**, cuántos buscan, quiénes son, los jugadores activos, los niveles, las partidas en vivo y los servidores son los del juego elegido arriba. Antes sumaban todos los juegos.

```mermaid
flowchart LR
  Q[mm_queue y salas] --> F[mm_queue_by_game]
  F --> L[mm_my_live: al cargar]
  F --> S[mm_summary: aviso queue.changed]
  L --> G[stateOfGame: juego elegido]
  S --> G
  G --> J[Jugar e Inicio]
```

## Reglas

- **Activos:** quienes buscan o están en una sala abierta de ese juego.
- **Lista de quiénes buscan:** hasta 50 por juego. Con un tope común, la cola de uno podía tapar la del otro.
- **Los totales de siempre** (`queue_size`, `active_players`, `live_matches`, niveles) siguen sumando todos: los usa la web desplegada.
- **"Buscando" es del juego de la cola (Daniel, 2026-12-19):** buscando en CS:GO, con v34 elegido no sale "Buscando" en la barra de arriba, el título de la pestaña, Inicio ni Jugar; vuelve al elegir CS:GO. La cuenta sigue en la cola, y la partida encontrada salta igual con cualquier juego elegido.
- **Una sola cola por cuenta:** la base ignora a quien ya está en una. Por eso, en Jugar del otro juego, en lugar de "Buscar partida" sale "Estás en la cola de CS:GO 2v2" con un botón para dejarla.
- **Puesto en la cola (Inicio):** sobre los que buscan en el mismo modo.

## Dónde está

| Qué | Archivo |
|---|---|
| Base | `csgo_port/supabase/191_cola_por_juego.sql` y su inversa en `reversas/` |
| Web | `features/matchmaking/{labels,queries,types}.ts` (`queueOfGame`), `{PlayPage,PlayBar,MatchAlerts}.tsx` y `features/home/components/PlayCard.tsx` |

La API no cambia: pasa lo que devuelve la base.

## Qué cambia para cada rol

Todos ven la cola del juego elegido. Manual: `jugador/buscar-partida.md`, qué pasa con "Buscando" al cambiar de juego.

## Términos y privacidad

Sin cambios: no hay datos nuevos.
