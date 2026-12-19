# Plan: servidor de CS:GO #1 en MVZG

> Planeación original. Estado: **aprobado** por Daniel el 2026-12-18 en el chat ("ya puse los tokens en el .env, configúralo"). Es el primer servidor de CS:GO: MVZG lo creó en el mismo panel y la misma máquina que el #1, el #2 y el #3.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Servidor | `38935e89` del panel de MVZG, `190.104.34.3:27050`, Linux, CS:GO 1.38.8.1, tickrate 128 (variable de solo lectura) | Es el que entregó MVZG. La API key `SFTP_CSS_API_KEY` lo ve; desde el 2026-12-18 la raíz muestra `csgo/` |
| Fila en la base | "CM League CS:GO #1", `game = 'csgo'`, `mix`, `panel_server_id` `38935e89`, `internal_name` "MVZG CS:GO (38935e89)". Claude la crea por el túnel, en una transacción con `lock_timeout`, con la misma lógica que `admin_create_server` (que no recibe el juego) | Como el #4. El juego no se puede cambiar después si el servidor ya tiene partidas |
| Visible y matchmaking | `listed = false`, `mm_enabled = false` y `csstv_mm "0"` hasta que Daniel lo pruebe con un cliente | CS:GO ya está habilitado en producción (2026-12-16) y los modos `csgo_5v5`/`csgo_2v2` están inactivos. Que nadie lo vea antes de probarlo |
| Tag | `csgo1` | Los de v34 son `srv1` a `srv4` |
| GOTV | `tv_enable 1` con `tv_port 27068` en el `server.cfg`, pero `game_servers.tv_port` vacío y HUD apagado hasta que MVZG asigne ese puerto | El panel solo tiene el `27050`. Las demos se graban igual; "Ver en TV" y el HUD necesitan el puerto abierto |
| HUD | `hud_port` 27504 (el siguiente libre) con su clave; `hud_enabled = false` | La base no deja encender el HUD sin `tv_port` |
| Metamod y SourceMod | Los probados del port para Linux: Metamod 1.11.0-git1156 y SourceMod 1.12.0.7264 (el host trae SourceMod 1.12.0.7223) | Lo que dice `csgo_port/servidor/README.md` |
| Extensiones | System2 3.3.2, Socket 3.0.2 y PTaH 1.1.4 para Linux, de sus releases, con `gamedata/PTaH.games.txt` del port | No van en el repo; Linux no se probó |
| Plugins y cfg | Los 10 `.smx` de `csgo_port/plugins/` (Bridge del anticheat en `disabled/`), los cfg de `csgo_port/servidor/csgo/cfg/` y `FollowCSGOServerGuidelines "no"` | Igual que `armar.sh` |
| Lo propio | `hostname`/`tv_title` "CMLeague CS:GO #1", RCON y `sv_password` nuevos (al `.env`), tasas de 128, `csstv_send "1"`, token y clave del HUD de la fila nueva, `csstv_hud_host "relay.cmleague.lat"`, calladmin como el #1 con su nombre y dirección | Lo que pide la tabla "Lo que se completa en cada servidor" |
| Admins | `admins_simple.ini` y `admin_groups.cfg` del #1 | Los mismos admins y moderadores en todos |
| Línea de arranque | Variables por la API: `STEAM_ACC` = `CSGO_GLST_1`, `GAMEMODE` = 1 (competitivo), `GAMETYPE` = 0. `sv_hibernate_when_empty 0` en el `server.cfg` | La línea no se puede editar; `+mapgroup` y `+tv_port` no se pueden agregar |
| Firewall del VPS | Sin cambios | Es la misma máquina (`190.104.34.3`), que ya está en `PERMITIDOS` |
| Reinicio | Desde la API del panel, con confirmación de Daniel justo antes | No tiene jugadores, pero lo piden las reglas |

## 1. El flujo completo

```mermaid
flowchart LR
  P[csgo_port: plugins, cfg, gamedata] --> E[Lote armado]
  D[Releases: MM, SM, System2, Socket, PTaH] --> E
  B[(Base: fila CM League CS:GO #1)] -->|token y HUD| E
  U[#1: admins y calladmin] --> E
  E -->|API del panel: subir y descomprimir| S[MVZG 38935e89]
  S -->|reporter csgo| DB[(db.cmleague.lat)]
```

## 2. Pasos

1. Respaldo de `csgo/addons/` (sin binarios de SourceMod), `csgo/cfg/server.cfg` y `gamemode_competitive_server.cfg` en el scratchpad.
2. Crear la fila en `game_servers` (`game = 'csgo'`) y guardar token y clave del HUD en el `.env` (`CSGO_SRV1_TOKEN`, `CSGO_SRV1_HUD_KEY`), sin mostrarlos.
3. Armar el lote local: Metamod y SourceMod de Linux, extensiones, plugins y cfg del port, cfg propios completos.
4. Subir el lote como `.tar.gz` por la API del panel y descomprimirlo en `csgo/`. Comprobar `core.cfg`, extensiones y plugins.
5. Variables de arranque por la API.
6. Reinicio (con confirmación) y verificación: log de SourceMod (plugins y extensiones cargados, reporter con el token válido), `last_seen_at` y `plugin_version` en la base, A2S en el `27050`.
7. Pedir a MVZG el puerto `27068` para el GOTV; cuando esté, `tv_port` y HUD en la fila.

## 3. Requisitos antes de empezar

- Los tokens GSLT en el `.env` (`CSGO_GLST_1`, `CSGO_GLST_REPUESTO`): listos.
- Túnel a la base de producción.

## 4. Lo que queda fuera

- Activar los modos de CS:GO en Administración › Matchmaking y mostrar el servidor: lo decide Daniel después de probarlo.
- El Worker de demos (`PTERO_KEY_38935e89`) y el Bridge del anticheat (agente 0.7.3).
