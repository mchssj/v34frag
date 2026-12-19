# Servidor de CS:GO de CMLeague

`armar.sh` arma la carpeta `csgo/` del servidor dedicado (CS:GO Legacy, `app_update 740`): baja Metamod y SourceMod oficiales, en las versiones probadas el 2026-12-03 y 2026-12-04, y les pone encima lo nuestro. SourceMod y Metamod ya no van en el repo.

```bash
csgo_port/servidor/armar.sh "<carpeta csgo del servidor>" windows   # o linux
```

Necesita `curl`, `unzip` (o `tar` en Linux) y `sed`; en Windows, Git Bash. `server.cfg` es una plantilla: si el servidor ya tiene uno, no lo pisa.

| Qué | Dónde | Versión |
|---|---|---|
| Qué | Dónde | De dónde |
|---|---|---|
| Metamod | `addons/metamod/`, `addons/metamod.vdf` | 1.11.0 oficial (git1163 en Windows, git1156 en Linux), bajado por el script |
| SourceMod | `addons/sourcemod/` | 1.12.0.7264 oficial, bajado por el script. El script pone `FollowCSGOServerGuidelines "no"` en `configs/core.cfg` (si no, no deja dar otros cuchillos) |
| Extensiones nuestras | `addons/sourcemod/extensions/` | `csgo_port/extensions/windows/`: System2, Socket y PTaH 1.1.4 (con `gamedata/PTaH.games.txt`) |
| Plugins nuestros | `addons/sourcemod/plugins/` | Los 10 de `csgo_port/plugins/`, con `cml_skins` 1.2.0. El Bridge 1.4.1-juegos va en `disabled/` (ver abajo) |
| Cfg | `cfg/` | `servidor/csgo/cfg/`: `server.cfg`, `gamemode_competitive_server.cfg`, `csstv/` (calentamiento, en vivo y fin por tipo de partida) y `sourcemod/` (los de nuestros plugins) |

Los cfg de SourceMod que no están (`sourcemod.cfg`, `basevotes.cfg`…) los crea SourceMod la primera vez.

## Lo que se completa en cada servidor

Nada de esto se versiona.

| Archivo | Qué |
|---|---|
| `cfg/server.cfg` | `hostname`, `rcon_password`, `sv_password`, `tv_port` (el mismo de la línea de arranque y de `game_servers.tv_port`), `tv_title` y las tasas según el tickrate |
| `cfg/sourcemod/csstv_reporter.cfg` | `csstv_api_url`, `csstv_api_key`, `csstv_server_token` y `csstv_server_tag` (de Administración › Servidores), `csstv_mm` (1 si toma salas) y `csstv_send "1"` |
| `cfg/sourcemod/csstv_hud.cfg` | `csstv_hud_host "relay.cmleague.lat"`, `csstv_hud_port` y `csstv_hud_key` (de Administración › Servidores) |
| `cfg/sourcemod/cml_anticheat.cfg` | `cml_ac_api_key` y `cml_ac_server_token` (los mismos del reporter) |
| `cfg/sourcemod/csstv_calladmin.cfg` | El webhook de Discord, el nombre y la dirección del servidor |
| `addons/sourcemod/configs/admins_simple.ini` | Los admins y moderadores (grupo `Moderador`, flags `bcdfj`), **con su cuenta real de Steam**. Nunca copiar la lista de v34: sus SteamID pueden ser de la cuenta de otra persona, que entraría como admin |

## Línea de arranque

```
-game csgo -tickrate <el que se elija> -port <puerto> +game_type 0 +game_mode 1 +mapgroup mg_active +sv_hibernate_when_empty 0 +tv_port <puerto de TV> +map de_dust2
```

Hace falta un token de servidor de Steam (GSLT, `+sv_setsteamaccount`) para que entren jugadores de fuera de la red local. **El token se crea con el App ID `4465480`** (el CS:GO independiente: es el `appID` de `csgo/steam.inf`), no con el `730` de CS2: con `730` el servidor dice `Could not establish connection to Steam servers` y el token queda en "Nunca" (2026-12-18, [`2026-12-18-servidor-csgo-1`](../../docs/bitacora/2026-12-18-servidor-csgo-1/)). La cuenta tiene que tener ese juego en la biblioteca. **Se crea con una cuenta de Steam secundaria, no la de Daniel ni la de Kyan** (Daniel, 2026-12-06): dar ítems que el jugador no tiene va contra las reglas de Valve y puede costar el token. Uno por servidor, con uno de repuesto; si bloquean uno, `cml_skins "0"` apaga las skins en ese servidor sin sacar el plugin.

## Antes de usarlo en serio

- **La base:** sin el 178 el servidor no tiene juego; sin el 179 y el 182, `!knife` y `!ws` no tienen nada que mostrar.
- **El Bridge 1.4.1-juegos (`plugins/disabled/`):** se mueve a `plugins/` cuando estén aplicados el 181 y publicado el agente 0.7.3. Antes, el anticheat pediría ClientMod abierto y expulsaría a todos.
- **Linux:** probado en el servidor de MVZG el 2026-12-18 (carga todo; falta probar con jugadores). `armar.sh … linux` baja Metamod y SourceMod para Linux; las extensiones (System2 3.3.2 con su `data/system2/`, Socket 3.0.2 y PTaH 1.1.4) se bajan de sus releases, porque no van en el repo. Los plugins y los cfg son los mismos.

## Servidor local de pruebas (`E:\csgo_ds`, en la PC de Daniel)

**Siempre en este orden**, también para volver a encenderlo:

1. Si el servidor está abierto, `quit` en su consola.
2. **Cerrar CS:GO por completo, siempre** que haya estado abierto con el servidor anterior: si no, puede no conectar o quedar sin sesión de Steam.
3. Abrir **CS:GO** desde Steam y esperar al menú. Va antes que el servidor: los dos usan el App ID `4465480`, y al revés Steam dice que el juego ya está abierto.
4. En PowerShell: `powershell -ExecutionPolicy Bypass -File E:\csgo_ds\iniciar-prueba-steam.ps1`
5. Cuando la consola del servidor diga `VAC secure mode is activated`, en la del juego: `connect 192.168.1.113:27316`

El script está en el repo ([`local/iniciar-prueba-steam.ps1`](local/iniciar-prueba-steam.ps1), se copia a `E:\csgo_ds`). Antes de encender revisa el orden, la IP, los puertos y el formato del token, y si algo falla dice qué hacer. Con `-SoloRevisar` no enciende nada.

| Qué se ve | Causa | Solución |
|---|---|---|
| `Retrying…`, o se queda en `LOADINGSCREEN` | **Choque de puertos** en la misma PC. Cada juego Source abierto toma `27005`, `27015` y `27020`, y si están ocupados, los siguientes. Pasó el 2026-12-18 con el `27005` y el 2026-12-19 con `27006` y `27016`, porque `CMLauncher` ya tenía los primeros | Desde el 2026-12-19 el servidor usa `27316`, `27306` y `27325` (GOTV), lejos de esos. No volver a ponerlo en `270xx` |
| Entra y vuelve al menú, `requiring pw no` | Falta el plugin NoLobbyReservation | Ya está en `E:\csgo_ds` |
| `Bad_Password`, o entra y vuelve al menú, con `requiring pw yes` | El plugin pone una contraseña al azar si no hay sala del matchmaking (`csstv_mm "1"`), y al terminar una partida | Con una sala de [`sala_local.sh`](../../docs/bitacora/2026-12-19-csgo-wingman/pruebas/sala_local.sh): `password prueba` en la consola del juego y volver a conectar. Sin sala: `sv_password ""` en la del servidor |
| En el calentamiento, un bot entra y sale y la ronda se reinicia cada 4 segundos | CS:GO pone `bot_quota 1` en cada reinicio y el plugin sacaba al bot | Arreglado el 2026-12-19: `bot_quota 0` en los `gamemode_competitive*_server.cfg` y reporter `2.14.0-juegos` |
| Estás vivo pero sin ninguna arma | El plugin le daba a un CT la clase 5, que en CS:GO es de terrorista, y no reaparecía | Arreglado el 2026-12-19 en el reporter `2.14.0-juegos` |
| El servidor se cierra solo: `token has expired` | Venció `CSGO_GLST_REPUESTO` | Regenerarlo con App ID `4465480` y ponerlo en el `.env`. No tocar `CSGO_GLST_1`, que es el de MVZG |
| Entras sin tu cuchillo, skins ni guantes, `!gloves` dice "Todavía no llegó lo tuyo de la web" y al minuto y medio te saca con `No user logon` | Steam no confirma la cuenta: en `console.log` falta `STEAM USERID validated` y sale `STEAMAUTH: … failure code 8` (ticket inválido). Pasó el 2026-12-19 con Steam abierto desde hacía casi 6 horas; no se sabe por qué quedó así. Reiniciar solo el juego y el servidor, o cerrar `CMLauncher`, no lo arregla | **Reiniciar Steam de verdad** (la X lo deja abierto): ver abajo. Después, los cinco pasos |
| `Unable to localize…`, `PNG load error` | Avisos normales del juego | Ignorarlos |

Para reiniciar Steam, con el juego y el servidor cerrados, en PowerShell (espera a que se cierre de verdad y lo vuelve a abrir):

```powershell
$s = "C:\Program Files (x86)\Steam\steam.exe"
& $s -shutdown
while (Get-Process steam -ErrorAction SilentlyContinue) { Start-Sleep 1 }
Write-Host "Steam se cerro. Abriendolo de nuevo..."
Start-Process $s
```
