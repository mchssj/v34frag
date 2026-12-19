# Plan: el 2 vs 2 de CS:GO en modo Wingman

> Planeación original. Estado: **aprobado** por Daniel el 2026-12-19, con un cambio: el 2 vs 2 no tiene prórroga.

Pedido por Daniel el 2026-12-19: que el 2 vs 2 use los mapas que CS:GO trae para ese modo. El 2 vs 2 va sin ELO ([`2026-12-19-modo-sin-elo`](../2026-12-19-modo-sin-elo/)).

## Cómo está hoy

- El pool del 2 vs 2 es el viejo del 5 vs 5: Ancient, Anubis, Inferno, Mirage, Nuke, Overpass y Vertigo.
- El servidor arranca siempre en competitivo (`game_type 0`, `game_mode 1`). Inferno, Overpass, Cobblestone y Vertigo traen una versión reducida (zonas cerradas, otras apariciones y un solo sitio de bomba), pero el mapa la activa **al cargar** y solo con `game_mode 2`.
- El reporter juega todo a 30 rondas (`csstv_maxrounds`), también un 2 vs 2.
- Si el servidor ya está en el mapa de la sala, `Mm_GoToMap` no lo recarga: después de un 5 vs 5 en Inferno, un 2 vs 2 en Inferno quedaría con el mapa completo, y al revés.

## Qué va a hacer

### 1. Mapas

| Mapa | Tipo |
|---|---|
| Shortnuke, Shortdust, Lake | Hechos chicos |
| Inferno, Overpass, Vertigo, Cobblestone | Versión reducida, con Wingman |

Son 7, todos instalados en el CS:GO #1. Daniel nombró Dust 1: no está en el servidor ni entre los de este modo; va **Shortdust** (un recorte de Dust 2). Lake completa el número impar. Quedan afuera Boyard, Chalice y Train, que también sirven.

### 2. Reporter de CS:GO

- **Modo según la sala:** con 4 jugadores en los planteles (2 por equipo), `game_mode 2`; con cualquier otro número, `1`. El plugin ya recibe los planteles: no cambian la base ni la API.
- **Antes de cargar el mapa**, en los tres lugares que lo cambian (sala, mapa siguiente de una serie y votación de mapa).
- **Recarga si el mapa es el mismo pero el modo no.** El plugin recuerda con qué modo se cargó el mapa actual.
- **Vuelta a competitivo** al soltar la sala, para el próximo mapa.
- Solo en CS:GO: el reporter de v34 no cambia.

```mermaid
flowchart TD
  A[Llega la sala] --> B{¿2 por equipo?}
  B -->|sí| C[Modo Wingman]
  B -->|no| D[Modo competitivo]
  C --> E{¿Mismo mapa y mismo modo?}
  D --> E
  E -->|no| F[Carga el mapa]
  E -->|sí| G[Calentamiento]
  F --> G
```

### 3. Reglas

| Regla | 5 vs 5 | 2 vs 2 |
|---|---|---|
| Rondas | 30, gana el que llega a 16 | **16**, gana el que llega a 9 |
| Prórroga | MR3 | **No hay**: 8-8 es empate (Daniel) |
| Tiempo de ronda | 1:45 | **1:30**, el del juego |
| Rendirse (`!gg`) | 8 rondas abajo | **5** rondas abajo |
| Cuchillo, pausas, abandono y anticheat | — | Igual que el 5 vs 5 |

- `gamemode_competitive2v2_server.cfg`, nuevo: lo mismo que `gamemode_competitive_server.cfg`. Sin él, CS:GO cambia de lado y termina la partida por su cuenta en ese modo.
- `csstv/live_2v2.cfg`, nuevo, después de `live_mm.cfg`. Al volver a un 5 vs 5 se reponen los valores de siempre.

### 4. Base

Replanteo `196`: agrega Shortnuke, Shortdust y Lake al catálogo de CS:GO y cambia el pool de `csgo_2v2`. Los prevetos de mapas que salen se borran (hoy no hay ninguno). Con su inversa.

## Riesgos

| Riesgo | Cómo se cubre |
|---|---|
| Wingman declara 4 lugares como máximo: podrían no entrar SourceTV, un admin o un reemplazo | Comprobarlo en local; si pasa, ajustar los lugares del servidor |
| Que el servidor quede en Wingman para un 5 vs 5 | El modo se fija en cada sala y se recarga si no coincide; se prueba en los dos sentidos |
| Algo que en la web o en los plugins suponga 30 rondas (HUD, encabezado de ronda, en vivo, reemplazos) | El total ya viaja con la partida (`max_rounds`); se revisa cada pantalla |
| Un solo servidor: mientras hay un 2 vs 2 no hay 5 vs 5 | Fuera de este plan |

## Pruebas

1. **Servidor local, con bots** (lo enciende Daniel): los 7 mapas; una partida entera a 16 rondas con medio tiempo a las 8, y otra que termine 8-8 en empate.
2. **Los cambios de modo:** 5 vs 5 → 2 vs 2 → 5 vs 5 en el mismo mapa (Inferno), mirando que se cierren y se abran las zonas.
3. **Resultado:** llega como de CS:GO, sin mover el ELO. Rendirse, abandono y reemplazo.
4. **En el CS:GO #1**, con 4 personas, antes de abrirlo a todos.

## Despliegue

1. Reporter y cfg al CS:GO #1 por la API del panel, sin nadie jugando, y cambio de mapa para cargarlos. **Con la confirmación de Daniel en el momento.**
2. Base (`196`), con ensayo.
3. Encender el modo en Administración › Matchmaking: lo decide Daniel.

Los servidores de v34 no se tocan.

## Manual, términos y privacidad

`jugador/jugar-en-csgo.md` y `jugador/buscar-partida.md`: mapas, rondas y que el 2 vs 2 no da ELO. Términos y privacidad, sin cambios.
