# QA usuario: cuenta de Steam para CS:GO y regresión de v34 (2026-12-18)

Cuentas: `romanxz`, `nachinn` y `dorfen.` (dos SteamID), todas `user`, y sin sesión. Web y API del worktree `v34frag-steamcsgo`, con el replanteo 190 en la base local. Otra sesión editaba la web y los legales durante la prueba.

**Resultado:** en v34 no encontré ninguna regresión del cambio. Las rutas, tablas y funciones nuevas están bien cerradas. Hay una fuga de la cuenta de Steam por las vistas públicas que ya existían.

## Hallazgos

| # | Gravedad | Origen | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|---|
| 1 | crítico | Nuevo (el hueco de la vista es viejo) | PostgREST, `ban_list` | Con la clave pública y sin sesión se lee la cuenta de Steam de un jugador baneado en CS:GO, con su ficha. El 190 guarda esa cuenta en `bans.steam_id`. La API sí la oculta (`steam_id: null`) y la página de Privacidad no lo menciona | Con un baneo de CS:GO a una ficha con Steam: `GET :54321/rest/v1/ban_list?game=eq.csgo&select=player_id,nick,steam_id` con `apikey: <anon>` | Sin `steam_id` cuando hay ficha, salvo para el staff | Devolvió 4 baneos de `QA steam 1` con `76561199999992002`. Visto en una consulta: el otro QA borró esos datos antes de repetirla |
| 2 | alto, a decidir | Nuevo (en v34 ya pasa) | PostgREST: `match_player_stats`, `match_clip_list`, `live_match_players`, `player_elo`, `elo_adjustments` | La cuenta de Steam queda pública. Las tres primeras traen la ficha y el SteamID en la misma fila. `player_elo` trae `csgo:<cuenta>`, que se cruza con `player_overview_by_game` por el ELO, aunque no haya jugado. Contradice el plan ("la ven el dueño y el staff"). El texto nuevo de Privacidad sí avisa de las partidas y el ELO | `player_elo?steam_id=like.csgo*` y `player_overview_by_game?game=eq.csgo&elo=not.is.null`, con la clave pública | Que Daniel decida: cerrar la columna para CS:GO o corregir el plan | `QA steam 1` (ELO 1025) coincidió con `csgo:76561199999992002`. Lo de las partidas se comprobó con filas de v34: no hay partidas de CS:GO |
| 3 | alto | Anterior al 190 | `/match/<id>` de una partida del matchmaking de v34 | "Algo salió mal", página en blanco. `mm_mode_maps` no tiene mapas de `5v5` en la copia local, la API devuelve `veto.pool: null` y la web hace `lobby.veto?.pool.find` | Abrir `/match/a9e2010e-3faf-4dc9-84b1-460e60650cb5` (5 veces de 5, con dos cuentas). Las dos partidas viejas probadas abren bien | `pool?.find` o `[]` desde la base, y reponer los mapas en la copia | `MatchRoom.tsx:42`, igual que en `main`. No sé quién vació los mapas ni si pasa en producción |
| 4 | medio | Leído en el código, sin reproducir | `ban_list` | Sigue usando `ban_owner`, que busca el dueño solo entre los SteamID de v34. Un baneo de CS:GO por SteamID sin ficha se le atribuye al jugador de v34 con ese número, y no a quien vinculó esa cuenta. En ese caso la API también publica el SteamID | Banear en CS:GO un SteamID sin ficha que sea de un jugador de v34 y mirar su perfil | El dueño según el juego del baneo, como en `interno.ban_es_de` | Definición de `ban_list`; `services/bans.ts:27` y `:52` |
| 5 | bajo | Nuevo | Inicio y Tarjeta, con CS:GO | Los textos "Vincula tu cuenta de Steam…" solo salen a quien no tiene ficha. Quien ya juega v34 y no vinculó Steam ve "—" y una tarjeta vacía, sin pista. En Jugar ve ELO 1.000 y se entera al tocar el botón | `romanxz`, CS:GO, `/home` y `/profile/card` | Mirar `has_steam` del juego elegido | `LevelCard.tsx`, `CardSection.tsx`; capturas `csgo_home`, `csgo_profile_card` |
| 6 | bajo | Nuevo | Mi perfil › Vinculación, con CS:GO | Dos "Steam" seguidos: la cuenta para jugar, que es privada, y "Cuentas conectadas › Steam", un link que sí es público. Se puede creer que son lo mismo | Abrirla en el celular | Aclarar que el link es solo para mostrarlo en el perfil | captura `mcsgo_profile_link` |

Capturas en `web/frontend/e2e/qa/capturas/qa-usuario-steam/` (ignoradas por git).

## Lo que está bien

- **Rutas:** `/steam/account`, `/steam/link` y `/steam/link/complete` sin sesión dan 401. Las cuatro de admin dan 403 a un usuario, con su ficha, la de otro y un id que no existe.
- **`state`:** inventado, ajeno o repetido da 400 y no guarda nada. El intento ajeno no gasta el del dueño. Un `openid` falso también se rechaza. Pasado el límite, 429.
- **Tablas:** `player_steam_accounts`, `steam_account_log` y `steam_link_states` no se leen ni se escriben con la clave pública. Con sesión de usuario, las dos primeras devuelven vacío, la tercera 403, y ninguna se escribe.
- **Funciones:** las cinco dan 401 sin sesión y 403 con sesión. El esquema `interno` no está publicado.
- **Ficha pública:** con y sin `?game=csgo`, no muestra la cuenta, ni sin sesión ni a otro jugador.
- **v34 en la web:** 25 pantallas en escritorio y 7 en celular, sin errores, sin desbordes y sin ningún pedido a `/steam/*`.
- **v34, partidas y cola:** el ELO de los 10 jugadores de una partida coincide con la base. La cola deja entrar sin Steam.
- **Vinculación de v34:** generar código, y pedir y cancelar desvincular (dos veces), funcionan.
- **CS:GO:** la cola rechaza sin Steam, por la API y por PostgREST. El pop-up sale bien en el celular (estado simulado en el navegador, respuesta real).
- **Sin sesión:** portada, términos y privacidad abren, y lo demás manda a entrar.

## Lo que no se probó

- **Hacer principal, completo:** mueve el ELO de un jugador real y no se puede deshacer en 24 horas. Se probó que un SteamID ajeno se rechaza y que el propio no cambia nada; el 190 no toca `set_my_primary_steam`.
- **Partidas de CS:GO:** no hay ninguna en la copia. Que la API no muestre la cuenta ahí se leyó en el código.
- **Un login real de Steam** y la respuesta bien formada pero falsa, que llamaría a Steam.
- **Un `!claim` escrito en un servidor.**

## Lo que quedó creado

- Dos solicitudes canceladas en `steam_requests` (ids 1 y 2, `dorfen.`): no se borran por diseño.
- Códigos de `!claim` de `dorfen.` e intentos de vinculación de `romanxz`, que vencen solos en 10 minutos.
- `nachinn` entró a la cola local de v34, porque a él no le pide anticheat, y se lo sacó. No se armó ninguna sala.

## Ideas (no son bugs)

- La copia local tiene 9 jugadores en la cola desde el 2026-12-04: uno más arma una sala.
