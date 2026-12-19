# La cola de cada juego por separado: plan

## Pedido

Daniel, 2026-12-18, probando CS:GO en local: "los jugadores activos de la cola que salen en css y csgo son los mismos, debería ser una lista diferente dependiendo de los que estén buscando en cada juego".

## Causa

- `mm_my_live` y `mm_summary` cuentan toda la cola, sin mirar el juego del modo.
- El aviso en vivo `queue.changed` no trae los servidores de cada juego: al llegar uno, Jugar muestra los de todos.

## Qué se hace

1. **Base (replanteo 191):** `queue_by_game` en las dos funciones, con cuántos buscan, activos, en vivo y niveles de cada juego, y `servers.by_game` en el aviso. Lo que ya había no cambia, para no romper la web desplegada.
2. **Web:** `stateOfGame` usa lo del juego elegido. Sirve para Jugar y para la tarjeta de Inicio.

Solo en local, en la rama `feat/steam-csgo`.
