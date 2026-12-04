# Servidor de CS:GO de CMLeague, listo para copiar

`csgo/` tiene la misma forma que la carpeta `csgo/` del servidor dedicado (CS:GO Legacy, `app_update 740`): se copia encima tal cual. Es la instalación del servidor de pruebas que anduvo el 2026-12-03 y 2026-12-04, sin lo de las pruebas.

| Qué | Dónde | Versión |
|---|---|---|
| Metamod | `addons/metamod/`, `addons/metamod.vdf` | 1.11.0 (git1163), solo CS:GO y 32 bits |
| SourceMod | `addons/sourcemod/` | 1.12.0.7264, solo CS:GO y 32 bits; `FollowCSGOServerGuidelines "no"` en `configs/core.cfg` (si no, no deja dar otros cuchillos) |
| Extensiones nuestras | `addons/sourcemod/extensions/` | System2 y Socket recompiladas, PTaH 1.1.4 (con `gamedata/PTaH.games.txt`) |
| Plugins nuestros | `addons/sourcemod/plugins/` | Los 10 de `csgo_port/plugins/`, con `cml_skins` 1.2.0. El Bridge 1.7.0 va en `disabled/` (ver abajo) |
| Cfg | `cfg/` | `server.cfg`, `gamemode_competitive_server.cfg`, `csstv/` (calentamiento, en vivo y fin por tipo de partida) y `sourcemod/` (los de nuestros plugins) |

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

Hace falta un token de servidor de Steam (GSLT, `+sv_setsteamaccount`) para que entren jugadores de fuera de la red local.

## Antes de usarlo en serio

- **La base:** sin el 168 el servidor no tiene juego; sin el 169 y el 172, `!knife` y `!ws` no tienen nada que mostrar.
- **El Bridge 1.7.0 (`plugins/disabled/`):** se mueve a `plugins/` cuando estén aplicados el 171 y publicado el agente 0.7.0. Antes, el anticheat pediría ClientMod abierto y expulsaría a todos.
- **Linux:** este árbol es de Windows. En Linux van Metamod y SourceMod para Linux (las mismas versiones), las extensiones de `csgo_port/extensions/linux/` y `data/system2/` de `csgo_port/extensions/system2.zip`. Los plugins y los cfg son los mismos.
