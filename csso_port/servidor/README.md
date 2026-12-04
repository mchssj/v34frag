# Servidor de CS Source Offensive de CMLeague, listo para copiar

`csso/` tiene la misma forma que la carpeta `csso/` de la instalación de CS:S con CSSO: se copia encima tal cual. Es la instalación del servidor de pruebas que anduvo el 2026-12-03 y 2026-12-04, sin lo de las pruebas.

| Qué | Dónde | Versión |
|---|---|---|
| Metamod y SourceMod | `addons/metamod/`, `addons/metamod.vdf`, `addons/sourcemod/` | El fork `sourcemod-offensive` (SM 1.13.0.7494 + MM 1.12.0.1232). Los oficiales no cargan en CSSO. Solo Windows de 32 bits |
| Extensiones nuestras | `addons/sourcemod/extensions/` | System2 y Socket recompiladas contra el fork (`csso_port/extensions/`) |
| Plugins nuestros | `addons/sourcemod/plugins/` | Los 9 de `csso_port/plugins/`. El Bridge 1.7.0 va en `disabled/` (ver abajo) |
| Cfg | `cfg/` | `server.cfg`, `csstv/` (calentamiento, en vivo y fin por tipo de partida) y `sourcemod/` (los de nuestros plugins) |

Los cfg de SourceMod que no están (`sourcemod.cfg`, `basevotes.cfg`…) los crea SourceMod la primera vez.

## Lo que se completa en cada servidor

Nada de esto se versiona.

| Archivo | Qué |
|---|---|
| `cfg/server.cfg` | `hostname`, `rcon_password`, `sv_password`, `tv_port` (el mismo de la línea de arranque y de `game_servers.tv_port`) y `tv_title` |
| `cfg/sourcemod/csstv_reporter.cfg` | `csstv_api_url`, `csstv_api_key`, `csstv_server_token` y `csstv_server_tag` (de Administración › Servidores), `csstv_mm` (1 si toma salas) y `csstv_send "1"` |
| `cfg/sourcemod/csstv_hud.cfg` | `csstv_hud_host "relay.cmleague.lat"`, `csstv_hud_port` y `csstv_hud_key` (de Administración › Servidores) |
| `cfg/sourcemod/cml_anticheat.cfg` | `cml_ac_api_key` y `cml_ac_server_token` (los mismos del reporter) |
| `cfg/sourcemod/csstv_calladmin.cfg` | El webhook de Discord, el nombre y la dirección del servidor |
| `addons/sourcemod/configs/admins_simple.ini` | Los admins y moderadores (grupo `Moderador`, flags `bcdfj`) |

**Ojo:** en CSSO el token y el webhook no pueden llevar `FCVAR_DONTRECORD` (el motor no los carga). Si SourceMod agrega al final de `csstv_reporter.cfg` una línea `csstv_server_token ""`, hay que borrarla: pisa la de arriba.

## Línea de arranque

```
cssods_win32.exe -console -game csso -port <puerto> +game_type 0 +game_mode 1 +tv_port <puerto de TV> +map de_dust2
```

## Antes de usarlo en serio

- **La base:** sin el 168 (en `csgo_port/supabase/`) el servidor no tiene juego.
- **El Bridge 1.7.0 (`plugins/disabled/`):** se mueve a `plugins/` cuando estén aplicados el 171 y publicado el agente 0.7.0. Antes, el anticheat pediría ClientMod abierto y expulsaría a todos.
