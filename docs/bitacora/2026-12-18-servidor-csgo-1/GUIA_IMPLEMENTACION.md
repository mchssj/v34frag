# Servidor de CS:GO #1 en MVZG: guía de implementación

## Estado

**En línea desde el 2026-12-18 (18:03 UTC), oculto y sin matchmaking.** Carga todo, entra a Steam con su token y se reporta en la base. Falta probarlo con jugadores.

## Qué se hizo

| Hora (UTC) | Paso | Resultado |
|---|---|---|
| | API del panel (`SFTP_CSS_API_KEY`) | Ve el servidor `38935e89`. Al principio la raíz salía vacía y leer un archivo daba `DaemonConnectionException`; MVZG lo arregló y desde entonces muestra `csgo/` |
| 17:32 | Respaldo con `files/compress` y descarga: `addons/`, `cfg/server.cfg` y `mapcycle.txt` | 1128 archivos, 99 MB, en el scratchpad de la sesión (temporal) |
| | Fila "CM League CS:GO #1" en `game_servers`, en una transacción con `lock_timeout` de 3 s | `0576110e-ea57-412e-b15d-6207ff1ccdcd`, `game = 'csgo'`, `mix`, `listed = false`, `mm_enabled = false`, HUD en el 27504. Token, clave del HUD, RCON y `sv_password` al `.env` (`CSGO_SRV1_*`), sin mostrarlos |
| | Lote armado como `armar.sh … linux` | Metamod 1.11.0-git1156, SourceMod 1.12.0.7264, System2 3.3.2 (con `data/system2/linux`), Socket 0.2 de JoinedSenses (la "3.0.2"), PTaH 1.1.4, los 10 plugins (Bridge en `disabled/`), los cfg del port y `FollowCSGOServerGuidelines "no"`. Admins y `admin_groups.cfg` del #1 |
| | Fuentes de las extensiones | Las `.dll` de esas mismas releases son idénticas (sha256) a las de `csgo_port/extensions/windows/`; el `PTaH.games.txt` del port es igual al de la release |
| 17:36 | Subida (`files/upload`, 80 MB) y `files/decompress` en `csgo/` | 1000 archivos con el mismo tamaño que el lote, salvo 4 gamedata de TF2 y Synergy que el actualizador de SourceMod cambió después (no los usa CS:GO) y un `.gitkeep` vacío |
| | Variables de arranque | `GAMEMODE` 1 (competitivo), `GAMETYPE` 0, `STEAM_ACC` con el token |
| | MVZG, a pedido de Daniel | Puerto `27068` para el GOTV y `+tv_port 27068 +mapgroup mg_active +sv_hibernate_when_empty 0` en la línea de arranque |
| 17:41 | Reinicio por la API (Daniel lo confirmó) | Todo cargó, pero `Could not establish connection to Steam servers` y el panel quedó en "starting" |
| 17:52 | Prueba sin token | `Connection to Steam servers successful`: la red está bien |
| 17:54 | Prueba con el token de repuesto | Falla igual. Los dos tokens decían "Nunca" en la última sesión |
| | Causa | `csgo/steam.inf` dice `appID=4465480`: el servidor es el CS:GO independiente y los tokens eran de `730` (CS2). Daniel creó dos nuevos con App ID `4465480` y borró los viejos |
| 18:02 | Reinicio con el token nuevo | `Connection to Steam servers successful`, `Assigned persistent gameserver Steam ID [G:1:17130651]`, `VAC secure mode is activated`, panel en "running" |
| 18:05 | Base: `tv_port = 27068` y `hud_enabled = true` | La clave del HUD de la fila es la del `csstv_hud.cfg` |

## Pruebas hechas

- Consulta A2S al `27050`: "CMLeague CS:GO #1", `de_dust2`, 0/10, VAC. Al `27068`: responde "GOTV".
- Log de SourceMod: versión 1.12.0.7264, `Licencia: válida · CM League CS:GO #1 · no vence` y `csstv_hud` enviando a `relay.cmleague.lat:27504`. Sin `errors_*.log` del día.
- Base: `last_seen_at` al día y `plugin_version` `2.13.3-juegos`.
- `csstv_perf`: 128 ticks, el peor tick entre 8 y 16 ms, sin jugadores.
- Consola: solo queda `Unknown command "cml_ac_mix"`, esperable con el Bridge en `disabled/`. Se sacó `sv_maxcmdrate` del `server.cfg` (no existe en CS:GO); también de la plantilla del port.
- **No se probó todavía:** entrar con un cliente (el CS:GO independiente, `4465480`), `!knife`, `!ws`, stickers con PTaH en Linux, una partida con el reporter, el HUD con jugadores ni "Ver en TV".

## Lo que falta

1. Probar con un cliente: entrar, skins, una partida corta y que llegue a la base como de CS:GO.
2. Después: mostrarlo (`listed`), activar los modos de CS:GO en Administración › Matchmaking, `mm_enabled` y `csstv_mm "1"`.
3. Demos: el Worker no tiene `PTERO_KEY_38935e89`.
4. Anticheat: el Bridge sigue en `disabled/` hasta el agente 0.7.3.

## Despliegues desde ahora

Este servidor no recibe el `.smx` de v34: lleva los plugins de `csgo_port/plugins/`. Los cambios del port van a él, por la API del panel (`38935e89`).

## Cómo revertir

- **Servidor:** volver a subir el respaldo (si sigue en el scratchpad) o reinstalar desde el panel de MVZG.
- **Base:** `update game_servers set active = false where id = '0576110e-ea57-412e-b15d-6207ff1ccdcd';` (sin partidas: también se puede borrar).
- **Arranque:** `STEAM_ACC` vacío y `GAMEMODE` 0, por la API.
