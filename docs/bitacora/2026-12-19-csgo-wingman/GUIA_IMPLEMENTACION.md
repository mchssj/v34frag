# El 2 vs 2 de CS:GO en modo Wingman: guía de implementación

**Estado (2026-12-19): en producción, con los modos de CS:GO apagados.** CS:GO #1 con el reporter `2.14.0-juegos` (el plugin, los dos `gamemode_competitive*_server.cfg` y los 3 cvars, cargados con un cambio de mapa y sin nadie dentro), replanteo `196` (ensayo limpio) y web `4c290377186b`. Ahí mismo se comprobó que Inferno carga en modo Wingman. Respaldo de los archivos anteriores en la PC de Daniel: `E:\csgo_ds\respaldo-csgo1-2026-12-19`.

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/scripting/csstv/wingman.inc` | Nuevo: modo del mapa y reglas del 2 vs 2 |
| `csgo_port/scripting/csstv_reporter.sp`, `csstv/mm.inc`, `maps.inc`, `gg.inc`, `status.inc`, `tips.inc` | Lo usan. Versión `2.14.0-juegos` |
| `csgo_port/plugins/csstv_reporter.smx` | Compilado con `spcomp` 1.12.0.7264 |
| `csgo_port/servidor/csgo/cfg/gamemode_competitive2v2_server.cfg` | Nuevo |
| `csstv_reporter.cfg` (los dos de `csgo_port`) | Los 3 cvars nuevos |
| `csgo_port/supabase/196_mapas_wingman.sql` y su reversa | Mapas del modo |
| `web/frontend/src/features/matchmaking/room/` (`roomData.ts`, `RoomHeader.tsx`) | Empate en la sala |

## Pruebas hechas

- El plugin compila sin avisos.
- [`pruebas/prueba_empate.sql`](pruebas/prueba_empate.sql): una partida 8-8 cierra su sala sin ganador, sin ELO y sin sanciones. La inversa del `196` devuelve los mapas de antes.
- Web: tipos, estilo y 174 pruebas de salas y mixes.

## Fallos encontrados al probar (corregidos)

- **Jugador sin armas (también en el 5 vs 5).** Cuando el plugin ponía a alguien en su equipo, le daba un modelo al azar con la numeración de v34 (CT de 5 a 8). En CS:GO la clase 5 es de terrorista: con ella, el CT no reaparecía en los reinicios de ronda y quedaba vivo y sin armas, 1 de cada 4 veces. Ahora usa 6 a 9. Antes: 5 fallos, todos con la clase 5. Después: 11 cargas bien (8 de 2 vs 2 y 3 de 5 vs 5). Probado solo en CT.
- **Ronda que se reiniciaba cada 4 segundos.** CS:GO pone `bot_quota 1` en cada reinicio, el plugin sacaba al bot y el juego metía otro. Ahora va `bot_quota 0` en los dos `gamemode_competitive*_server.cfg` y el plugin no mueve bots.

## Prueba en el servidor local

**Resultados (Daniel, 2026-12-19):**

- Inferno, Overpass, Vertigo y Cobblestone salen reducidos. Los 7 mapas cargan en modo Wingman y dan armas.
- El cambio a 5 vs 5 y de vuelta en el mismo mapa recarga bien.
- Entraron 7 jugadores (Daniel y 6 bots) más SourceTV: los 4 lugares de `gamemodes.txt` no se aplican.
- Partida de 2 rondas en Cobblestone: terminó 1-1, sin prórroga. La sala quedó terminada y sin ganador, el ELO no cambió y el servidor volvió a competitivo.
- **Sin probar:** una partida entera de 16 rondas, 4 personas reales, `!ready` con la sala completa, `!gg`, y las armas al entrar de terrorista desde la sala.

Para repetirlo, `csstv_mm` tiene que estar en `1` en el `csstv_reporter.cfg` local; quedó en `0`.


Encenderlo como dice [`csgo_port/servidor/README.md`](../../../csgo_port/servidor/README.md). La sala se crea con [`pruebas/sala_local.sh`](pruebas/sala_local.sh).

1. `sala_local.sh csgo_2v2 de_inferno`: el servidor pasa a Inferno reducido. En el log, `Mapa de_inferno cargado en modo Wingman`.
2. `sala_local.sh csgo_5v5 de_inferno`: recarga el mismo mapa, completo.
3. `sala_local.sh csgo_2v2 de_inferno`: vuelve al reducido.
4. Los otros 6 mapas del 2 vs 2.
5. Con bots, `!live mr1`: son 2 rondas; con 1-1 tiene que terminar en empate, sin prórroga.
6. `!status` en una sala de 2 vs 2: 16 rondas y sin prórroga.
7. **Lugares:** `gamemodes.txt` declara 4 para este modo. Hay que ver que entren más (SourceTV, un admin, un reemplazo).

## Despliegue

Con CS:GO #1 vacío y sin sala, y con la aprobación de Daniel:

1. Por la API del panel (`38935e89`): `csstv_reporter.smx`, los dos `gamemode_competitive*_server.cfg` y los 3 cvars. Cargan con el próximo cambio de mapa.
2. Base: `196`, primero en ensayo con `rollback`.
3. Web.
4. Una partida real con 4 personas, y después encender `csgo_2v2` en Administración › Matchmaking.

Los servidores de v34 (#1 a #4) no llevan nada de esto.

## Reversión

Poner el `.smx` anterior (`2.13.4-juegos`), borrar `gamemode_competitive2v2_server.cfg` y correr `reversas/196_mapas_wingman.sql`.

## En qué se apartó del plan

- Las 16 rondas, el empate y el `!gg` van en cvars del plugin, no en un `csstv/live_2v2.cfg`: `live.cfg` se ejecuta al empezar, y los textos del calentamiento (`!status`, consejos) ya necesitan esos números.
- Se sumó el cambio de la web: sin él, una sala terminada 8-8 quedaba como "en juego" en su resumen.
