# csgo_port: CMLeague para CS:GO

Port de los plugins de CMLeague a CS:GO (Legacy, 1.38.8.1), más la base y la web para jugar varios juegos. Está todo en esta carpeta: lo de v34 (`server/`, `supabase/`, `web/`) no se toca, y lo de CSSO sigue en `csso_port/`.

**En producción desde el 2026-12-14, con CS:GO deshabilitado** ([`2026-12-14-csgo-en-produccion`](../docs/bitacora/2026-12-14-csgo-en-produccion/)): los replanteos 178 a 189 y los parches de `web/` (API, web, manual y legales) están en `main`. Falta lo de los servidores de juego, el launcher, el agente 0.7.3, el HUD y las imágenes de la tienda en el R2 (ver "Falta"). El reporter en CS:GO sigue con `csstv_send "0"` hasta que haya un servidor de CS:GO.

## Al día con main (2026-12-06)

Puesto al día con el `main` del 2026-12-06 ([`2026-12-06-csgo-al-dia`](../docs/bitacora/2026-12-06-csgo-al-dia/)):

- **Replanteos renumerados:** 168 → `178`, 169 → `179`, 170 → `180`, 171 → `181`, 172 → `182` (`main` usa del 167 al 175). Probados sobre el esquema de hoy, con las pruebas de Kyan y la ida y vuelta con las inversas.
- **Versiones:** la de `main` de la que parte cada uno más `-juegos`, para no chocar con las próximas de `main`: reporter `2.13.3-juegos` (con los arreglos de la 2.13.2 y la 2.13.3), Bridge `1.4.1-juegos`, hud `1.1.0-juegos`, qol `1.6.0-juegos`, allchat `1.0.2-juegos`, calladmin `1.1.0-juegos`, aimstats `1.0.1-juegos` y password `1.1.0-juegos`. `cml_skins` sigue en 1.2.0 (no existe en `main`). Agente del anticheat: `0.7.3` (sobre el 0.7.2 de `main`).
- **Cuando `main` cambie un plugin,** se le aplica el mismo cambio a la copia de `scripting/` y se le cambia la versión base (`2.14.0-juegos`, que suma a la `2.13.4` el 2 vs 2 en modo Wingman; `2.14.1-juegos`, lo de la `2.13.5`; `2.14.2-juegos`, lo de la `2.13.6`; `2.14.3-juegos`, el TAB de CS:GO).

### Orden para aplicar

Base (después del 177; si `main` ya usó esos números, se corren al siguiente libre):

1. `supabase/178_juegos.sql`
2. `supabase/179_cuchillos_y_skins.sql` y `skins/catalogo_csgo.sql`
3. `supabase/180_elo_por_juego.sql`
4. `supabase/181_anticheat_juegos.sql`
5. `supabase/182_nombre_stattrak_stickers.sql` y `skins/catalogo_stickers.sql`
6. `supabase/183_todo_por_juego.sql`
7. `supabase/184_todo_por_juego_2.sql`
8. `supabase/185_todo_por_juego_3a.sql`
9. `supabase/186_todo_por_juego_3b.sql`
10. `supabase/188_inventario_en_perfil.sql`: el inventario de CS:GO en el perfil y los presets (Daniel, 2026-12-14). Va después del 187 de `main`. Ver [`2026-12-14-csgo-inventario-en-perfil`](../docs/bitacora/2026-12-14-csgo-inventario-en-perfil/).
11. `supabase/189_juegos_habilitables.sql`: habilitar y deshabilitar juegos desde Administración, con un aviso a todos como máximo una vez por día de cada tipo (Daniel, 2026-12-14). Ver [`2026-12-14-juegos-habilitables`](../docs/bitacora/2026-12-14-juegos-habilitables/).
11b. `supabase/190_steam_oficial_csgo.sql`: la cuenta oficial de Steam para CS:GO, aparte del SteamID de ClientMod (Daniel, 2026-12-18). Va en la misma tanda que la API y la web. **En producción desde el 2026-12-19.** Ver [`2026-12-18-steam-oficial-csgo`](../docs/bitacora/2026-12-18-steam-oficial-csgo/).
11c. `supabase/191_cola_por_juego.sql`: la cola de cada juego por separado en Jugar e Inicio (Daniel, 2026-12-18). Va después del 190. **En producción desde el 2026-12-19.** Ver [`2026-12-18-cola-por-juego`](../docs/bitacora/2026-12-18-cola-por-juego/).
11d. `supabase/192_guantes.sql` y `skins/catalogo_guantes.sql`: los 72 guantes de la tienda (Daniel, 2026-12-18). Van después del 191. **En producción desde el 2026-12-19.** Ver [`2026-12-18-csgo-guantes`](../docs/bitacora/2026-12-18-csgo-guantes/).

Web, launcher y HUD, desde la raíz con `git apply`, en este orden:

1. `web/178_juegos.patch`
2. `web/179_cuchillos_y_skins.patch`
3. `web/tienda_csgo_imagenes.patch` (y poner las imágenes en `web/frontend/public/csgo/`, que queda en el `.gitignore` de `web/frontend`; ver "La tienda con imágenes")
4. `web/tienda_csgo_vista_previa.patch`
5. `web/182_nombre_stattrak_stickers.patch`
6. `web/181_anticheat_juegos.patch`
7. `web/launcher_juegos.patch`
8. `web/manual_y_legales.patch`: la página **Jugar en CS:GO** del manual, `!knife` y `!ws` en los comandos del jugador, lo del admin (servidores, tienda y anticheat), y términos y privacidad
9. `web/hud_armas_csgo.patch`: nombres de las armas de CS:GO en el HUD, con el ícono de su equivalente de CS:S
10. `web/selector_y_arreglos_qa.patch`:
    - el selector de juego de la barra de arriba (Jugar, Ranking y la Tienda arrancan en el elegido);
    - los arreglos de la QA del 2026-12-10: la tienda de CS:GO pide de a tandas a la API con filtros y orden, los cuchillos ya no salen vacíos, Jugar cuenta los servidores del juego elegido, el alta de servidores recibe el juego y el manual cuenta el selector.

    Ver `docs/bitacora/2026-12-06-csgo-al-dia/DOCUMENTACION.md`.
11. `web/arreglos_qa_20261211.patch`: los arreglos de la QA del 2026-12-11. La búsqueda de la tienda por palabras, Jugar sin servidores del juego, el nombre del modo en todos lados (también en Discord y en el launcher), el juego de un servidor en el mismo guardado que lo demás, la tienda en el celular y el manual.
12. `web/183_todo_por_juego.patch`: baneos, sanciones y equipos por juego (etapa 1). Va en la misma tanda que el replanteo `183`. Ver [`2026-12-11-todo-por-juego`](../docs/bitacora/2026-12-11-todo-por-juego/).
13. `web/184_todo_por_juego_2.patch`: partidas, ranking, perfil, temporadas y medallas por juego (etapa 2). Va en la misma tanda que el replanteo `184`. Ver [`2026-12-12-todo-por-juego-etapa-2`](../docs/bitacora/2026-12-12-todo-por-juego-etapa-2/).
14. `web/185_todo_por_juego_3a.patch`: torneos, draft, PCW, Resultados y mapas por juego (etapa 3a). Va en la misma tanda que el replanteo `185`. Ver [`2026-12-12-todo-por-juego-etapa-3a`](../docs/bitacora/2026-12-12-todo-por-juego-etapa-3a/).
15. `web/186_todo_por_juego_3b.patch`: ajustes del ELO y del armado, tierlists, clips, nivel junto a los nombres y Administración por juego (etapa 3b). Va en la misma tanda que el replanteo `186`. Ver [`2026-12-12-todo-por-juego-etapa-3b`](../docs/bitacora/2026-12-12-todo-por-juego-etapa-3b/).
15b. `web/stickers_por_skin.patch`: los stickers son de cada skin (Daniel, 2026-12-13). Un sticker comprado va en todas tus skins de armas, puestas o no, y "Ajustar" sirve para lo que no tienes puesto. Ver [`2026-12-03-csgo-nombre-stattrak-stickers`](../docs/bitacora/2026-12-03-csgo-nombre-stattrak-stickers/).
15c. `web/tienda_csgo_paginas.patch`: la tienda de CS:GO de a páginas (Daniel, 2026-12-13). Ver [`2026-12-06-csgo-al-dia`](../docs/bitacora/2026-12-06-csgo-al-dia/GUIA_IMPLEMENTACION.md). **Trae un cambio en `deploy/vps/Caddyfile`** (caché de una semana para `/csgo/*`): al desplegar, copiarlo al VPS y recargar Caddy.
15d. `web/inventario_en_perfil.patch`: la pestaña **Inventario** del perfil (lo puesto y lo comprado de CS:GO, que el dueño puede ocultar) y los **presets** de los VIP en Inventario (Daniel, 2026-12-14). Va en la misma tanda que el replanteo `188`. Trae `CsgoParts.tsx`, con lo que antes compartía `CsgoPanel.tsx`, y cambia la fecha de términos y privacidad. Ver [`2026-12-14-csgo-inventario-en-perfil`](../docs/bitacora/2026-12-14-csgo-inventario-en-perfil/).
15e. `web/juegos_habilitables.patch`: Administración › Servidores › **Juegos**, el selector de arriba con los juegos deshabilitados apagados, la pestaña CS:GO de la Tienda apagada y los avisos `game_enabled` y `game_disabled` (Daniel, 2026-12-14). Va en la misma tanda que el replanteo `189`. Ver [`2026-12-14-juegos-habilitables`](../docs/bitacora/2026-12-14-juegos-habilitables/).
16. `launcher/game.rs.patch`, `launcher/lib.rs.patch` y copiar `launcher/games.rs` a `launcher/src-tauri/src/`
17. `agent/agente_0.7.3_juegos.patch`

## Qué hay

| Carpeta | Qué es |
|---|---|
| `scripting/` | Los 12 plugins (desde el 2026-12-31, `csstv_sell` y `csstv_pedir`, solo para CS:GO). `csstv/game.inc` detecta el juego por la carpeta: `cstrike` (v34), `csso` o `csgo`. El mismo código compila para los tres |
| `plugins/` | Los `.smx`, compilados con el `spcomp` del SourceMod 1.12 oficial. **Son los de Kyan del 2026-12-04:** hay que volver a compilarlos con los fuentes al día (ver "Falta") |
| `extensions/windows/` | System2 3.3.2 y Socket 3.0.2 (JoinedSenses), de sus releases oficiales. En CS:GO sirven tal cual, no hace falta compilarlas. Las de Linux no van en el repo (ver `servidor/README.md`) |
| `cfg/` | `cfg/csstv/*.cfg` y `cfg/sourcemod/*.cfg` de plantilla, y `cfg/gamemode_competitive_server.cfg` (obligatorio, ver abajo) |
| `supabase/178_juegos.sql` | Replanteo 178: varios juegos en la base (modos, servidores, partidas y ELO por juego) |
| `supabase/reversas/178_juegos.sql` | La inversa |
| `web/178_juegos.patch` | La API y la web para varios juegos, como parche sobre `web/` |
| `scripting/cml_skins.sp` | Cuchillos, guantes y skins de la tienda (`!knife`, `!gloves` y `!ws`), solo CS:GO. Ver "Cuchillos y skins" |
| `supabase/179_cuchillos_y_skins.sql` | Replanteo 179: cuchillos y skins en la tienda (después del 178), con su inversa en `supabase/reversas/` |
| `skins/` | `catalogo.mjs`, que arma el catálogo con los archivos del juego, y lo que genera: `catalogo_csgo.sql` y `catalogo_csgo.json`. `imagenes.mjs` y `vpk.mjs` sacan las imágenes del cliente a `skins/img/`, que no va en el repo |
| `web/tienda_csgo_imagenes.patch` | La tienda de CS:GO rehecha, con imágenes (va después de `179_cuchillos_y_skins.patch`). Ver "La tienda con imágenes" |
| `web/tienda_csgo_vista_previa.patch` | La vista previa de CS:GO y "Probar en la vista previa" (va después de `tienda_csgo_imagenes.patch`). Ver "Vista previa, inventario y sincronización" |
| `supabase/182_nombre_stattrak_stickers.sql` | Replanteo 182: nombre, StatTrak y stickers (después del 179), con su inversa en `supabase/reversas/`. Después, `skins/catalogo_stickers.sql` (6945 stickers) |
| `web/182_nombre_stattrak_stickers.patch` | La API y el editor "Ajustar" con nombre, StatTrak y stickers, y la pestaña Stickers (va después de `tienda_csgo_vista_previa.patch`). Ver "Nombre, StatTrak y stickers" |
| `supabase/189_juegos_habilitables.sql` | Replanteo 189: juegos habilitables (`games.enabled`, los bloqueos de la cola y la tienda y el aviso de una vez por día), con su inversa en `supabase/reversas/` |
| `supabase/190_steam_oficial_csgo.sql` | Replanteo 190: la cuenta oficial de Steam de cada ficha para CS:GO (`player_steam_accounts`) y el esquema `interno`, con su inversa en `supabase/reversas/` |
| `supabase/191_cola_por_juego.sql` | Replanteo 191: quiénes buscan, los activos, las partidas en vivo y los servidores de cada juego, con su inversa en `supabase/reversas/` |
| `supabase/192_guantes.sql` | Replanteo 192: el tipo `glove` de la tienda y el lugar `gloves`, con su inversa en `supabase/reversas/`. Después, `skins/catalogo_guantes.sql` (72 guantes) |
| `supabase/193_ofertas.sql` | Replanteo 193: las ofertas de la tienda de CS:GO (`shop_deals`), con su inversa en `supabase/reversas/` |
| `supabase/194_ofertas_sin_precio.sql` | Replanteo 194: en oferta, un precio vacío sigue vacío. Va siempre con el 193 (misma inversa) |
| `supabase/196_mapas_wingman.sql` | Replanteo 196: los 7 mapas del 2 vs 2 (modo Wingman), con su inversa. Va con el reporter 2.14.0 |
| `supabase/195_modo_sin_elo.sql` | Replanteo 195: una sala de un modo sin ELO no mueve el ELO, con su inversa |
| `supabase/188_inventario_en_perfil.sql` | Replanteo 188: el inventario de CS:GO en el perfil (público, se puede ocultar) y los presets de los VIP, con su inversa en `supabase/reversas/` |
| `web/inventario_en_perfil.patch` | La pestaña Inventario del perfil y los presets en Inventario (va después de `tienda_csgo_paginas.patch`) |
| `web/juegos_habilitables.patch` | La pestaña Juegos de Administración, el selector y la tienda con los juegos deshabilitados, y sus avisos (va después de `inventario_en_perfil.patch`) |
| `extensions/*/PTaH.ext.2.csgo.*`, `extensions/gamedata/PTaH.games.txt` | PTaH 1.1.4, de su release oficial: la usa `cml_skins` para los stickers (opcional) |
| Capturas de la tienda | No van en el repo: están en la rama de Kyan (`git show origin/kyan/csgo:csgo_port/capturas/<archivo>`) |
| `web/179_cuchillos_y_skins.patch` | La API y la pestaña "CS:GO" de la tienda, como parche después del 178 |
| `pruebas/` | Plugins de prueba (`fase0_*`, `fase1_partida`, `fase2_socket`, `fase3_skins`) y `mock_supabase.mjs` (un Supabase y un relay del HUD falsos) |

## Armar un servidor de CS:GO (Windows o Linux)

**Atajo:** [`servidor/armar.sh`](servidor/armar.sh) baja Metamod y SourceMod y les pone encima lo nuestro; [`servidor/README.md`](servidor/README.md) dice qué completar en cada servidor.

1. **Servidor dedicado:** con SteamCMD, `app_update 740` (CS:GO Legacy).
2. **Metamod y SourceMod oficiales.** Probados: Metamod 1.11.0 (git1163 en Windows, git1156 en Linux) y SourceMod 1.12.0.7264.
3. **Extensiones:**
   - Windows: `extensions/windows/*.dll` a `addons/sourcemod/extensions/`.
   - Linux: los `.so` de System2, Socket y PTaH de sus releases a `addons/sourcemod/extensions/`, y `data/system2/` del paquete de System2 a `addons/sourcemod/data/`.
4. **Plugins y cfgs:**
   - `plugins/*.smx` a `addons/sourcemod/plugins/`.
   - `cfg/` a `csgo/cfg/`, también `gamemode_competitive_server.cfg`.
   - Lo propio de cada servidor va en `cfg/sourcemod/csstv_reporter.cfg`: token, tag, `csstv_mm` y `csstv_hud_*`.
5. **Línea de arranque:** `-game csgo -tickrate <el que se elija> +game_type 0 +game_mode 1 +mapgroup mg_active +sv_hibernate_when_empty 0 +map de_dust2`.
   - `+sv_hibernate_when_empty 0` hace falta porque, hibernando, CS:GO frena los timers de los plugins.
   - El `+mapgroup` evita que el modo competitivo busque un grupo de mapas que no existe.
6. **`tv_enable 1` y `tv_port`** van en el `server.cfg`, antes de cargar el mapa, como en v34. Si no, no se graba el demo.
7. **Juego en Administración › Servidores:** ponerle "CS:GO" (con el parche de la web y el replanteo 178).

### Por qué `gamemode_competitive_server.cfg`

CS:GO ejecuta `gamemode_competitive.cfg` al cargar el mapa y en cada reinicio de la partida, o sea en el LO3 del reporter, y pisa `live.cfg`:

- Cambia de lado solo a las 15 rondas (`mp_halftime 1`).
- Termina la partida por tiempo (`mp_timelimit 5`) o a las 30 rondas.
- Pasa al mapa siguiente.

Después de ese archivo ejecuta `gamemode_competitive_server.cfg`, que es donde va lo nuestro. El medio tiempo, la prórroga y el final los decide el plugin, como en v34.

**`mp_maxrounds` en CS:GO es 999, nunca 0.** En CS:S, 0 es "sin límite"; en CS:GO, da la partida por terminada al instante: "Going to intermission" al cargar el mapa, la partida trabada en la ronda de cuchillo y SourceMod pasando al mapa siguiente. El reporter con juegos (2.13.3-juegos) pone 999 en CS:GO, y `warmup.cfg` y `gamemode_competitive_server.cfg` también.

## Diferencias de CS:GO que cubre el port

- **Armas con la misma clase:**
  - Algunas comparten clase con otra:
    - la M4A1-S con la M4A4 (`weapon_m4a1`);
    - la USP-S con la P2000 (`weapon_hkp2000`);
    - la CZ75 con la P250 (`weapon_p250`);
    - el R8 con la Deagle (`weapon_deagle`);
    - la MP5-SD con la MP7 (`weapon_mp7`).
  - `Game_WeaponClass` las separa por `m_iItemDefinitionIndex` (60, 61, 63, 64 y 23).
  - Las stats usan los nombres de CS:GO (decisión de Kyan): `m4a1` es la M4A4, `glock` es la Glock-18 y `sg556` es la SG 553. Son 53 armas, con los precios de `items_game.txt`.
- **Granadas:** en `m_iAmmo`, HE 14, flash 15, smoke 16, molotov e incendiaria 17, decoy 18. La incendiaria es `weapon_incgrenade`, y el cuchillo del T es `weapon_knife_t`.
- **`player_death`:** `attackerblind` y `thrusmoke`.
- **`round_end`:** el motivo es el de CS:S + 1. `Game_NormalizeRoundReason` lo pasa a la numeración de v34.
- **Mensajes de usuario en protobuf:** SourceMod no tiene los `BfRead` en CS:GO.
  - El chat de todos (`csstv_allchat`) lee y escribe `SayText2` en protobuf.
  - El menú de modelos (`Msg_VguiMenu`) no se toca.
  - El chat con colores RGB de `calladmin`, `password` y `qol` usa `PrintToChat`, con los colores de CS:GO.
- **`mp_buytime` en segundos** (en CS:S son minutos; `live.cfg` tuvo `0.25` hasta el 2026-12-31 y no se podía comprar) y `mp_roundtime_defuse`/`_hostage`, porque CS:GO usa esos y no `mp_roundtime`.
- **Cvars que no existen en CS:GO,** sacadas de las cfg: `mp_flashlight`, `mp_footsteps`, `mp_fadetoblack` y `mp_winlimit`.
- **`m_iClass`** existe, como en v34: el cambio de lado usa el camino de siempre.
- **Anticheat:** desde el agente 0.7.3 y el Bridge 1.4.1-juegos (replanteo 181, [`2026-12-03-anticheat-csgo-y-csso`](../docs/bitacora/2026-12-03-anticheat-csgo-y-csso/)) se exige el agente también en CS:GO: reconoce `csgo.exe` junto a su carpeta `csgo`.

## La base: replanteo 178 (`supabase/178_juegos.sql`)

Sirve para CSSO y CS:GO a la vez. Lo de v34 queda igual.

- **Juegos y modos:**
  - Tabla `games` (`v34`, `csso`, `csgo`) y `game_modes.game`.
  - Modos nuevos `csgo_5v5`, `csgo_2v2`, `csso_5v5` y `csso_2v2`, apagados (`active = false`).
  - Mapas de CS:GO en `map_pool`: overpass, vertigo, ancient y anubis, sin mixes ni veto.
  - Pool de los modos de CS:GO: ancient, anubis, inferno, mirage, nuke, overpass y vertigo.
- **Servidores y partidas:**
  - `game_servers.game` y `matches.game`. Un trigger le pone a la partida el juego de su servidor.
  - `server_free` y `mm_free_server` reciben el juego (por defecto `v34`, así `booking_assign` sigue igual). Una sala de CS:GO solo toma un servidor de CS:GO.
  - El juego se cambia con un `update` de la fila, junto con lo demás. El trigger `game_servers_game` rechaza el cambio si el servidor tiene partidas de otro juego o una sala abierta.
- **Resultados:** `csstv_ingest` rechaza un resultado cuyo `game` (el reporter con juegos lo manda; sin él, v34) no sea el del servidor.
- **ELO por juego:**
  - Las claves de `player_elo` de los otros juegos llevan el juego delante (`csgo:7656…`).
  - `elo_key` mira `cml.elo_game`, que pone `elo_apply_match` con el juego de la partida y que se restablece después, también si hay error. Lo mismo hace `mm_elo_stake`.
  - `mm_join` arma los equipos con el ELO del juego del modo (`mm_player_elo_game`). Sin ningún servidor de ese juego, no deja entrar a la cola; la región también se mira entre los servidores de ese juego.
  - `game_ranking(juego)` da la tabla de un juego.
- **Temporadas:** el reinicio y el pico solo tocan v34.
- **Respaldo para volver atrás:** guarda las funciones que cambia, con sus permisos, en `replanteo178_funciones`. La inversa las vuelve a poner.

### Probado en una copia local (PostgreSQL 17 portable, todos los replanteos y un shim de Supabase)

- **Servidores:** cada sala elige un servidor de su juego. v34 toma el de v34, CS:GO el de CS:GO, y CSSO ninguno, porque no había.
- **Resultado de CS:GO:**
  - La partida queda con `game = 'csgo'`.
  - El ELO va a las claves `csgo:` (1029 y 967), y el de v34 no cambia.
  - Una partida de v34 solo mueve las claves de v34.
- **Rechazos:** un resultado de otro juego que el del servidor se rechaza, en los dos sentidos.
- **Consultas:**
  - `mm_player_elo_game`: csgo 1029, csso 1000, v34 1029.
  - `game_ranking('csgo')` da la tabla, y `game_ranking('v34')` vuelve vacía.
- **`elo_recompute_all`:** reproduce exactamente las 16 filas, y `cml.elo_game` queda vacío después.
- **Cierre de temporada:** reinicia v34 (2500 → 1750) y deja CS:GO en 2500.
- **Ida y vuelta:** se aplicó el 178 y su inversa, y el `pg_dump` del esquema queda idéntico al de antes, permisos incluidos.

### Lo que no entra en el 178

- Temporadas por juego.
- ELO por juego en el perfil y en el historial: hoy muestran el de v34.
- El medidor de ELO de Jugar: muestra el de v34 aunque se elija CS:GO.
- Avisos de ELO de CSSO y CS:GO: `tg_notify_player_elo` no encuentra la ficha de esas claves.
- `elo_recompute_player` para esas claves: al sumar o quitar un SteamID, solo se recalcula v34.
- Mixes en vivo sin el juego.
- Torneos y PCW, que siguen solo en v34.

## La web (`web/178_juegos.patch`)

Para aplicarlo, desde la raíz: `git apply csgo_port/web/178_juegos.patch`. Después hay que regenerar los tipos:

- `pnpm gen:api` en `web/frontend`, con la API corriendo;
- `pnpm db:types` en `web/backend`, con la base local.

Mientras tanto, el parche trae a mano lo que agregaría la regeneración.

- **Jugar:**
  - Si hay modos de más de un juego, aparece "Juego" (CS:S v34, CS:S Offensive, CS:GO) y después sus modos. Sin modos de otros juegos activos, se ve igual que hoy.
  - Los modos se muestran sin el prefijo ("5v5"), y en la lista de la cola con el juego ("CS:GO 5v5").
- **Administración › Servidores:** campo "Juego". Se guarda en el mismo `update` que lo demás: si se rechaza, no se guarda nada:
  - `400` si el servidor ya tiene partidas de otro juego;
  - `409` si tiene una sala abierta.
  
  También se puede filtrar la lista por juego (`?game=`).
- **Ranking:** pestañas por juego. CSSO y CS:GO muestran la tabla por ELO de su juego, de `GET /api/v1/mm/ranking/{game}`, con sesión. v34 sigue con lo de siempre.

Probado sobre una copia de `web/`:

- `tsc` de la API y de la web sin errores;
- ESLint sin errores en los archivos que cambian;
- las pruebas de la API: 754;
- las pruebas de la web de Jugar, Administración › Servidores y Ranking: 161.

## Prueba en local (2026-12-03, Windows)

Servidor dedicado de CS:GO, los 9 plugins y `node pruebas\mock_supabase.mjs <salida> 8787 27599`, con el reporter apuntado al Supabase falso.

- **Carga:** Metamod, SourceMod, System2 y Socket cargan, y los 9 plugins sin errores.
- **HTTPS:** responde 200.
- **HUD:** manda por UDP al relay falso.
- **Partida MR2 con 8 bots:** cuchillo, LO3, en vivo, medio tiempo con cambio de lado (el equipo "a", CT en las rondas 1 y 2, T en la 3 y la 4) y fin 3-1. El resultado se envió en 5 partes:
  - `"game":"csgo"` y la versión del reporter con juegos;
  - motivos en la numeración de v34: 0 bomba explotada, 6 desactivada, 8 ganan los T;
  - armas con el nombre de CS:GO: `hkp2000`, `glock`, `sg556`, `ak47`, `aug`, `p90` y `famas`.
- **Al terminar,** el reporter pasa al mapa siguiente del `mapcycle.txt`. El de la prueba era el que trae CS:GO; en producción va el nuestro.

**El servidor local apunta al Supabase falso:** nada de esto le escribió a la base real.

**Linux no se probó** (no había una máquina con Linux): los `.so` son los de los releases oficiales para Linux, sin cambios.

## La tienda con imágenes (2026-12-03)

La pestaña CS:GO de la tienda, rehecha (`web/tienda_csgo_imagenes.patch`, capturas en `capturas/`):

- **Imágenes:** una por skin y por cuchillo (las del inventario del juego) y una por arma, 1695 en WebP de 320×240 (10 MB). Se sacan del cliente de CS:GO Legacy:
  - `node skins/imagenes.mjs "<carpeta csgo del cliente>" <ruta de playwright> skins/img`. Lee `pak01_dir.vpk` con `vpk.mjs` (sin dependencias) y las pasa a WebP con Edge por Playwright.
  - En la web van en `web/frontend/public/csgo/`. Las imágenes no van en el repo (unas 8600, 64 MB): se generan con `skins/imagenes.mjs` desde el cliente de CS:GO, o se sacan de la rama de Kyan con `git archive origin/kyan/csgo csgo_port/skins/img | tar -x`. Hasta que se suban a R2, se copian a `web/frontend/public/csgo/` al desplegar.
- **El panel:** cabecera con el saldo; "Tu equipo en CS:GO" con la imagen de cada cosa puesta (se abre para elegir el desgaste con una barra y la semilla, o volver al de siempre); selector de armas con su imagen, por tipo (rifles, francotiradores, pistolas, subfusiles, pesadas y cuchillos ★); búsqueda en todas las armas; filtro por rareza; orden (más raras, más caras, más baratas o por nombre); "Solo lo que tengo"; tarjetas con el color de la rareza; y una ficha de cada artículo con el precio, lo que te queda y Comprar, Ponérmelo o Hazte VIP. Los cuchillos tienen "Ver sus skins".
- **En el inventario** se ven todas tus skins, no solo las de un arma (antes filtraba por la AK-47).
- **Catálogo corregido (`catalogo.mjs`):**
  - La rareza de cada skin es la de su caja o colección, como en el juego. Antes se tomaba la del paint kit, que no siempre coincide: la AK-47 | Asiimov y la AWP | Dragon Lore figuraban Clasificadas y son Encubiertas. Cambian rarezas y precios de 290 skins. Las de cuchillo son ★.
  - Las fases del Doppler y del Gamma Doppler y sus gemas tienen nombre propio ("Doppler (Fase 2)", "Doppler (Rubí)"…): antes había 25 nombres repetidos.
  - `catalogo_csgo.sql` cambió: volver a correr `docs/bitacora/2026-12-03-csgo-cuchillos-y-skins/pruebas/prueba_skins.sql` sobre la copia antes de aplicarlo.
- **Probado:** tsc, eslint y los 53 tests de la tienda.

### Vista previa, inventario y sincronización (2026-12-03)

- **Vista previa** (`web/tienda_csgo_vista_previa.patch`, después de `tienda_csgo_imagenes.patch`): en la pestaña CS:GO, el recuadro "Vista previa" de la tienda y del inventario muestra tu cuchillo (con la skin que le pusiste) en grande y tu equipo al lado. En la ficha de cada artículo, "Probar en la vista previa" lo pone en su lugar sin comprarlo, con "Probando: …" arriba para sacarlo. Una skin de cuchillo avisa si no tienes ese cuchillo puesto.
- **Inventario:** probado con capturas (`capturas/12_*` y `13_*`): cuchillos y skins tuyos, sin precios, con lo puesto marcado.
- **Sincronización con el juego:** `cml_skins` 1.1.0 vuelve a pedir lo de cada jugador al empezar cada ronda (`cml_skins_refresh`, 20 s como mínimo entre pedidos; `0` lo deja solo al entrar). Lo que compras o equipas en la web, y el fin del VIP, se ve desde la ronda siguiente sin reconectarse. Los comandos no cambian.
- **Probado:** los 3 tests de la pestaña CS:GO (uno nuevo de "Probar"), tsc y eslint; el plugin compila sin avisos. Sin probar: la recarga por ronda con una persona de verdad (los bots no piden nada a la base).

### Precios

Se generan en `skins/catalogo.mjs` (bloque PRECIOS y `rebaja`). Un mix da unos 25 puntos. **Desde el 2026-12-06 todo se paga con puntos** (Daniel): las skins y los stickers siguen siendo solo VIP, pero su `vip_price` se cobra en puntos (replanteo 179).

**Rebaja del 2026-12-13 (Daniel):** sobre los precios de antes, lo que costaba más de 2500 bajó 40 % y el resto 30 %, redondeado a 50. El precio VIP de los cuchillos (20 % menos) sale del rebajado. Entre 2501 y 2999 no había nada, así que el orden se mantiene: lo de 2500 queda en 1750 y lo de 3000 en 1800.

| Qué | Precio | Mixes aprox. |
|---|---|---|
| Cuchillo S (Butterfly, Karambit, M9 Bayonet) | 3600 puntos (2900 VIP) | 144 (116 VIP) |
| Cuchillo A (Bayonet, Talon, Skeleton, Stiletto) | 2700 (2150) | 108 |
| Cuchillo B (el resto) | 2100 (1700) | 84 |
| Cuchillo C (Gut, Navaja, Shadow Daggers) | 1750 (1400) | 70 |
| Skin por rareza: Consumo / Industrial / Militar / Restringida / Clasificada / Encubierta / Contrabando | 200 / 350 / 700 / 1250 / 1800 / 3000 / 5750 (la M4A4 Howl, única) puntos, solo VIP | 8 a 230 |
| Armas top (AK-47, AWP, M4A4, M4A1-S, Deagle, USP-S, Glock-18) | +20 % antes de la rebaja: 400 / 850 / 1450 / 2150 / 3600 | |
| Skin de cuchillo: gemas / Fade, Doppler y similares / intermedias / el resto | De 700 a 4500. En un cuchillo B: 3600 / 2100 / 1400 / 850 (S: 4500 / 2650 / 1750 / 1050) | |

Ejemplos: Butterfly Fade 2650, Butterfly Doppler (Rubí) 4500, AK-47 Asiimov 3600, AWP Dragon Lore 3600, M4A4 Howl 5750, P90 Sand Spray 200.

## Cuchillos y skins (replanteo 179)

Bitácora: [`2026-12-03-csgo-cuchillos-y-skins`](../docs/bitacora/2026-12-03-csgo-cuchillos-y-skins/). Unido a la tienda de puntos que ya existe, no un plugin de terceros:

- **Cuchillos:** para todos, con puntos, por categoría (de 1750 a 3600; 20 % menos siendo VIP). Ver "Precios".
- **Skins:** solo VIP, una por una, con puntos (de 200 a 5750 por rareza; las de cuchillo, por acabado, de 700 a 4500). Si se termina el VIP, quedan en el inventario pero no se ven.
- **Guantes:** solo VIP, 3000 puntos cada par, el mismo para T y CT (replanteo 192, cml_skins 1.3.0).
- **Dónde se eligen:** en la tienda de la web (pestaña "CS:GO") y en el juego, con `!knife`, `!gloves` y `!ws`. Se guarda en la base y vale en todos los servidores de CS:GO.

**Reglas de Valve:** dar ítems que el jugador no tiene va contra las reglas de servidores de Valve y puede costar el token del servidor (GSLT). Kyan decidió seguir igual el 2026-12-03, como la mayoría de los servidores con plugins de skins. Si bloquean un token, se saca `cml_skins.smx` y se pone otro.

### En el servidor

1. `plugins/cml_skins.smx` a `addons/sourcemod/plugins/`. Usa los cvars del reporter (`csstv_api_url`, `csstv_api_key`, `csstv_server_token`) y no le pide nada a la base con `csstv_send "0"`.
2. En `addons/sourcemod/configs/core.cfg`: `"FollowCSGOServerGuidelines" "no"`. Con "yes", SourceMod no deja dar cuchillos que no son el de siempre.
3. `cml_skins "0"` lo apaga sin sacar el plugin, y `cml_gloves "0"` apaga solo los guantes.

Al entrar, el plugin pide `csstv_loadout` (cuchillo, skins y lo que tiene la cuenta, una línea por cosa). Al aparecer cambia el cuchillo y le pone la skin a cada arma que agarra (`m_nFallbackPaintKit`, desgaste y semilla), y se la vuelve a dar en el momento para que se vea, con la misma munición. Un arma tirada conserva la skin de su dueño.

### En la base y la web

- `179_cuchillos_y_skins.sql` y después `skins/catalogo_csgo.sql` (19 cuchillos y 1623 skins, 496 de ellas de cuchillo). Para regenerar el catálogo: `node skins/catalogo.mjs "<carpeta de CS:GO>" skins`.
- `git apply csgo_port/web/179_cuchillos_y_skins.patch`, después del 178. Rutas: `GET /api/v1/shop/csgo` (catálogo) y `GET`/`PUT /api/v1/shop/csgo/loadout` (lo puesto). La compra sigue por `POST /api/v1/shop/items/{id}/buy`.
- La tienda de siempre, el inventario y Administración › Tienda no muestran los artículos de CS:GO (`game is null`): los precios se cambian con SQL, o con `admin_shop_item_update` para `price` y `vip_price`.

### Probado

- **Base (copia local):** compras con y sin VIP, precio VIP del cuchillo, skins sin VIP rechazadas, lugar equivocado, desgaste y semilla, lo que recibe un servidor de CS:GO, uno de v34 y un SteamID sin ficha, `!knife` y `!ws` por `csstv_loadout_set`, fin del VIP, permisos, que los cosméticos se sigan comprando igual y la ida y vuelta con la inversa (idéntica).
- **Plugin (bots y Supabase falso):** Karambit con Fade, AK-47 con Asiimov (desgaste 0.07, semilla 42) sin perder munición, de nuevo al reaparecer, en un AK recién dado, USP-S y M4A1-S, y vuelta al de siempre.
- **Web (copia de `web/`):** `tsc` de la API y la web, ESLint, las pruebas de la tienda (53, dos nuevas de la pestaña CS:GO) y las unitarias de la API.
- **Sin probar:** cómo se ve con un cliente de verdad, los menús `!knife` y `!ws` con una persona, las rutas nuevas contra una API con PostgREST (las pruebas de integración necesitan la Supabase local) y Linux.

## Nombre, StatTrak y stickers (replanteo 182)

Bitácora: [`2026-12-03-csgo-nombre-stattrak-stickers`](../docs/bitacora/2026-12-03-csgo-nombre-stattrak-stickers/). Como en CS:GO, va por artículo: cada cuchillo o skin tuya tiene su nombre, su StatTrak y sus stickers.

- **Nombre** (hasta 20 caracteres, sin `" \ < > % ;`) y **StatTrak**: gratis, en los cuchillos y las skins que tienes. El StatTrak cuenta las kills de verdad (con tu arma, contra el otro equipo, fuera del calentamiento); si lo apagas, el contador se guarda.
- **Stickers:** solo VIP, con puntos, uno por uno (`kind 'weapon_sticker'`, 6945 del juego: los de equipos y torneos y los autógrafos de jugadores, sin grafitis). Hasta 4 por skin de arma (no en cuchillos). Un sticker comprado va en todas las skins que quieras, puestas o no, y también repetido (Daniel, 2026-12-13). Precios por rareza (desde la rebaja del 2026-12-13): Alta calidad 100, Notable 300, Exótico 700, Extraordinario 1750; Crown (Foil) 3000; Howling Dawn y las holo de Katowice 2014 1800, y las de iBUYPOWER, Titan, Reason, Dignitas, LGB y Vox Eminor 4800.
- **Sincronización con la web:** lo que cambias en la web llega al servidor en la ronda siguiente (cml_skins 1.1.0). Al revés, la página vuelve a pedir lo puesto cada 15 s y al volver a la pestaña: lo que eliges con `!knife` o `!ws` y las kills del StatTrak aparecen solos.

### En el servidor

1. `plugins/cml_skins.smx` 1.2.0.
2. **PTaH 1.1.4** (para los stickers): `extensions/windows/PTaH.ext.2.csgo.dll` (en Linux, el `.so` de su release) a `addons/sourcemod/extensions/`, y `extensions/gamedata/PTaH.games.txt` a `addons/sourcemod/gamedata/`. Sin PTaH el plugin anda igual, pero no pone stickers.
3. El plugin lee las líneas nuevas de `csstv_loadout` (`T`, `N`, `X`), pone `m_szCustomName`, `m_nFallbackStatTrak` y los atributos 113+4n/114+4n, y manda las kills con `csstv_stattrak` al terminar cada ronda y cuando el jugador sale.

### En la base y la web

- `supabase/182_nombre_stattrak_stickers.sql` (después del 179) y después `skins/catalogo_stickers.sql`. Inversa en `supabase/reversas/` (se niega si alguien ya compró un sticker).
- `git apply csgo_port/web/182_nombre_stattrak_stickers.patch`, después de `tienda_csgo_vista_previa.patch`. Rutas nuevas: `PUT /api/v1/shop/csgo/items/{id}/mods` y `PUT /api/v1/shop/csgo/items/{id}/stickers`; `GET /api/v1/shop/csgo?kind=sticker`.
- Las imágenes de los stickers (`skins/img/csgo-sticker-*.webp`, 200×150) van con las otras a `web/frontend/public/csgo/`.

### Probado

- **Base (copia local, `c182`):** lo de VIP, el nombre (largo y caracteres), las reglas de los stickers (4 como mucho, sin repetir, solo los tuyos, en skins de arma), pasar un sticker de un arma a otra, las líneas del servidor, el StatTrak (skin de cuchillo y cuchillo, apagado guarda), el fin del VIP, los permisos y la ida y vuelta con la inversa (idéntica).
- **Plugin (servidor local con bots y PTaH):** nombre, StatTrak (calidad 9) y stickers en los lugares 0 y 2 de la AK; el Karambit con nombre y ★; 5 kills contra el otro equipo suben el contador en el momento (5 → 10), las 4 contra compañeros no cuentan, y al terminar la ronda manda `{"weapon_ak47":5}`.
- **Web:** `tsc`, ESLint, 56 pruebas de la tienda (dos nuevas: la pestaña Stickers y "Ajustar") y 8 unitarias de la API (dos de leer de a 1000). Capturas 15 a 21 en `capturas/`.
- **Tope de 1000 filas:** la Supabase del VPS devuelve como mucho 1000 filas por pedido (`PGRST_DB_MAX_ROWS`). El parche 182 lee los stickers y la lista de armas de a 1000; también arregla el selector de armas del 179, que pedía las 1623 skins de una vez y en producción se habría cortado.
- **Sin probar:** cómo se ven el nombre, el StatTrak y los stickers con un cliente de verdad, las kills con cuchillo (el plugin las cuenta con la clase del cuchillo elegido), las rutas nuevas contra PostgREST y Linux.

## Falta

1. ~~Recompilar los `.smx`~~: hecho el 2026-12-08 con el `spcomp` 1.12.0.7264 (los 10, sin avisos).
2. **Aprobación y despliegue:** el visto bueno de Daniel a los replanteos 178 a 186; aplicarlos (ver "Orden para aplicar") y aplicar los parches en las ramas que digan las reglas del matchmaking.
3. ~~**Un servidor de CS:GO real**~~ **Hecho el 2026-12-18:** "CM League CS:GO #1" en MVZG (`38935e89`, `190.104.34.3:27050`, Linux), oculto y sin matchmaking hasta probarlo con jugadores ([`2026-12-18-servidor-csgo-1`](../docs/bitacora/2026-12-18-servidor-csgo-1/)).
4. **Activar los modos de CS:GO** (`game_modes.active`) cuando haya servidor.
5. **Anticheat:** compilar y publicar el agente 0.7.3 (64 y 32 bits, con sus hashes en Administración › Anticheat), aplicar el 181 y después pasar el Bridge `1.4.1-juegos` de `disabled/` a `plugins/` en los servidores de CS:GO.
6. **Launcher:** `cargo check` con los parches (en la PC de Daniel no hay Rust). Los clips siguen siendo solo de ClientMod.
7. **HUD:** las armas de CS:GO sin equivalente en CS:S salen con la calavera; para íconos propios hace falta una fuente o imágenes de las armas de CS:GO.
8. **Lo de "Lo que no entra en el 178"** (ELO por juego en el perfil, el historial y Jugar; temporadas por juego; avisos de ELO; torneos y PCW en CS:GO), si se quiere tener completo.
9. **Probar con un cliente de verdad:** hecho en Windows el 2026-12-10 (ver `docs/bitacora/2026-12-06-csgo-al-dia/GUIA_IMPLEMENTACION.md`, "Con un cliente de verdad"): cuchillo, skins, `!ws` (agrupa por arma), el cambio en la mano y la sincronización entre la base y dos servidores. El sticker se vio en la AK. Faltan el StatTrak en una partida en vivo, ver el nombre al inspeccionar, y Linux.
10. **Reglas de Valve (GSLT):** dar ítems que el jugador no tiene puede costar el token del servidor. Lo aceptaron Kyan (2026-12-03) y Daniel (2026-12-06), con los tokens de una cuenta secundaria.
11. ~~Las imágenes en R2~~ **Hecho el 2026-12-15:** en `cmleague-descargas`, carpeta `csgo/`; la web las pide a `https://descargas.cmleague.lat/csgo/` en producción. Si cambia el catálogo, subir también las nuevas; el bucket está en la cuenta de Cloudflare de Agus (`fedc1b83…`, la de `cloudflare/demo-worker/wrangler.toml`), no en la de `CF_ACCOUNT_ID_CLIPS`: con esa cuenta R2 responde `AccessDenied` aunque la llave `*_R2_APP_DOWNLOAD` esté bien.
12. **Los tokens (GSLT)** de una cuenta de Steam secundaria (Daniel, 2026-12-06), uno por servidor y uno de repuesto, **con App ID `4465480`** (no `730`). Hechos el 2026-12-18 (`CSGO_GLST_1` y `CSGO_GLST_REPUESTO` en el `.env`).
13. **Videos de los clips de CS:GO:** desde el 186 se guardan sin video (Daniel, 2026-12-12). Para grabarlos hace falta un grabador con CS:GO; mientras tanto, el grabador toma solo los de v34.
