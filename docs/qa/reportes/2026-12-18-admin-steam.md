# QA admin: cuenta de Steam de CS:GO (2026-12-18)

Cuenta: `daniloev` (admin), más una de moderador, una de soporte y una de usuario para los permisos. Recorrido: Administración › Jugadores (Fichas, Pedidos de SteamID, SteamID sin vincular), la API de `steam-account`, ajustes de ELO, baneos por juego, IPs y anticheat. Escritorio (1440) y celular (390), claro y oscuro.

**No se pudo probar:**

- Partidas de CS:GO: la copia local no tiene ninguna. Que no se mezclen las partidas se revisó solo leyendo el replanteo 190.
- Quitar la cuenta con el jugador en la cola o en una sala, y los servidores de juego. Lo que frenaría el servidor se miró con las funciones de la base (solo lectura).
- El formulario de baneo de la web: los baneos se pusieron y levantaron por la API.

## Hallazgos nuevos (de esta funcionalidad)

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|
| 1 | alto | Baneos de CS:GO al quitar o cambiar la cuenta | El baneo sigue atado al número viejo. Si esa cuenta pasa a su dueño real, el servidor de CS:GO lo frena por el baneo de otro, y la web no muestra ningún baneo en su ficha | Ficha 1 con cuenta `…2002` y baneo de CS:GO. Quítale la cuenta (o cámbiala) y pon `…2002` en la ficha 2. `ban_active_for('…2002','csgo')` devuelve el baneo de la ficha 1; `/players/{ficha 2}/bans` está vacío | El baneo sigue a la ficha 1 y no alcanza a la ficha 2. Si es a propósito contra evasiones, que se vea en las dos fichas y lo avise el diálogo | Reproducido al quitar y al cambiar. `interno.ban_espacio` y `interno.ban_steams_in`. `mm_block_reason` no lo mira (leído), así que podría entrar a la cola y no al servidor |
| 2 | alto | Borrar una ficha con un baneo en todos los juegos | El baneo deja de alcanzar su cuenta de Steam y pasa a frenar en CS:GO a quien tenga como cuenta de Steam el mismo número que su SteamID de v34 | Ficha con v34 `…2007` y cuenta `…2006`, baneo en todos los juegos, borrar la ficha. Antes: frena `…2006` en CS:GO y no `…2007`. Después: al revés | Que siga frenando `…2006` en CS:GO y nunca `…2007` | Reproducido 2 veces. `bans.player_id` queda en null y `ban_espacio` lo trata como un número de los dos juegos |
| 3 | alto | Privacidad de la cuenta de Steam | La web le promete al jugador "No se muestra en tu perfil público", pero la REST pública de la base deja leer sin sesión `match_player_stats` (ficha y SteamID juntos) y `player_elo` (claves `csgo:<cuenta>`) | Con la clave anónima: `/rest/v1/match_player_stats?select=player_id,steam_id` responde filas de v34, y `/rest/v1/player_elo?steam_id=like.csgo*` mostró la cuenta de la ficha de prueba | Que las filas de CS:GO no den la cuenta a quien no es el dueño o el staff | Lo de `player_elo` se vio con datos de CS:GO. Lo de `match_player_stats` es deducido: todavía no hay filas de CS:GO, pero la tabla no distingue el juego. `player_steam_accounts` y su registro sí están cerrados |
| 4 | medio | Diálogo "¿Quitar la cuenta de Steam de …?" | Se abre trabado: el botón dice "Un momento…", **Cancelar** está deshabilitado y Escape no cierra. Para salir hay que escribir un motivo de 3 letras | Fichas › ficha con cuenta › **Quitar cuenta** | "Quitar cuenta de Steam" deshabilitado hasta tener motivo, y Cancelar siempre activo | 2 veces. `AdminSteamAccount.tsx`: `pending={remove.isPending \|\| !reasonOk}`; `ConfirmDialog` tiene `incomplete` para eso. Captura `steam-quitar-light-390.png` |
| 5 | medio | Poner o cambiar la cuenta | Acepta `STEAM_0:1:123456` y `[U:1:123456]`, los convierte y los guarda. Es el formato con el que la misma ficha muestra el SteamID de ClientMod, justo lo que la ayuda dice que no va | Poner una cuenta › `STEAM_0:1:123456` › motivo › Guardar. Queda `76561197960512641` | Rechazarlo con "usa el SteamID64 o el link del perfil" | API y web. `admin_set_steam_account` usa `csstv_steam64`. Captura `steam-04-steam0.png` |
| 6 | medio | Cuenta ya vinculada a otra ficha | Dice "Esa cuenta de Steam ya está vinculada a otro jugador" sin decir cuál, y tampoco se puede buscar una ficha por su cuenta de Steam | Poner en la ficha 2 la cuenta de la ficha 1 | El nombre y **Abrir esa ficha**, como en "Agregar SteamID" | Captura `steam-03-error-99992002.png` |
| 7 | medio | Borrar una ficha con cuenta de Steam | Se borra también su registro de cambios y la cuenta queda libre. El diálogo solo dice "No tiene partidas, así que se borra del todo" | Ficha con cuenta y cambios › Borrar ficha | Avisar que tiene una cuenta de Steam y conservar el registro | `steam_account_log.player_id … on delete cascade`: quedaron 0 filas. El diálogo se leyó en `FichasTab.tsx` |
| 8 | bajo | Validación del link y del número | `…/profiles/76561199999992009123` se guarda recortado como `…2009`; `https://evil.com/?x=steamcommunity.com/profiles/…` se acepta; `76561297960265728` también, aunque está fuera del rango de cuentas individuales | PUT con cada valor | Rechazarlos | 1 vez cada uno, por la API. `csstv_steam64` no ancla el link |
| 9 | bajo | Ajuste de ELO de CS:GO a una ficha sin cuenta | "no tiene la cuenta de Steam vinculado" | Ajustar el ELO de CS:GO de una ficha sin cuenta | "no tiene vinculada la cuenta de Steam" | 1 vez, por la API. `elo_adjust_players` |

## Hallazgos que ya pasaban antes

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|
| 10 | medio | Borrar una ficha con un baneo sin SteamID | No se puede borrar, ni con el baneo levantado: "Algún dato no cumple las reglas de la base". Lo nuevo lo hace más fácil: pasa al banear en CS:GO a cualquier ficha sin cuenta de Steam | Ficha sin cuenta, baneo de CS:GO, levantarlo, borrar la ficha | Que se borre, o que el mensaje diga por qué no | 3 intentos. Restricción `bans_destino` (la ficha pasa a null y el baneo no tiene SteamID). Que ya pasaba en v34 se dedujo de la restricción, no se probó |
| 11 | medio | Fichas › "Nick o SteamID" | Buscar por SteamID no encuentra nada, ni el de v34. El manual dice que se puede | Buscar `76561199999992003` (v34 de la ficha 1) | Que salga la ficha | `player_overview.search` solo tiene el nick y los equipos. Captura `steam-busca-2003.png` |
| 12 | bajo | Fichas con CS:GO elegido | El ELO y la columna SteamID son los de v34. La ficha 1 tenía 1025 de CS:GO y mostraba "ELO —" | Elegir CS:GO arriba y abrir la ficha | Los del juego elegido, o decir que son de v34 | Captura `steam-oscuro-1440.png` |

## Lo que funcionó bien

- Poner (SteamID64, link, espacios a los lados), cambiar y quitar la cuenta. Rechaza el número corto, `/id/nombre`, solo espacios, sin motivo y la misma cuenta en dos fichas.
- El SteamID de v34 no se movió en ningún cambio.
- El mismo número como v34 de una ficha y cuenta de Steam de otra: ELO, ajustes, baneos y perfiles separados.
- Al cambiar la cuenta, el ELO sigue en la ficha. Al quitarla, se queda con la cuenta y pasa a quien la vincule.
- Los baneos de CS:GO, de v34 y de todos los juegos se ponen, se filtran y se levantan sin mezclarse, mientras la ficha no cambie de cuenta ni se borre.
- Registro de cambios: pagina de a 5 en el servidor, con quién, cuándo y motivo.
- Moderador, soporte y usuario reciben 403 en las cuatro rutas, y sin sesión 401.
- Pedidos, sin vincular, ajustes, IPs y anticheat cargan sin errores de consola ni de red.
- Sin desbordes en celular ni en escritorio, en claro y oscuro.

## Lo que quedó creado

- La ficha **"QA steam 2"** (`f6495372-c33c-4145-a494-e3fef9ac05c0`), sin cuenta ni SteamID. No se puede borrar por el hallazgo 10: la traba es el baneo levantado `5d2e9798-837f-4fc6-b589-8c10062bcc59`. Conserva su registro de cambios.
- Los baneos "QA prueba" de "QA steam 1", "2" y "3", todos levantados (la web no los borra).
- Una fila de `player_elo` para `76561199999992002` (1000, 0 partidas), de un ajuste ya deshecho.
- Las fichas "QA steam 1" y "QA steam 3" se borraron y los ajustes de ELO se deshicieron.

## Ideas (no son bugs)

- En `steam_account_log` había dos "Vinculada" seguidas de `…90001` sin una "Quitada" en el medio (ficha `250243bc-…`, 20:07 y 20:08 UTC, antes de esta prueba). Puede ser un borrado a mano de otro QA: conviene confirmarlo.
- El manual (`admin/usuarios-y-fichas.md`) todavía no habla de la cuenta de Steam: es el paso 5 del plan.
