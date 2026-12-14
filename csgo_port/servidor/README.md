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
| `addons/sourcemod/configs/admins_simple.ini` | Los admins y moderadores (grupo `Moderador`, flags `bcdfj`) |

## Línea de arranque

```
-game csgo -tickrate <el que se elija> -port <puerto> +game_type 0 +game_mode 1 +mapgroup mg_active +sv_hibernate_when_empty 0 +tv_port <puerto de TV> +map de_dust2
```

Hace falta un token de servidor de Steam (GSLT, `+sv_setsteamaccount`) para que entren jugadores de fuera de la red local. **Se crea con una cuenta de Steam secundaria, no la de Daniel ni la de Kyan** (Daniel, 2026-12-06): dar ítems que el jugador no tiene va contra las reglas de Valve y puede costar el token. Uno por servidor, con uno de repuesto; si bloquean uno, `cml_skins "0"` apaga las skins en ese servidor sin sacar el plugin.

## Antes de usarlo en serio

- **La base:** sin el 178 el servidor no tiene juego; sin el 179 y el 182, `!knife` y `!ws` no tienen nada que mostrar.
- **El Bridge 1.4.1-juegos (`plugins/disabled/`):** se mueve a `plugins/` cuando estén aplicados el 181 y publicado el agente 0.7.3. Antes, el anticheat pediría ClientMod abierto y expulsaría a todos.
- **Linux:** no se probó. `armar.sh … linux` baja Metamod y SourceMod para Linux; las extensiones (System2 3.3.2 con su `data/system2/`, Socket 3.0.2 y PTaH 1.1.4) se bajan de sus releases, porque no van en el repo. Los plugins y los cfg son los mismos.
