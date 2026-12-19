# El 2 vs 2 de CS:GO en modo Wingman: documentación

## Qué hace

Una sala de 2 por equipo de CS:GO se juega en modo Wingman: los mapas grandes cargan su versión reducida, van 16 rondas y **un 8-8 termina en empate**. El 5 vs 5 sigue igual.

```mermaid
flowchart TD
  S[El servidor toma la sala] --> N{¿2 por equipo?}
  N -- sí --> W[game_mode 2]
  N -- no --> C[game_mode 1]
  W & C --> M{¿Ya está en ese mapa y en ese modo?}
  M -- no --> L[Carga el mapa]
  M -- sí --> J[Calentamiento]
  L --> J --> P[Cuchillo y partida]
  P --> F[Suelta la sala: vuelve game_mode 1]
```

## Reglas

| | 2 vs 2 | 5 vs 5 |
|---|---|---|
| Rondas | 16, cambio de lado a las 8, gana el primero en llegar a 9 | 30, gana el primero en llegar a 16 |
| Empate | 8-8 termina empatada | Prórroga |
| Tiempo de ronda | 1:30 | 1:45 |
| `!gg` | 5 rondas abajo | 8 rondas abajo |
| ELO | Sin ELO por ahora ([`195`](../2026-12-19-modo-sin-elo/)) | Con ELO de CS:GO |

- **Mapas (7):** Cobblestone, Inferno, Lake, Overpass, Shortdust, Shortnuke y Vertigo.
- **Cuchillo, pausas, abandono y reemplazos:** iguales.
- **Mismo mapa, otro modo:** si el servidor está en Inferno de 5 vs 5 y entra una sala de 2 vs 2 en Inferno, recarga el mapa. Lo intenta una vez: si el juego no acepta el modo, lo anota en el log y se juega así.
- **`!live mrN`** sigue mandando sobre las rondas, también en un 2 vs 2.

## Piezas

- **`csstv/wingman.inc`** (reporter `2.14.0-juegos`): decide el modo y las reglas. Cvars `csstv_2v2_maxrounds`, `csstv_2v2_overtime` y `csstv_2v2_gg_min_diff`.
- **`cfg/gamemode_competitive2v2_server.cfg`**: el equivalente de `gamemode_competitive_server.cfg` para este modo. Sin él, CS:GO cambiaría de lado y terminaría la partida por su cuenta.
- **Replanteo `196`**: los 7 mapas del modo. Borra los prevetos de los mapas que salen.
- **Web:** una sala terminada 8-8 dice **EMPATE** en vez de tratarse como si siguiera en juego. En la base queda sin ganador.

## Qué cambia para cada rol

- **Jugador:** las reglas y los mapas del 2 vs 2. Manual: [`jugar-en-csgo.md`](../../manual/jugador/jugar-en-csgo.md) y [`buscar-partida.md`](../../manual/jugador/buscar-partida.md).
- **Los demás roles:** sin cambios. No hay comandos nuevos.

## Términos y privacidad

Sin cambios: no hay datos nuevos, pagos ni sanciones distintas.
