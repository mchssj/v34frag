# Servidor de CS:GO #1 en MVZG: documentación

## Qué hace

"CM League CS:GO #1" es el primer servidor de CS:GO de CMLeague. Está en el panel de MVZG (`38935e89`), en la misma máquina que el #1, el #2 y el #3 (`190.104.34.3`), con el juego en el `27050` y el GOTV en el `27068`. Corre en Linux el CS:GO independiente (App ID `4465480`, versión 1.38.8.1) a 128 ticks, en modo competitivo.

Lleva Metamod, SourceMod y los plugins del port (`csgo_port/`): reporter, HUD, skins, contraseña, calladmin, rendimiento y demás. Manda las partidas a la base como de CS:GO, con su propio token.

Por ahora está **oculto y sin matchmaking**: nadie lo ve en la web ni le llegan salas hasta que Daniel lo pruebe con jugadores.

```mermaid
flowchart LR
  J[Jugador con CS:GO 4465480] -->|27050| S[CM League CS:GO #1]
  T[Espectador] -->|27068 GOTV| S
  S -->|GSLT 4465480| ST[Steam]
  S -->|reporter, token propio| DB[(db.cmleague.lat)]
  S -->|UDP 27504| R[Relay del HUD]
```

## El token de Steam (GSLT)

- Se crea con una cuenta de Steam secundaria (decisión de Daniel, 2026-12-06) y con el **App ID `4465480`**, no con el `730` de CS2. Con `730`, Steam rechaza el token: la consola dice `Could not establish connection to Steam servers`, el panel se queda en "starting" y el token figura con "Nunca" en su última sesión.
- La cuenta tiene que tener ese juego en la biblioteca, no ser limitada y tener un teléfono.
- Hay dos: `CSGO_GLST_1` (en uso, variable `STEAM_ACC` del panel) y `CSGO_GLST_REPUESTO`. Si Valve da de baja uno, se pone el otro en `STEAM_ACC` y se reinicia sin partida en curso.

## La fila en la base

| Campo | Valor |
|---|---|
| `id` | `0576110e-ea57-412e-b15d-6207ff1ccdcd` |
| `name` / `internal_name` | "CM League CS:GO #1" / "MVZG CS:GO (38935e89)" |
| `game` | `csgo` (no se puede cambiar cuando tenga partidas) |
| `connect_address` / `tv_port` | `190.104.34.3:27050` / `27068` |
| `panel_server_id` | `38935e89` |
| `hud_port` / `hud_enabled` | `27504` / sí |
| `listed` / `mm_enabled` | no / no |

El tag del reporter es `csgo1`.

## Qué cambia para cada rol

Nada para los usuarios por ahora: el servidor está oculto y sin matchmaking. Los comandos son los del port, ya documentados en el manual.

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Plugins, extensiones y cfg | `csgo_port/plugins/`, `csgo_port/extensions/`, `csgo_port/servidor/` |
| Cómo se arma un servidor de CS:GO | `csgo_port/servidor/README.md` |
| Token, clave del HUD, RCON y contraseña | `.env`: `CSGO_GLST_*` y `CSGO_SRV1_*` |
| Lo propio del servidor | `csgo/cfg/server.cfg` y `csgo/cfg/sourcemod/` en el panel de MVZG |
