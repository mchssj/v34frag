# QA csgo: cuenta oficial de Steam (2026-12-18)

Cuentas: `csgo_sinvip`, `csgo_prueba`, `Paraco` (sin ficha, solo mirar) y `admin`; `support` y `moderator` solo por la API. Recorrido: Jugar, Mi perfil › Vinculación, `/steam-return`, Para ti, Mi equipo, torneo, Tarjeta, Tienda, Anticheat y Administración › Jugadores › Fichas, en el worktree `v34frag-steamcsgo`. El código se siguió editando durante la prueba: los textos de Anticheat y Tienda cambiaron a mitad de camino y se revisaron de nuevo.

**Lo que no se pudo probar:**
- **Grupo real:** `mm_config.max_party_size` es 1 en la copia ("Tu grupo ya está completo") y la configuración no se toca. La ventana se probó simulando en el navegador la respuesta de la API; la regla de la base (`interno.exigir_cuenta`) solo se leyó.
- **Vincular de verdad:** no se inició sesión en Steam. Se probó hasta la dirección de Steam, con esa página simulada.
- **Buscar en v34:** el envío se simuló. En la cola de la copia hay 9 cuentas y una décima armaría una sala.
- **Cuenta de Steam ya usada por otro:** el id de la ficha de `csgo_prueba` no es un UUID válido para la API.
- El launcher, la sala de CS:GO y el reemplazo.

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|
| 1 | alto | Mi equipo (CS:GO) › Invitar jugador | El buscador pide los jugadores sin el juego, así que "Puede entrar" mira el SteamID de v34. Un jugador sin cuenta de Steam sale como "Puede entrar". Al revés (por el código, no reproducido), uno que solo tiene cuenta de Steam saldría bloqueado y no se podría invitar. El nivel que se ve también es el de v34 | Con un equipo de CS:GO, Invitar jugador › `daniloev` (no tiene cuenta de Steam) | "Sin cuenta o cuenta de Steam: no puede entrar" | `GET /players?q=daniloev&per=8&sort=elo&order=desc` sin `game`. La API con `game=csgo` da `has_steam: false`, y con `game=v34`, `true`. `features/teams/api/queries.ts`, `invitablePlayersOptions` (la clave de caché tampoco lleva el juego). Captura `invitar.png` |
| 2 | alto (al abrir CS:GO) | Base, lectura pública | La web dice que la cuenta de Steam no se muestra, pero `match_player_stats` se lee sin sesión y tiene `player_id` y `steam_id`. Con la primera partida de CS:GO, cualquiera podría saber la cuenta real de cada jugador. `player_elo` ya muestra claves `csgo:<cuenta>` sin sesión. La API sí la oculta | Con la clave anónima: `/rest/v1/match_player_stats?select=player_id,steam_id` (hoy trae las de v34) y `/rest/v1/player_elo?steam_id=like.csgo*` | Solo la ven el dueño y el staff (plan, "A confirmar") | Políticas `using (true)` y permiso de lectura para `anon`. En la copia no hay partidas de CS:GO: el cruce con una de CS:GO se deduce de los permisos, no se vio. Revisar igual `match_player_extra`, `match_clips`, `match_clutches` y `live_match_players` |
| 3 | medio | Para ti y Tarjeta, con CS:GO | El aviso de vincular la cuenta solo sale a quien no tiene ficha. Quien ya juega v34 no ve nada: "Tu nivel" sale con guiones y el perfil dice "Jugador vinculado" | `csgo_sinvip`, CS:GO arriba › Para ti y Mi perfil › Tarjeta | Avisar que falta la cuenta de Steam | `LevelCard.tsx` mira `player.nick`. Captura `barr-csgo_sinvip-csgo-home.png` |
| 4 | bajo | Fichas › Quitar cuenta | Sin motivo, el botón rojo dice "Un momento…", como si estuviera cargando | Fichas › csgo_sinvip › Quitar cuenta | "Quitar cuenta de Steam" apagado | `AdminSteamAccount.tsx:209`: `pending={remove.isPending \|\| !reasonOk}`. Captura `admin-4-quitar.png` |
| 5 | bajo | Jugar, en cola de CS:GO | Si un admin quita la cuenta, la base saca al jugador de la cola, pero la pantalla sigue en "Buscando" unos 29 s y después sale sin explicar nada | Poner cuenta, buscar partida y quitarla desde admin | Que salga pronto y diga por qué | API `queue: null` al instante; pantalla a los 28,6 s (medido una vez; en otra corrida seguía a los 6 s) |
| 6 | bajo | Mensajes de la base | "csgo_sinvip no tiene vinculado la cuenta de Steam" | Admin: crear un equipo de CS:GO con un capitán sin cuenta | "no tiene vinculada la cuenta de Steam" | `190_steam_oficial_csgo.sql`, líneas 565, 594 y 607 |
| 7 | bajo | `/steam-return` a mano, con cuenta ya vinculada | Ofrece "Vincular con Steam", aunque la cuenta solo la cambia un admin | Con cuenta vinculada, abrir `/steam-return` | Decir que ya está vinculada | Texto de la página |
| 8 | bajo | Vinculación con CS:GO › Cuentas conectadas | Debajo de "Cuenta de Steam" hay otro campo "Steam" (el link público), y su ayuda dice "tu SteamID se vincula con !claim" | CS:GO arriba › Vinculación | Otro texto con CS:GO | `ContactFields.tsx:120`; captura `link-csgo-con-cel.png` |
| 9 | bajo | `/steam-return` con un dato `openid.` de nombre raro | Sale "Los datos enviados no son válidos." en vez del aviso de empezar de nuevo | `/steam-return?state=<64 a>&openid.mode=id_res&openid.%3Cb%3E=1` | El mismo aviso que con datos rotos | Captura `ret-clave-rara.png` (una vez) |
| 10 | bajo | Para ti › Jugar una partida | Con CS:GO dice "9 En cola" y "0 de 4 Servidores libres": suma los dos juegos. No es de este cambio | CS:GO arriba › Para ti | Los números de CS:GO | `PlayCard.tsx:95-98`; `state.servers.by_game` ya los trae |

Capturas en `web/frontend/e2e/qa/capturas/csgo-steam/` (ignoradas por git).

## Lo que anda bien
- **Ventana sin cuenta:** escritorio y celular, claro y oscuro, sin desbordes. Cancelar y Escape la cierran, "Abrir CS:GO en Steam" va en otra pestaña y "Vincular con Steam" lleva a la dirección oficial. Al volver atrás sigue CS:GO elegido.
- **Textos de grupo (simulado):** le falta a otro, a varios, y a los dos.
- **La API rechaza** buscar sin cuenta con `STEAM_NOT_LINKED`. Con cuenta entra a la cola y sale.
- **`/steam-return`:** a mano, con `cancel` y con datos rotos explica qué pasó. Sin sesión va a iniciar sesión y conserva la dirección.
- **El `state`:** el de otra cuenta, el repetido y el inventado se rechazan.
- **Vinculación** cambia al instante con el selector de arriba.
- **Con v34:** en Para ti, Jugar, Mi equipo y Mi perfil no hay ventana, textos de CS:GO ni pedidos a `/api/v1/steam/*`. `/me/steam-requests` es la de siempre.
- **Torneo e inscripción** ("Sin cuenta de Steam") y Mi equipo sin equipo.
- **Admin:** poner, cambiar, quitar y ver los cambios. Jugador, soporte y moderador reciben `403`.

## Lo que quedó creado
- Nada activo: sin cuentas de Steam, sin búsquedas y con el equipo y los torneos `QA` borrados.
- No se puede deshacer: 13 filas en `steam_account_log` de `csgo_sinvip` (entre los ids 26 y 59, motivo "QA prueba") y los avisos "Se borró el equipo QA Equipo Steam" en su campana.

## Ideas (no son bugs)
- El campo del admin acepta `STEAM_0:1:5` y lo convierte. Su ayuda dice que no es el SteamID de ClientMod: sería más seguro rechazar ese formato.
- Cancelar en Steam se muestra en rojo, como un error: podría ser un aviso neutro.
