# Pendientes

Todo lo que se planteó o se empezó y todavía no está terminado o desplegado. Actualizado el **2026-12-28** (auditoría y correcciones de frontend en `kyan/newcmleague`; todavía sin desplegar).

## Las voces de los clips automáticos, más fuertes y con su tono (2026-12-31): commiteado, falta el portátil

Cada jugador se lleva al mismo volumen y la voz se reproduce a 44,1 kHz (a 48 kHz sonaba aguda). Solo `render/` ([guía](bitacora/2026-12-31-clips-voz-volumen-y-tono/GUIA_IMPLEMENTACION.md)). Falta:

1. Que Daniel escuche `D:\CMLeague_Render\videos\prueba_voces_nuevas_cbble_spr.mp4`.
2. Push y `git pull` en el portátil, con la tarea "CMLeague clips" sin una corrida a mitad, y escuchar el primer clip.
3. El changelog.

## Arreglos de las primeras partidas de CS:GO (2026-12-31): en producción; falta el changelog

Colores, TAB al cambiar de lado, compra de 20 s, ronda de 1:55, `!usp`/`!p2000`/`!m4a1`/`!m4a4`, `!sell` y pedir con la R ([guía](bitacora/2026-12-31-csgo-primeras-partidas/GUIA_IMPLEMENTACION.md)). Falta:

1. Verlo con jugadores: la R con dos personas, el TAB en una partida entera y los colores en el 2 vs 2. Los colores del 5 vs 5 y que la elección quede guardada, vistos por Daniel el 2026-12-31.
2. ~~Subirlo al CS:GO #1~~ Hecho el 2026-12-31 (06:42 UTC): reporter `2.14.3-juegos` (incluye la `2.14.1` y la `2.14.2`), `csstv_qol`, `cml_skins`, `csstv_sell`, `csstv_pedir`, el Bridge `1.4.3-juegos` y los cfg.
3. ~~La web (manual y privacidad)~~ hecha el 2026-12-31 (`6f53afd2`). Falta publicar el changelog, y volver a desplegar la API por el manual (`!m4` y cuándo se eligen las armas).
4. **Demos del CS:GO #1:** ~~Worker de demos y `PTERO_KEY_38935e89`~~ hecho el 2026-12-31. Las 4 de ese día subieron completas.
5. **Tarjeta y alerta de presupuesto** en la cuenta de Cloudflare de Daniel (`f9aab74b…`): ahí van las demos que no son de v34, con tope de 60 GB (unos 0,90 USD al mes).
6. Aparte: el Bridge de v34 (`server/`) tiene el mismo error que se corrigió en el de CS:GO (avisarle a quien todavía está cargando el mapa).

## PCW y torneo sin espectadores de los equipos (2026-12-29): subido, falta que cargue

Reporter **2.13.6** subido a #1, #2, #3 y #4. Falta confirmarlo en `mm_server_state.plugin_version`, ~~subir la `2.14.2-juegos` al CS:GO #1~~ (va en la `2.14.3`, subida el 2026-12-31) y publicar el changelog ([guía](bitacora/2026-12-29-pcw-sin-espectadores/GUIA_IMPLEMENTACION.md)). Aparte: los servidores tienen 12 lugares (uno del SourceTV); preguntar a los hostings por más.

## Calendario para filtrar los clips por día: en producción desde el 2026-12-30

Solo la web. Falta publicar el changelog ([guía](bitacora/2026-12-30-calendario-de-clips/GUIA_IMPLEMENTACION.md)).

## Filtros de clips y la estrella en la ficha pública: en producción desde el 2026-12-30

Solo la web. Falta publicar el changelog ([guía](bitacora/2026-12-30-filtros-de-clips/GUIA_IMPLEMENTACION.md)).

## Clips favoritos y la sala de PCW con datos reales: en producción desde el 2026-12-29

Replanteos `200` y `201`, API y web. Falta publicar el changelog ([clips](bitacora/2026-12-29-clips-favoritos/GUIA_IMPLEMENTACION.md), [sala](bitacora/2026-12-29-sala-pcw-datos-reales/GUIA_IMPLEMENTACION.md)).

## Lo de Kyan (`kyan/newcmleague`) junto con PCW y baneos: en producción desde el 2026-12-29

En `feat/marcos-pcw-baneos` están todos los cambios de Kyan hasta `1900ecf4`, menos el rediseño del matchmaking (Daniel: no gustó): `PlayPage`, `PlayBar`, `GroupSlots`, `PlayFeed`, `ChatDock`, `InviteDialog`, `AcceptDialog` y el bloque de `index.css` quedaron como en `main`. La sala y el veto también volvieron al diseño anterior; solo queda el arreglo del modo sin mapas ([bitácora](bitacora/2026-12-28-rediseno-matchmaking/GUIA_IMPLEMENTACION.md)). Falta:

- **Kyan:** seguir desde esta rama y no desde la suya, para no volver a traer el rediseño. La rama `feat/matchmaking-redesign` no se integró.

## Marcos que no cargan, PCW con más de 5 y baneo en el perfil: en producción (2026-12-29); falta que cargue el plugin

En `main` (`4a40e580`). Falta:

1. ~~**Cloudflare:** sacar `/cosmetics/` y `/csgo/` de la regla de rate limiting~~ Hecho por Daniel el 2026-12-29 y comprobado: 194 pedidos de marcos en 9 s, ninguno rechazado (antes, 128).
2. ~~**Base:** replanteo `199`~~ Hecho el 2026-12-29.
3. ~~**API y web**~~ Hecho el 2026-12-29. Falta el `Caddyfile` (solo caché, sin apuro).
4. ~~**Reporter 2.13.5** a #1, #2, #3 y #4~~ Subido el 2026-12-29 (05:25 UTC). Cargada en los cuatro (comprobado el 2026-12-29 en `mm_server_state.plugin_version`). Falta publicar el changelog. **Al CS:GO #1** le falta la `2.14.1-juegos`.
5. **Probar con jugadores** el cambio de un jugador en una PCW de un equipo con más de 5.
6. **Premium:** responder las 5 preguntas del [plan](bitacora/2026-12-28-premium/PLAN.md).

## Agente de rendimiento (2026-12-30): primer reporte listo

[Reporte](qa/reportes/2026-12-30-rendimiento.md) y [guía del agente](bitacora/2026-12-30-agente-rendimiento/GUIA_IMPLEMENTACION.md). Seis propuestas, en orden:

1. **Pool de conexiones de Auth:** en producción desde el 2026-12-31 (18:17 UTC): de 0,142 a 0,006 s por consulta ([guía](bitacora/2026-12-31-pool-de-auth/GUIA_IMPLEMENTACION.md)). Falta medir una hora pico y publicar el changelog.
2. Guardar 30 s en la API el token ya verificado. Con el 1 aplicado gana mucho menos: decidirlo después de medir la hora pico.
3. **`ac_user_matches`:** replanteo `207` en producción desde el 2026-12-31 (22:20 UTC): `mm_my_live` sin sala, de 34 a 14 ms. Falta medir una hora pico ([guía](bitacora/2026-12-31-partidas-de-la-cuenta/GUIA_IMPLEMENTACION.md)).
4. Del 4 al 6 (refrescos de Jugar, `mm_tick` y conteos del menú): probados en local, sin commit. Falta desplegar: replanteo `208`, API y web ([guía](bitacora/2027-01-01-menos-consultas/GUIA_IMPLEMENTACION.md)).
5. **Primera carga y estado de los servidores** (2027-01-01): en producción. Falta publicar el changelog y preguntarle a Garrys por qué el #4 no le responde al VPS ([guía](bitacora/2027-01-01-primera-carga/GUIA_IMPLEMENTACION.md)).

## La web se traba al terminar una partida (2026-12-29): desplegado el 2026-12-30, falta medir

Replanteo `202`, API y web `8df1f3c518e3` en producción ([guía](bitacora/2026-12-29-lentitud-al-terminar/GUIA_IMPLEMENTACION.md)). Falta:

1. Medir en el próximo final de partida y decidir lo que sigue: mandar las estadísticas de la sala una sola vez, y guardar unos segundos en la API lo que es igual para todos.
2. Ramas del matchmaking: `mm_player_card` en `feat/mm-claim-en-sala` es anterior a la separación por juego, así que el `202` no entra tal cual. Decidir si se adapta.
3. Ponerle número al changelog y publicarlo.

## `pcw_post_list` sin `security_invoker` (2026-12-29)

La `185` se lo quitó, igual que a `event_list` (arreglado en el `203`, en producción desde el 2026-12-30: [guía](bitacora/2026-12-29-listado-de-torneos-ocultos/GUIA_IMPLEMENTACION.md)). No muestra nada de más, pero conviene devolvérselo.

## Clips con la cámara en otro jugador (2026-12-26): commiteado, falta el portátil

El ACE de "キラー nachyz" (`a2bec807`) salió con la cámara de `rbkkk`, que se había reconectado al empezar la ronda. Arreglado en `render/leer_demo.py` y probado sin el juego ([guía](bitacora/2026-12-26-render-reconectado-al-empezar/GUIA_IMPLEMENTACION.md)). Falta: `git pull` en el portátil con la tarea "CMLeague clips" sin una corrida a mitad, reprocesar el clip y ver el video nuevo.

## Ofertas en la tienda de CS:GO (2026-12-19): en producción

Replanteos `193` y `194`, API y web ([guía](bitacora/2026-12-19-csgo-ofertas/GUIA_IMPLEMENTACION.md)). Falta ver en producción el primer cambio de tanda (2026-12-21 a las 00:00 de Argentina) y publicar el changelog, que está sin número de versión.

## Matchmaking de CS:GO (2026-12-19): qué falta para abrirlo

- **2 vs 2:** el modo Wingman está en producción, con el modo apagado; falta una partida real con 4 personas ([guía](bitacora/2026-12-19-csgo-wingman/GUIA_IMPLEMENTACION.md)). Va sin ELO ([`195`](bitacora/2026-12-19-modo-sin-elo/GUIA_IMPLEMENTACION.md), en producción); un ELO propio queda para después.
- **5 vs 5:** 9 mapas listos. Falta una partida real con 10 personas.
- **Anticheat:** la versión mínima por juego ya está en producción (sin subir las mínimas). **Falta probar el agente 0.7.3 en el CS:GO #1 y publicarlo: empezar por "Dónde quedamos" de la guía.** Hasta entonces el CS:GO #1 se jugaría sin control real: el agente publicado (0.7.1) no reconoce CS:GO y el Bridge está en `disabled/`. Pasos en la [guía](bitacora/2026-12-19-anticheat-version-por-juego/GUIA_IMPLEMENTACION.md).
- **Skins lentas:** el 2026-12-19, `csstv_loadout` se cortó a los 15 s tres veces seguidas en el CS:GO #1 (13:03 a 13:07, hora del servidor), con la respuesta casi recibida. Revisar si se repite.
- Un solo servidor para los dos modos.

## Cuenta oficial de Steam, cola por juego y guantes de CS:GO: desplegados el 2026-12-19, con CS:GO deshabilitado

Replanteos `190`, `191` y `192`, API y web `30377928`, imágenes en el R2 y plugins en el CS:GO #1 ([guía](bitacora/2026-12-18-csgo-guantes/GUIA_IMPLEMENTACION.md)). Falta:

- **Vincular una cuenta de Steam real en producción** y entrar al CS:GO #1 con ella. Con CS:GO deshabilitado, solo un admin lo puede elegir arriba.
- Con CS:GO deshabilitado la base rechaza comprar y cambiar con `!gloves`, `!knife` y `!ws`: para probar los guantes ahí hay que poner los artículos en la cuenta por la base, o habilitarlo (avisa a todas las cuentas).
- Un grupo de dos, una sala y un reemplazo de CS:GO.
- En el juego: los guantes en otro mapa (Mirage no llegó a cargar en la prueba local) y vistos por otro jugador, y los colores del chat.
- **v34, reporter 2.13.4 (incluido en la 2.13.5 el 2026-12-28; sin desplegar ni probar en el juego):** la respuesta final de `!claim` y `!match` iba a la consola y ahora va al chat. Está en el worktree `v34frag-steamcsgo` (carpeta `server/`); va a #1, #2, #3 y #4 en la misma tanda.
- Publicar los changelogs de Discord (Steam y guantes) cuando se habilite CS:GO.
- En la copia local, volver a deshabilitar CS:GO; borrar `E:\csgo_ds\respaldo-2026-12-19-guantes\cml_prueba_guantes.smx`.
- ~~El detalle de una partida del matchmaking se rompe si su modo no tiene mapas (`veto.pool` nulo).~~ **Corregido en `kyan/newcmleague`**: la vista, el tablero de veto, el resumen de sala y los datos de sala toleran un pool nulo o vacío. Falta integrar/desplegar la rama y comprobarlo en producción.

`STEAM_WEB_API_KEY` ya no hace falta: se puede revocar y sacar del `.env`.

## Servidor de CS:GO #1 en MVZG (2026-12-18): en línea, oculto y sin matchmaking

"CM League CS:GO #1" (`38935e89`, `190.104.34.3:27050`, GOTV `27068`), fila `0576110e-…` con `game = 'csgo'` ([bitácora](bitacora/2026-12-18-servidor-csgo-1/GUIA_IMPLEMENTACION.md)). Entra a Steam con el GSLT (App ID `4465480`) y se reporta en la base. Falta:

- Probarlo con un cliente (el CS:GO independiente): entrar, `!knife`, `!ws`, stickers, una partida corta que llegue como de CS:GO, el HUD y "Ver en TV".
- Después, mostrarlo (`listed`), activar los modos de CS:GO, `mm_enabled` y `csstv_mm "1"`.
- `PTERO_KEY_38935e89` en el Worker de demos.
- **Preguntarle a MVZG por qué perdió la configuración** entre el 18 (23:18 UTC) y el 19: volvió a los archivos de antes de la instalación. Se rearmó el 2026-12-19 con los plugins nuevos y NoLobbyReservation. Si vuelve a pasar, está en "Rearmado" de su guía.

## CS:GO en producción, CMLeague 3.0.0 (2026-12-14): desplegado con CS:GO deshabilitado

Replanteos 178 a 189 en la base (respaldo `20261214T171523Z`), API y web `0c7610b0` desde `main`. CS:GO quedó deshabilitado y sin aviso ([bitácora](bitacora/2026-12-14-csgo-en-produccion/GUIA_IMPLEMENTACION.md)). Falta:

- ~~Subir las imágenes de la tienda de CS:GO al R2~~ **Hecho el 2026-12-15:** las 8640 en `cmleague-descargas/csgo/`, verificadas en `descargas.cmleague.lat/csgo/`. Ojo: el bucket está en la cuenta de Cloudflare de Agus (`fedc1b83…`, la de `cloudflare/demo-worker/wrangler.toml`), no en la de `CF_ACCOUNT_ID_CLIPS`: con esa cuenta R2 responde `AccessDenied` aunque la llave `*_R2_APP_DOWNLOAD` esté bien.
- Desplegar el relay del HUD (`desplegar.sh hud`, nombres de las armas de CS:GO), sin mixes en curso.
- Para jugar: ~~un servidor de CS:GO con sus plugins~~ (hecho el 2026-12-18, ver abajo), sus modos en Administración › Matchmaking, el agente del anticheat 0.7.3 y el launcher (ver "Falta" en `csgo_port/README.md`).
- CS:GO estuvo habilitado del 2026-12-16 al 2026-12-19 (lo hizo un admin). Daniel pidió dejarlo **deshabilitado**: se apagó el 2026-12-19, sin aviso. Los modos `csgo_5v5` y `csgo_2v2` siguen inactivos.
- Habilitar CS:GO en Administración › Servidores y ELO › Juegos y publicar el changelog 3.0.0.
- Las ramas del matchmaking no tienen el port (decisión de Daniel).

## El recálculo del ELO en segundo plano (2026-12-13): desplegado el 2026-12-13

Replanteo `187`, rol `elo_worker`, API y web `aa0a9f73` y `cmleague-elo.timer` en producción ([bitácora](bitacora/2026-12-13-recalculo-elo-en-segundo-plano/GUIA_IMPLEMENTACION.md)). Falta:

- Ver un pedido real terminar solo (el primer "Fijar en" deshecho o un `!claim` con ELO), con `journalctl -u cmleague-elo`.
- Publicar el changelog 2.9.97 en Discord.
- ~~**Port de CS:GO** sobre una copia con el 187~~ Hecho el 2026-12-14: el ensayo en producción con `rollback` pasó y se aplicó (ver arriba).

## Reportes con aviso (2026-12-05): replanteo 176 aplicado el 2026-12-09

La API y la web salieron el 2026-12-07 con el despliegue del 177, sin el `176` en la base: con sesión, el detalle de las partidas daba 500. Aplicado el 2026-12-09 ([bitácora](bitacora/2026-12-05-reportes-con-aviso/GUIA_IMPLEMENTACION.md)). Falta verlo en el navegador: el detalle con sesión y reportar a un jugador desde una partida.

## La dirección de los servidores solo para la sala y el staff (2026-12-06): desplegado el 2026-12-07

Replanteo 177, API y web en producción (`4a57c1e2`), con los commits en las tres ramas ([bitácora](bitacora/2026-12-06-ip-solo-sala/GUIA_IMPLEMENTACION.md)). Comprobado sin sesión: no sale ninguna IP. Falta verlo con sesión: un jugador en su sala (Conectar) y un streamer (Ver en TV). Aparte, sin decidir: `setmaster disable` para sacar los servidores de "Buscar servidores".

## Servidor #4 en Garrys Host (2026-12-06): en línea

- **Qué es:** MVZG (#1, #2 y #3) llevaba más de 24 horas caído y Daniel compró un servidor en Garrys Host: "CM League #4", `45.235.98.247:27090`, fila `094f1dce-…`, tag `srv4`, matchmaking prendido. Bitácora [`2026-12-06-servidor-4-garrys`](bitacora/2026-12-06-servidor-4-garrys/GUIA_IMPLEMENTACION.md).
- **Hecho:** fila en producción con token y HUD (`27503`, en el `.env`), `45.235.98.247` en el firewall del VPS, y por SFTP los plugins de `main` (reporter 2.13.3), las cfg, Stripper, System2, Socket, lo de ClientMod y KACR de `flow/cstrike/`, y 16 mapas.
- **Falta:**
  1. ~~Reiniciarlo y revisar~~ Hecho el 2026-12-06 (18:34 UTC): licencia válida, 2.13.3, poll del matchmaking, tickrate 100 y SourceTV en el `27091`. Sale por la IP `45.235.98.246`, que se sumó al firewall del VPS. Falta ver el HUD en el primer mix y confirmar Stripper.
  2. ~~SourceTV~~ Responde.
  3. Un mix o una sala de prueba.
  4. Demos: la tarea de SFTP del VPS ya acepta una carpeta por servidor (`dir`), instalada en caliente el 2026-12-06 junto con las credenciales del #4 (`garrys-4127`). Commiteado (`f167e550`) y desplegado con la API el 2026-12-07 (`4a57c1e2`), que reemplazó lo instalado en caliente. Ver que la primera demo del #4 llegue a R2.
  5. `clientmod.smx` es una versión vieja: no conoce `se_falldamage_punch`. Subir la del #1 o la última de la ClientMod API. (No hace falta un servidor de ClientMod: los cvars los da ese plugin.)
  6. Admins: se sumaron KilluaZ y Cypee-THOR (2026-12-06). Falta decidir Juanma (soporte en la web, `@Moderador` en el juego) y `STEAM_0:0:797529184` (`99:z`, sin ficha), y comparar con el #1 cuando MVZG vuelva.
  7. **ProtectCMDS** (extensión del host) cambiaba el SteamID de cada jugador: movida a `extensions/disabled/` el 2026-12-06. Comprobado tras el reinicio del 2026-12-06 (18:55 UTC): SteamID correcto, admin funcionando, HUD llegando al relay y humo de ClientMod en el juego. Decidir si se borran las 2 filas con el ID falso `76561199739954869` (`player_connections` y `player_ips`).
  7b. ProtectCMDS volvió el 2026-12-06 con `steamidhashing_enable=0`, porque el soporte del host dice que los cuelgues son un exploit de paquetes y no un DDoS. Comprobado tras el reinicio: SteamID correcto y ProtectCMDS cargado. Falta un mix con 10 jugadores para ver si ya no se cuelga.
  8. ~~Commit en `main`~~ Hecho el 2026-12-06: bitácora, `CLAUDE.md`, scripts del VPS y la carpeta por servidor de la tarea de demos.

## Baneo automático por un cheat conocido (2026-12-04): desplegado el 2026-12-05

- **Qué es:** una firma de trampa con `auto_ban` (por hash o por la clase de la ventana, nunca por nombre) banea para siempre la ficha, la máquina y la IP exacta del agente, por "Cheats confirmados: Proceso malicioso detectado por CMLeague Anticheat: <archivo>". La primera es L Project (Dr. Lemon). Bitácora [`2026-12-04-baneo-automatico-anticheat`](bitacora/2026-12-04-baneo-automatico-anticheat/).
- **Hecho:** replanteo `174` e inversa, API, web (origen **Anticheat** en Baneos), manual del admin, términos, privacidad y changelog 2.9.92.
- **Falta:**
  1. ~~Aplicar la `174`~~ Hecho el 2026-12-05 (01:38 UTC), como `supabase_admin`.
  2. ~~Dr. Lemon~~ Hecho: ya tenía baneo y máquina a mano; se le sumó la IP.
  3. ~~Desplegar API y web~~ Hecho (`831b372b6fdc-local12050142` y `…44`, desde un worktree limpio). Falta verlo en el navegador.
  4. Commit en `main`. No va a las ramas del matchmaking, que no tienen el anticheat.
  5. Publicar el changelog 2.9.92.

## Torneo con draft de capitanes y arreglos de QA (2026-12-03 y 2026-12-05): desplegado el 2026-12-06

- **Qué es:** el draft de capitanes (replanteo `173`, [`2026-12-03-torneo-con-draft`](bitacora/2026-12-03-torneo-con-draft/)) y los arreglos de la primera tanda de QA por rol (replanteo `175`, [`2026-12-05-arreglos-qa`](bitacora/2026-12-05-arreglos-qa/)), que van sobre el draft.
- **Hecho en local:** `173` y `175` con sus inversas y pruebas (69 de 69 y 72 de 72), API (10 de 10 en `test/integration/draft.test.ts`), web, timer (`cmleague-draft.timer`, cada minuto), `DOCUMENTACION.md` y `GUIA_IMPLEMENTACION.md` de las dos, manual (las páginas del draft para jugador, capitán, moderador y admin), términos, privacidad y changelog 2.9.93. La `175` incluye lo alto y lo medio de la segunda tanda de QA, solo del draft ([resumen](qa/reportes/2026-12-05-draft-resumen.md)).
- **Falta:**
  1. ~~Timer, pruebas de la API y documentación del draft~~ Hecho el 2026-12-05.
  2. ~~Probar en producción y aplicar `173` y `175`~~ Hecho el 2026-12-06 (respaldo `20261206T224615Z`).
  3. ~~Desplegar API, web y timer~~ Hecho el 2026-12-06: `417cb0cfb5b3`, commits `e50017df` y `417cb0cf` en `main` (sin push). No va a `feat/frontend-fase-1` (le faltan del `117` al `174`; 58 conflictos). Detalle en la [guía](bitacora/2026-12-03-torneo-con-draft/GUIA_IMPLEMENTACION.md#despliegue-hecho-el-2026-12-06).
  4. Publicar el changelog 2.9.93 (lo hace Daniel) y probar el draft en el navegador en producción.
  5. ~~Otra tanda de QA para confirmar~~ Hecha el 2026-12-06 ([resumen](qa/reportes/2026-12-06-draft-confirmacion-resumen.md)); lo medio se arregló (ver la `DOCUMENTACION.md` de `2026-12-05-arreglos-qa`). Lo bajo queda en la deuda de abajo.
  6. ~~`/myteam` y la marca de baneado en el tablero~~ Hechos el 2026-12-06 (`GET /me/draft-teams`, y `banned` en el pool de `draft_state` y en `draft_add_sub`).
  7. **Copia local:** 214 usuarios `@test.local` y 78 equipos "T xxxxxx" que dejaron las pruebas de integración corridas por error el 2026-12-05, más los restos de las pruebas del draft sin `begin`: borrar solo si Daniel lo aprueba.
- **Deuda que dejó:**
  - Lo bajo de la tanda de confirmación del draft (2026-12-06, decisión de Daniel: solo lo medio antes de producción), del 11 al 19 del [resumen](qa/reportes/2026-12-06-draft-confirmacion-resumen.md): el plantel del equipo de draft ("Roster 6/10", `members: 0`, "Líder", miga "Ranking"), "A mano" en el tablero público, textos de Administración durante el draft, 404 con un id que no existe, `PATCH` con `team_source` sin aviso, la marca de baneado en la tarjeta del equipo, "Tu/Tus equipo(s) de draft", `place`/`pot` públicos y lo visto una sola vez.
  - Paginar en el servidor `/admin/mm/penalties` y `/admin/mm/bans` (matchmaking: va en las tres ramas).
  - La tienda pide el catálogo entero (lo usan las vistas previas): paginarlo en el servidor.
  - Unas 90 funciones de la base con mensajes en voseo, muchas del matchmaking.
  - Idea para Daniel: los motivos de los ajustes de ELO son públicos a propósito; ver si alguno no debería.
  - El límite de baneos del soporte: en la copia local es 2 en 7 días y los términos dicen 3. Revisar el de producción.

## Deuda: la "i" que explica cada campo en los formularios existentes (2026-12-04): parcial en `kyan/newcmleague`

- **Qué es:** desde el 2026-12-04 (Daniel), todo formulario nuevo lleva al lado de cada etiqueta la "i" en un círculo (`InfoTip`, `web/frontend/src/components/brand/InfoTip.tsx`) que explica para qué sirve el campo. El primero es Crear y editar torneo (`EventForm`, con el draft de capitanes).
- **Implementado en `kyan/newcmleague` (sin desplegar):** publicación de PCW, creación de equipos, invitación y edición básica de equipos (logo, nombre y sigla), configuración administrativa del plantel, alias y duración VIP de cuenta, cambio de contraseña, preferencias de notificaciones, contacto/perfil (Discord, Steam y FACEIT), medallas, temporadas (incluido reinicio de ELO), alta de mapas, inicio de serie/servidor, tierlists, configuración general de matchmaking (modos, límites, tiempos, ventana de ELO, balance por rating, reemplazos y sanciones), configuración de servidores, ajustes manuales de ELO, reglas de exigencia de anticheat, tope de SteamID por ficha y campo de canje de códigos y personalización de skins/StatTrak/stickers de CS:GO; además de los formularios que ya tenían ayudas.
- **Sigue pendiente:** otros controles de perfil, el resto de opciones de personalización y tienda/códigos y una pasada completa por el resto de formularios y controles de moderación. La privacidad del perfil que existe hoy es de solo lectura para el usuario (el cambio lo realiza un admin), así que no hay un campo editable al que agregar `InfoTip`. No se marca como terminada hasta que cada campo editable tenga una explicación específica y se haya verificado visualmente.
- **Referencia:** [auditoría integral de frontend](bitacora/2026-12-28-auditoria-integral-frontend/DOCUMENTACION.md).

## El capitán del veto elige el lado tras el cuchillo (2026-12-03): desplegado el 2026-12-04

- **Qué es:** en el matchmaking, el capitán del servidor (elige el lado tras el cuchillo y pide `!rr`) era uno al azar, no el que vetó en la web. `csstv_mm_poll` manda `cap1`/`cap2` (replanteo `172`) y el reporter **2.13.3** los usa, también si el capitán se reconecta. Reportado por Daniel. Detalle: [`2026-12-03-capitan-del-veto-elige-lado`](bitacora/2026-12-03-capitan-del-veto-elige-lado/GUIA_IMPLEMENTACION.md).
- **Hecho:** replanteo `172` y su inversa (probados con `rollback` sobre la copia local), reporter 2.13.3 compilado (`55a8b20d…`, sin avisos, sobre la 2.13.2 sin commit), manual y changelog 2.9.91.
- **Falta:**
  1. ~~Probar el `172` y aplicarlo~~ Hecho: copia local y producción con `rollback` (5 de 5), respaldo `20261204T012738Z` y `172` en producción el 2026-12-04 (01:34 UTC).
  2. ~~Subir la 2.13.3~~ Hecho el 2026-12-04: #1 y #2 a las 01:36 UTC; #3 a las 02:04 UTC, por el vigía, al terminar su mix. Falta confirmar la 2.13.3 en el log de cada uno después de su cambio de mapa (o en `mm_server_state.plugin_version`).
  3. Probarlo en una sala real: elige el lado el capitán del veto.
  4. ~~Commits~~ Hechos el 2026-12-04: `main` `597625c5` (la 2.13.2, que faltaba) y `7a716cc9`; `feat/frontend-fase-1` `86d586d1` y `feat/mm-claim-en-sala` `48a10641` (base, inversa y bitácora; el reporter de esas ramas sigue en 2.10.0 y 2.9.1). Con push el 2026-12-04 (las dos ramas del matchmaking subieron también el `169`).
  5. Publicar el changelog 2.9.91.

## Agente 0.7.2: sin marcas de csrss ni lsass (2026-12-03): sin desplegar

> Desde el 2026-12-19 esto sale dentro de la 0.7.3: ver la [versión mínima por juego](bitacora/2026-12-19-anticheat-version-por-juego/GUIA_IMPLEMENTACION.md).

- **Qué es:** en **Acceso a la memoria del juego**, el `?` con `0x001fffff` era `csrss.exe` (Windows no deja leer su ruta) y salía como marca grave a 39 jugadores (600 marcas). Desde la 0.7.2, sin ruta, se descartan el `csrss.exe` de la sesión y `lsass.exe` por el PID que da Windows. Detalle: [`2026-12-03-handles-csrss-lsass`](bitacora/2026-12-03-handles-csrss-lsass/).
- **Hecho:** código, build (64 y 32) y prueba de los PID en la PC de Daniel.
- **Falta:**
  1. ~~Commit en `main`~~ Hecho el 2026-12-03. No va a las ramas del matchmaking, que no tienen el anticheat.
  2. Subir los `.exe` al R2 (`anticheat/` y `anticheat/0.7.2/`), purgar la caché y cargar hashes y `agent_latest` en el panel.
  3. Comprobar en una sesión real con la 0.7.2 que no sale el `?`.
  4. Revisar (o marcar como revisadas) las marcas `handle_to_game` con `?:0x001fffff` que ya existen.
  5. Publicar el changelog 2.9.90.

## Buscar y paginar las sesiones del anticheat (2026-12-02): desplegado el 2026-12-02

- **Qué es:** buscador por nick o SteamID y páginas de 50 en Administración › Anticheat › **Sesiones** (antes solo se veían las 50 más recientes). Pedido por Daniel. Detalle: [`2026-12-02-buscar-sesiones-anticheat`](bitacora/2026-12-02-buscar-sesiones-anticheat/GUIA_IMPLEMENTACION.md).
- **Desplegado** el 2026-12-02 a las 13:20 UTC: base `171`, API y web `00de126748da-local12021320`.
- **Falta:** probarlo en el navegador y correr la prueba de integración. Se desplegó sin commit y después se commiteó en `main` (`66093639`); no va en `feat/frontend-fase-1` ni en `feat/mm-claim-en-sala`, que no tienen el anticheat (ni el `157`, que define la función que cambia la `171`).

## Reglas de moderación y motivos en el baneo (2026-12-01): desplegado el 2026-12-01

- **Qué es:** las reglas de moderación en Ayuda (`jugador/reglas-de-convivencia`, `soporte/reglas-de-moderacion` y `moderador/reglas-de-moderacion`) y el baneo con un motivo de una lista de 11 más una descripción opcional, con el recomendado de cada motivo (al soporte, "Pásale el caso a un moderador" en los graves). Los baneos viejos y los del `!ban` del juego quedan sin código. Pedido por Daniel. Detalle: [`2026-12-01-reglas-de-moderacion`](bitacora/2026-12-01-reglas-de-moderacion/GUIA_IMPLEMENTACION.md).
- **Hecho:** replanteo `170` con su prueba (11 de 11) y su inversa, probados con `rollback` sobre la copia local y **contra producción** (2026-12-01, con 2 mixes en vivo: sin efectos); API (762 pruebas), web (`BanDialog` y la columna Motivo; 931 pruebas más 2 nuevas), manual (compila), changelog 2.9.89.
- **Falta:**
  1. ~~Probar el `170` contra producción con `rollback`~~ Hecho.
  2. Regenerar `web/backend/src/db/types.ts` y `web/frontend/src/api/schema.d.ts`, que se escribieron a mano. Necesita una base local con todos los replanteos.
  3. ~~Commit en `main`~~ Hecho el 2026-12-01 (`00de1267`). **No va a `feat/frontend-fase-1`:** esa rama no tiene el rol soporte (`117`), sus límites (`121`) ni el `147`, del que depende el `170`; sus baneos son los del `31`. Portarlo arrastraría todo eso, que no es matchmaking. Tampoco va a `feat/mm-claim-en-sala`.
  4. ~~Desplegar base, API y web juntas~~ **Hecho el 2026-12-01 (20:02-20:08 UTC):** respaldo `20261201T200208Z`, base `170`, API y web `00de126748da`.
  5. Probarlo en el navegador: banear con una cuenta de soporte (el recomendado, y "Pásale el caso a un moderador" con cheats) y con una de moderador, cambiar un baneo viejo, y ver las tres páginas en Ayuda con cada rol.
  6. Publicar el changelog 2.9.89.

## Recuperar la contraseña en el VPS de São Paulo (2026-12-01): arreglado

- Desde la migración del 2026-11-26, Auth no podía bajar la plantilla del correo de recuperación (el `/etc/hosts` del VPS le llegaba a los contenedores por `systemd-resolved`) y el enlace del correo no funcionaba. Arreglado con `ReadEtcHosts=no` en `/etc/systemd/resolved.conf.d/cmleague-sin-etc-hosts.conf`. Detalle en la guía de [`2026-11-26-migracion-vps-brasil`](bitacora/2026-11-26-migracion-vps-brasil/GUIA_IMPLEMENTACION.md).
- **Falta:** avisar a los jugadores que lo intentaron que pidan otro correo, y que alguien lo pruebe de punta a punta con una cuenta real.

## Aceptar la partida a mano (2026-11-29): desplegado el 2026-11-30

- **Qué es:** frena las extensiones que aceptan solas la partida. El botón **Aceptar** ignora los clics hechos por código (`isTrusted`), `mm_accept()` no cuenta lo que llega antes de 800 ms desde que se armó la sala (lo anota en `accept_too_fast`) y Administración › Matchmaking › **Aceptaciones** muestra cuánto tarda cada jugador, con señales que no sancionan. Planteado por Kyan. Detalle: [`2026-11-29-aceptar-a-mano`](bitacora/2026-11-29-aceptar-a-mano/GUIA_IMPLEMENTACION.md).
- **Dónde:** `main` `a6b48b44` (con push el 2026-12-03), `feat/frontend-fase-1` `1228ad8f` (portado a mano) y `feat/mm-claim-en-sala` `bb08286f` (solo el `169`, su inversa y la bitácora). Lo que `v34frag-frontend` tenía sin commit (del 2026-11-13) quedó en la rama `archivo/frontend-fase-1-sin-commit` (`f2f1fc9b`), y el worktree, limpio.
- **Hecho:** replanteo `169` probado sobre la copia local con `rollback` (también la inversa), API con pruebas (759), web con pruebas (930), manual, legales y changelog 2.9.88.
- **Falta:**
  1. ~~Base, API y web~~ **Hecho el 2026-11-30 (03:55-04:00 UTC):** respaldo `20261130T035503Z`, base `169` (probada antes contra producción con `rollback`), API y web `a6b48b442315`. La primera sala con el código nuevo guardó los tiempos bien (7 a mano entre 2,5 y 5,4 s, 3 VIP automáticos).
  2. Probar en el navegador que aceptar con el mouse, Enter y desde el inicio sigue andando, y que un `click()` desde la consola no acepta. Mirar la pestaña con una cuenta admin.
  3. Publicar el changelog 2.9.88.

## ffmpeg en el VPS de São Paulo (2026-11-29): hecho

- Faltaba desde la migración del 2026-11-26, y por eso no se podían subir avatares ni fondos animados. Se instaló (6.1.1) y se reinició `cmleague-api`. Detalle en la [guía de la migración](bitacora/2026-11-26-migracion-vps-brasil/GUIA_IMPLEMENTACION.md) ("Después del corte", paso 5).

## Agente 0.7.1: CMLeague Anticheat para Windows de 32 bits (2026-11-29): desplegado

- **Qué es:** `CMLeagueAC32.exe`, el agente compilado para x86, para los que tienen Windows de 32 bits (antes no abría y no podían jugar con el anticheat obligatorio). No abre en un Windows de 64. Se actualiza solo con su propio `.exe` (`agent_latest.url_x86` y `sha256_x86`, replanteo `168`). `/anticheat` da dos botones, 64 y 32 bits, y los links de Jugar llevan ahí. Pedido por Kyan (rama `kyan/32bits`), rebasado por Daniel sobre la 0.7.0. Detalle: [`2026-11-29-anticheat-32-bits`](bitacora/2026-11-29-anticheat-32-bits/GUIA_IMPLEMENTACION.md).
- **Desplegado el 2026-11-29:** merge a `main` (`8ba23f46`, con push el 2026-12-03; no va a `feat/frontend-fase-1`, que no tiene el anticheat); respaldo `20261129T213514Z`; base `168`; API y web `8ba23f46fcb6` (con una sala en curso, que siguió bien); `.exe` en `anticheat/0.7.1/` y `anticheat/` del R2 (64 `81c0444d…6e3538d`, 32 `a60fa015…3e272062d`, los subió Daniel, y se purgó la caché de `anticheat/CMLeagueAC.exe`); `ac_config` con los dos hashes y `agent_latest` en 0.7.1.
- **Falta:**
  1. **Nadie lo probó en un Windows de 32 bits** (Daniel: "lo subiremos así y que prueben los usuarios"). Ver con el primero que lo use que se vincule, abra sesión, capture y se actualice.
  2. ~~Push de `main`~~ Hecho el 2026-12-03. Falta decidir qué pasa con `origin/kyan/32bits` (la local está rebasada: subirla pisa la de Kyan).
  3. Publicar el changelog (`CHANGELOG_DISCORD.txt` de la carpeta).

## Agente 0.7.0: administrador y capturas con Alt+Tab (2026-11-28): desplegado; reemplazado por la 0.7.1

- **Qué es:** el agente pide administrador al abrirse (UAC), mira por proceso si el juego está al frente y elige el `CMLauncher.exe` del juego, captura solo la ventana del juego si está detrás de otra (`window_capture`), reintenta cada 5 s si está minimizado y espera hasta 4 minutos las capturas del staff. Detalle: [`2026-11-28-anticheat-administrador-y-capturas`](bitacora/2026-11-28-anticheat-administrador-y-capturas/GUIA_IMPLEMENTACION.md).
- **Dónde:** rama `feat/anticheat-admin-captura`, worktree `E:\Css V34 Web34frag-acadmin`, sin commit.
- **Hecho:** compila sin advertencias; la captura de una ventana tapada y la minimizada probadas con ventanas de prueba; replanteo `167` probado con `rollback`; API (755) y web (13) con pruebas; manual y privacidad ("En preparación").
- **Falta:**
  1. ~~Probarlo con ClientMod~~ **Hecho el 2026-11-29** (Daniel, `--grab -` elevado): al frente, detrás de otra ventana y minimizado dan lo esperado. Falta ver en una sesión real que los módulos ya no den "acceso denegado".
  2. ~~Commit y merge a `main`~~ **Hecho el 2026-11-29** (`b36e1d5d`). No va a `feat/frontend-fase-1` ni a `feat/mm-claim-en-sala`: no tienen el anticheat.
  3. ~~Base `167`, API y web~~ **Hecho el 2026-11-29** (respaldo `20261129T172450Z`, API y web `b36e1d5d9ec0`). El `.exe` (SHA-256 `0b5dfb2c…07bb4e`) quedó en el R2 y en `ac_config`; desde el 2026-11-29 `agent_latest` es la 0.7.1.
  4. **Decidido (Daniel, 2026-11-29):** se actualiza sola, y a los 30 minutos `agent_min_version` en `0.7.0` (`AC-4` para las anteriores). **Hecho el 2026-11-29** (después de publicar la 0.7.1): `agent_min_version` en `0.7.0`. En las 24 horas anteriores se habían visto 30 equipos con la 0.7.1, 5 con la 0.7.0, 9 con la 0.6.1 y 2 con la 0.6.0. Falta sacar de `agent_hashes` los de la 0.6.0 y la 0.6.1.
  5. Sacar "En preparación" de `/privacidad` y publicar el changelog 2.9.86.

## Clips en el launcher y el error al encontrar partida (2026-11-28): en `main`, sin publicar

- **Qué es:** el launcher graba clips como Medal (F8 o la tecla que se elija, hasta 5 min y 120 fps, 3K/4K/ACE y clutch opcionales, micrófono con supresión de ruido, otras apps, cámara, galería, solo en la PC), y se arregló el "Algo salió mal" de la web al aceptar una partida en el launcher con la ventana sin foco. Detalle: [`2026-11-28-launcher-clips`](bitacora/2026-11-28-launcher-clips/GUIA_IMPLEMENTACION.md) y [`2026-11-28-launcher-error-partida-encontrada`](bitacora/2026-11-28-launcher-error-partida-encontrada/GUIA_IMPLEMENTACION.md).
- **Dónde:** rama `feat/launcher-clips` (desde `origin/main` `8f220040`, en GitHub), worktree `C:\Users\Agus\Documents\v34frag-clips` en la PC de Agus. El arreglo de la web es el commit `f2d10c06`.
- **Hecho:** GitHub Actions compiló el launcher con los clips: pruebas de Rust, instalador (3,64 MB, antes 3,35 MB), "Abre y no se cierra" y "Configuración se guarda" en verde (corrida `46209934104`), sin publicar en R2.
- **Falta (Daniel):**
  1. ~~Subir ffmpeg a R2~~ **Hecho el 2026-11-28:** `bin/ffmpeg.exe` del autobuild `2026-11-28-13-45` de BtbN (SHA-256 `855ed7eae0091b62bba0ac44fbc849c6483babb55c40ec32221e83260eed68f0`, verificado) en el bucket `cmleague-descargas` como `launcher/ffmpeg/ffmpeg-N-129349-lgpl.exe`. `https://descargas.cmleague.lat/launcher/ffmpeg/ffmpeg-N-129349-lgpl.exe` responde 200 y lo bajado tiene el mismo hash.
  2. ~~Revisar la rama y llevarla a `main`~~ **Hecho el 2026-11-28** (merge de `feat/launcher-clips` hasta `df36d503`).
  3. ~~El arreglo de la web (`f2d10c06`) en `main` y `feat/frontend-fase-1`, y `desplegar.sh web`~~ **Hecho el 2026-11-29:** web `5749261cad57` desplegada, con los legales de los clips en "En preparación". No va a `feat/frontend-fase-1`: no tiene el launcher en la web ni el `close()` que fallaba.
  4. Probar con ClientMod: F8, el audio del juego y de una app, el micrófono con **Probar micrófono**, una cámara o DroidCam, `-condebug` y los automáticos, pantalla completa.
  5. Publicar el launcher 0.2.0: la versión en `launcher/src-tauri/tauri.conf.json` y `Cargo.toml`, y **Launcher › Run workflow** con **Publicar en R2**.
  6. Al publicarlo: sacar `oculta` de `jugador/grabar-clips.md`, sumar **Clips** a `jugador/launcher.md`, sacar "En preparación" de **Clips del launcher** en `/privacidad` y `/terminos` (web y `.html`), decir en `/launcher` que usa ffmpeg (LGPL) con un link a ffmpeg.org, desplegar web y API, y publicar los changelogs 2.9.84 (el arreglo) y 2.9.85 (los clips; eran 2.9.82 y 2.9.83, que ya usan el freno de VPN y el agente 0.6.1).


## Agente 0.6.1: "Abrir la web otra vez" (2026-11-28): desplegado

- **Qué es:** un jugador tocaba **Abrir la web otra vez** y no se abría nada. La 0.6.1 pone el navegador al frente, prueba por el Explorador y, si igual falla, le copia el link. Detalle: [`2026-11-28-anticheat-abrir-la-web`](bitacora/2026-11-28-anticheat-abrir-la-web/GUIA_IMPLEMENTACION.md).
- **Desplegado:** `.exe` en `anticheat/0.6.1/` y `anticheat/` del R2 (hash `d6739780…544205`, lo subió Daniel) y `ac_config` con el hash y `agent_latest` en 0.6.1. El manual ya estaba en `/help` (API `f4ca86fa9b57`). Los vinculados se actualizan solos; el del reporte lo baja de nuevo.
- **Falta:**
  1. Publicar el changelog 2.9.83.
  2. Sacar el hash de la 0.6.0 de `agent_hashes` cuando nadie la use.
  3. Que el jugador del reporte confirme que ahora se le abre la web.

## Frenar las VPN y los proxies (2026-11-28): desplegado el 2026-11-29, en "marcar"

- **Qué es:** la web compara la IP con listas públicas de VPN, datacenters y relevos (un timer del VPS las baja una vez por día). Primero **marca** las cuentas; después, cuando Daniel lo active en Administración › Usuarios › **VPN**, **frena** crear cuenta, cola, grupo y aceptar. Los relevos (WARP, iCloud) no se frenan salvo que se active. Detalle: [`2026-11-28-bloqueo-vpn`](bitacora/2026-11-28-bloqueo-vpn/DOCUMENTACION.md).
- **Desplegado el 2026-11-29 (00:36-00:46 UTC)**, con una sala en vivo que no se tocó: respaldo `20261129T003604Z`, base `165` (probada antes contra producción con `rollback`), API y web `f4ca86fa9b57`, timer `cmleague-vpn` (primera carga: 80.563 rangos de las cuatro listas) y Caddy (registro directo a Supabase Auth cerrado: 403 desde afuera). Detalle en la [guía](bitacora/2026-11-28-bloqueo-vpn/GUIA_IMPLEMENTACION.md).
- **Falta:**
  1. Probar en marcar (iniciar sesión desde una VPN y ver la marca) y en frenar con una cuenta de prueba, y volver a marcar. Mirar la pestaña **VPN** con una cuenta admin real: no se probó en el navegador.
  2. Dos semanas en marcar; Daniel decide si pasa a frenar y ese día se le quita "En preparación" a `/terminos`. Publicar el changelog 2.9.82.
  3. No va a `feat/frontend-fase-1` ni a `feat/mm-claim-en-sala`: no tienen el baneo por IP (`149` y `150`).
- **Decidido (Daniel, 2026-11-28):** **tomar un reemplazo** (`mm_replace_take`) no pasa por el freno de VPN ni por el de la IP baneada, y se deja así.

## Levantar los bloqueos de KACR por reconexión (2026-11-28): 2.13.2 subida a los tres; falta probar el levantado

- **Qué es:** KACR (`kacr_client_antispamconnect "15"`) le bloquea la IP 1 minuto a quien vuelve a conectar antes de 15 s (muchos `retry`). El 2026-11-28 había 48 casos en el `KACR.log` del #1, 13 en el del #2 y 8 en el del #3. Ahora soporte, moderadores y admins lo levantan desde Administración › Baneos › **Bloqueos por reconexión** o con `!desbloquear`. Detalle: [`2026-11-28-desbloqueo-kacr`](bitacora/2026-11-28-desbloqueo-kacr/GUIA_IMPLEMENTACION.md).
- **Hecho:** replanteo `162` probado sobre la copia local con `rollback`, reporter 2.13.0 compilado, API y web con pruebas, manual y privacidad.
- **Falta:**
  1. Commit en `feat/frontend-fase-1` (en `main` desde el 2026-11-28).
  2. ~~Base, API y web~~: hechas el 2026-11-29 (`162` probada contra producción con `rollback` junto con la `165`; API y web `f4ca86fa9b57`). Hasta que los servidores tengan la 2.13.0, la sección **Bloqueos por reconexión** queda vacía.
  3. Probar el reporter en el servidor local (que KACR dispare el anotado y que `removeip` deje entrar).
  4. **#2 y #3 tienen la 2.13.0 desde el 2026-11-29 (02:20 UTC)**, decidido por Daniel porque #1 tenía un mix en vivo; entra en el próximo cambio de mapa de cada uno. **#1 la tiene desde el 2026-11-29 (07:10 UTC)**, subida sin mix en curso. Después del cambio de mapa de cada uno, confirmar la 2.13.0 en el log y probar con una persona. No se probó antes en el servidor local.
  5. Publicar el changelog 2.9.80.
  6. **La 2.13.0 no anota ningún bloqueo** (probado por Daniel en el #1 el 2026-11-29): KACR llama a `BanIdentity` sin `command` y SourceMod no dispara `OnBanIdentity`. La **2.13.1** toma el `addip` del motor: **subida a #1, #2 y #3 el 2026-11-29 (07:21 UTC)**, entra en el próximo cambio de mapa de cada uno. Probada por Daniel en el #1: el bloqueo aparece en la web y **Levantar** hace `removeip`, pero KACR vuelve a bloquear al reconectar enseguida. La **2.13.2** frena 60 s el `addip` de KACR para la IP recién levantada: **subida a #1, #2 y #3 el 2026-11-29 (07:30 UTC)**. Falta probar que al levantar se pueda entrar (en el log, `Bloqueo de KACR frenado…`).

## A quién se le exige el anticheat (2026-11-28): desplegado

- **Qué es:** en Administración › Anticheat › **Quién lo necesita** el staff elige **Nadie**, **Todos** o **Solo las cuentas en riesgo**. En riesgo están las cuentas con menos de N partidas, las que comparten IP con un baneado y las de "Siempre se le pide". La lista "Nunca se le pide" saca a una cuenta. Detalle: [`2026-11-28-anticheat-por-riesgo`](bitacora/2026-11-28-anticheat-por-riesgo/GUIA_IMPLEMENTACION.md).
- **Desplegado el 2026-11-28:** respaldo `20261128T223758Z`, base `163` (probada antes contra producción con `rollback`, 32 de 32), y API y web `d6d301f5699e`. Quedó en **Todos**, como estaba (Daniel). Los servidores no cambian (el Bridge 1.4.1 sirve).
- **Falta:**
  1. Mirar la pestaña con una cuenta admin real. No se probó en el navegador.
  2. Cuando Daniel lo decida, pasar a **Solo las cuentas en riesgo**. Con N = 10, hoy serían 80 de las 159 cuentas activas por pocas partidas y 3 por la IP.
  3. Publicar el changelog 2.9.81.
  4. La `163` no va a `feat/frontend-fase-1` ni a `feat/mm-claim-en-sala`: no tienen el anticheat (`156` a `161`).

## CMLeague Anticheat (2026-10-30 a 2026-11-28): desplegado

- **Qué es:** el anticheat completo de Kyan (agente, API, panel, Bridge, `cml_aimstats` y las migraciones `156` a `159`) más lo que pidió Daniel el 2026-11-27: el EAC de ClientMod prohibido (`AC-6`), expulsión desde que se entra, 1 minuto para el `!claim` y los servidores del matchmaking siguiendo a **Anticheat obligatorio** (migración `160`). Detalle: [`2026-11-27-anticheat-sin-eac`](bitacora/2026-11-27-anticheat-sin-eac/) y las carpetas del anticheat del 2026-10-30 y del 2026-11-27.
- **Desplegado el 2026-11-28** (detalle en la [guía](bitacora/2026-11-27-anticheat-sin-eac/GUIA_IMPLEMENTACION.md)): respaldo `20261128T203419Z`; base `156` a `161` (la `161`, vincular el agente sin el SteamID: [`2026-11-28-anticheat-vincular-sin-steamid`](bitacora/2026-11-28-anticheat-vincular-sin-steamid/)); API `5c427d52b728` con `AC_API_SECRET` y `AC_HWID_SALT`; web `6acc34f9fdb3` (página **Anticheat** con la descarga); `cmleague-anticheat.timer`; 72 firmas de ClientMod; agente 0.6.0 en `descargas.cmleague.lat/anticheat/` con su hash. `main` en GitHub está en `5c427d52`.
- **Anticheat obligatorio está prendido** desde la tarde del 2026-11-28 (lo prendieron desde el panel, y #2 quedó en **Siempre**). El Bridge 1.4.1 y `cml_aimstats` se subieron a #1, #2 y #3 a las 22:06 UTC y entran en el próximo cambio de mapa de cada uno.
- **Falta:**
  1. Después del próximo cambio de mapa de **#1, #2 y #3**: confirmar en el log de SourceMod que cargaron `cml_anticheat_bridge` 1.4.1 y `cml_aimstats` 1.0.1, sin errores.
  2. Publicar el changelog 2.9.79 y quitar "En preparación" de `/terminos` y `/privacidad` (pasos 8 y 10).
  3. En la base, solo #1 y #3 tienen `mm_enabled`: revisar si #2 toma salas (hoy lo exige por su modo **Siempre** del panel).
  4. El worktree `v34frag` (`main` local) quedó atrás de `origin/main`, con cambios sin commit de otra sesión (KACR `162`, anticheat por riesgo `163`): al commitearlos, traer `origin/main` antes del push (chocan las filas de `docs/bitacora/README.md` y `supabase/replanteo/README.md`).
  5. Después de subir el Bridge: mirar si `aim_snap` marca a jugadores limpios, si algún servidor se cierra solo después de una expulsión, que `AC-0` funcione con alguien sin el SteamID vinculado y si Defender marca al agente.
  6. **El agente sale sin firma de código**, igual que la app de CMLeague (Daniel, 2026-11-27). Si Defender lo marca, se manda el `.exe` como falso positivo a Microsoft; el certificado se compra solo si pasa seguido.

## La sala oculta mientras se acepta la partida (2026-11-27): desplegado

- **Qué es:** en "Partida encontrada" se veía con quién te tocó (el nick al pasar el mouse y la sala completa en la API). Ahora, hasta el veto, solo tu tarjeta llega completa. Detalle: [`2026-11-27-mm-sala-oculta-al-aceptar`](bitacora/2026-11-27-mm-sala-oculta-al-aceptar/GUIA_IMPLEMENTACION.md).
- **Hecho:** replanteo `155` (19:58 UTC), web `0edafa650c47` y API `f7c32ce41dae` (el manual). Commits `0edafa65` (`main`), `b033fcc5` (`feat/frontend-fase-1`) y `919d6bcd` (`feat/mm-claim-en-sala`). El launcher toma la web y no cambia.
- **Falta:**
  1. Publicar el changelog 2.9.78.
  2. Probarlo con una partida real (que los cuadros no muestren nombres y que en el veto se vea todo).
  3. Fuera de alcance: la lista pública de la cola deja adivinar quiénes entraron a una sala (salen juntos).

## Correos temporales bloqueados (2026-11-26): desplegado

- **Qué es:** nadie se registra ni cambia su correo a un dominio de correos temporales (lista pública de 10.455 y los que agreguen los admins). Detalle: [`2026-11-26-correos-bloqueados`](bitacora/2026-11-26-correos-bloqueados/GUIA_IMPLEMENTACION.md).
- **Hecho:** replanteo `148`, lista cargada, API `7e8d5b843348` y web `b983b8960846`. Administración › Usuarios › **Correos bloqueados**.
- **Falta:** que un admin revise las 6 cuentas que ya usan un dominio bloqueado (`anonmart.com`, `afronewz.com`, `gonrr.net`) y banee sus fichas si corresponde. Actualizar la lista pública de vez en cuando (`pruebas/cargar_lista.py`).

## Baneo por IP (2026-11-26): desplegado

- IPs y rangos (hasta `/16`) atados a un baneo, con excepciones por ficha o cuenta: frenan cola, aceptar, grupos y registro. Detalle: [`2026-11-26-baneo-por-ip`](bitacora/2026-11-26-baneo-por-ip/GUIA_IMPLEMENTACION.md). Primer rango: `181.21.*.*` en el baneo de Nose, con GabeV exceptuado.
- **Ojo:** muchos jugadores se conectan por IPv6; un rango IPv4 no los frena por ahí. Hace falta sumar sus IPv6 cuando aparezcan en la sección.

## `!banlist` (2026-11-27): subido, falta que cargue

- Reporter 2.12.1 subido a **#1, #2 y #3** (la 2.12.0 en `plugins/disabled/`) y replanteo `154`. Detalle: [`2026-11-26-banlist`](bitacora/2026-11-26-banlist/GUIA_IMPLEMENTACION.md).
- **Falta:** después del reinicio o cambio de mapa de cada uno, `sm plugins info csstv_reporter.smx` (2.12.1) y probar `!banlist` en el juego.

## Baneo permanente de una IP o rango (2026-11-27): desplegado

- **Permanente** en **Banear IP o rango** y, en un baneo de ficha que dura más de 30 días, "lo mismo que el baneo". Replanteo `153`, API y web `4d587789fd0c`. Detalle: [`2026-11-26-baneo-ip-permanente`](bitacora/2026-11-26-baneo-ip-permanente/GUIA_IMPLEMENTACION.md).
## Baneo de IP o rango sin ficha desde la web (2026-11-27): desplegado

- Pestaña **IPs sin ficha** de Baneos, botón **Banear IP o rango** (solo admins, hasta 30 días, con excepciones). Replanteo `152`, API y web `1ca8a09d7459`. Detalle: [`2026-11-26-baneo-ip-sin-ficha`](bitacora/2026-11-26-baneo-ip-sin-ficha/GUIA_IMPLEMENTACION.md).

## Baneos en los servidores (2026-11-27): desplegado y comprobado

- Reporter 2.12.0 subido a **#1, #2 y #3** (la 2.10.3 en `plugins/disabled/`), replanteo `151`, API y web `5e78a062107b`. Detalle: [`2026-11-26-baneos-en-los-servidores`](bitacora/2026-11-26-baneos-en-los-servidores/GUIA_IMPLEMENTACION.md).
- Comprobado después de que Daniel reinició los tres: 2.12.0 cargada, `csstv_bans 1`, copia con 8 SteamID y el rango `181.21.0.0/16` (una IP del rango da baneado y GabeV no), sin errores. `banned_user.cfg` del #1 vacío (copia en `cfg/banned_user.cfg.antes-2.12.0`).
- **Falta:** probar con una persona el permanente de un moderador (rechazado) y un baneado que intenta entrar.
- **Ramas:** `feat/frontend-fase-1` y `feat/mm-claim-en-sala` no tienen los replanteos 148 a 151 ni el reporter 2.10.x; no se copió.

## Migración del VPS a São Paulo (2026-11-26): desplegada, faltan detalles

- **Qué es:** todo lo del VPS de OVH (Beauharnois, Canadá) pasó a uno de Halver en São Paulo, más potente y cerca de los jugadores. Detalle: [`2026-11-26-migracion-vps-brasil`](bitacora/2026-11-26-migracion-vps-brasil/GUIA_IMPLEMENTACION.md).
- **Hecho el 2026-11-26:** corte a las 16:35 UTC sin mixes (copia física idéntica, Cloudflare al VPS nuevo, `relay.cmleague.lat` y `csstv_hud_host` en **#1, #2 y #3**, firewall, `.env`). Después: web y API `9f41fd836a16` (`/privacidad` y `/terminos` al día, `HUD_UDP_HOST` para Administración › Servidores), la restauración de respaldos arreglada (`cmleague-restaurar` con `permisos.sql`, probada en el VPS viejo con 0 diferencias de permisos) y los límites de memoria subidos (Postgres 2 GB con `shared_buffers` 512 MB, API 1,5 GB). El VPS de OVH quedó apagado y entero (`VPS_HOST_VIEJO`).
- **Falta:**
  1. Comprobar que el HUD del #1 llegue al relay después del próximo cambio de mapa.
  2. Dar de baja el VPS de OVH y quitar la contraseña de `root` del nuevo, cuando Daniel lo decida.
## App de escritorio (launcher) (2026-11-24): publicado el 2026-11-26 (0.1.0)

- **Qué es:** la web de CMLeague en una ventana de Windows, de Kyan (Tauri 2, `launcher/`): avisos de Windows, la ventana al frente con la partida encontrada, **Aceptar partida** desde la bandeja, **Conectar** que abre ClientMod conectado, Configuración propia, Discord, tema de la tienda, links `cmleague://` y actualización automática. En el navegador, **Conectar**, **Entrar** (PCW) y **Ver en TV** pasan a copiar el connect (antes `steam://`, que no abre ClientMod). Detalle: [`2026-11-24-launcher-escritorio`](bitacora/2026-11-24-launcher-escritorio/).
- **Decidido por Daniel (2026-11-25):** el enfoque de la web en una ventana; sin firma de Windows por ahora (el certificado OV, al abrirlo a todos); con actualización automática; el instalador y `latest.json` en su R2 (`descargas.cmleague.lat/launcher/`), subidos por GitHub Actions solo con **Publicar en R2**; descarga desde `/launcher`.
- **Hecho:** rama `feat/launcher` (worktree `v34frag-launcher`) desde `main`, con lo de Kyan hasta `29a6600a` sin su base vieja ni su `Caddyfile`. Revisión: la carpeta de ClientMod solo con el selector de Windows y nunca de la red; afuera solo `https`, `http` y `mailto`; la prueba `CMLEAGUE_AUTOPRUEBA` fuera del instalador; `LAUNCHER.published = false` apaga la promoción; manual `jugador/launcher.md` oculto; legales "En preparación"; tuteo. Web: lint, tipos y 892 de 892 pruebas.
- **Publicado el 2026-11-26:** la 0.1.0 en `https://descargas.cmleague.lat/launcher/` (corrida `45874714707`, firmada para las actualizaciones) y la web y la API `0ae84c2803a1` con `LAUNCHER.published = true`, el manual visible y los legales sin "En preparación". Daniel lo probó instalado. El SourceTV quedó público, así que **Ver en TV** también anda.
- **0.1.1 (2026-11-27):** demos a la carpeta `cstrike` de ClientMod y el tema de la tienda en todo el launcher. Web `c23e71b6226d` y API `1609bf8d51db` (el manual) desplegadas; publicada en R2 con la corrida `45950710840` (`latest.json` dice 0.1.1 y el instalador responde 200).
- **Falta:**
  1. Comprobar que un launcher 0.1.0 instalado se actualice a la 0.1.1 y que "Ver demo" baje a `cstrike`.
  2. Publicar `terms/privacidad.html` (cambió con las demos).
  3. Publicar el changelog 2.9.76 (`bitacora/2026-11-24-launcher-escritorio/CHANGELOG_DISCORD.txt`).
  4. Copiar los commits de la web a `feat/frontend-fase-1` (158 commits atrás, con cambios sin commit en su worktree).
  5. Avisarle a Kyan que el launcher sigue en `main`.
  6. Guardar fuera de la PC la llave del actualizador (`~/.tauri/cmleague-launcher.key`) y su contraseña.

## Aviso de partida encontrada y agregar SteamID a mano (2026-11-23 y 2026-11-25): web desplegada el 2026-11-26

- **Qué es:** el aviso de partida encontrada se repite hasta aceptar ([`2026-11-23-aviso-partida-encontrada`](bitacora/2026-11-23-aviso-partida-encontrada/)) y el botón **Agregar SteamID** en la ficha ([`2026-11-25-admin-agregar-steamid`](bitacora/2026-11-25-admin-agregar-steamid/)).
- **Hecho:** commits `27261262` y `6982d3ec` en `main`; web `6982d3ec6ac5` en producción el 2026-11-26 (03:50 UTC). Sin la API ni la base.
- **Falta:**
  1. El manual (`jugador/buscar-partida.md` y `admin/usuarios-y-fichas.md`) lo sirve la API: sale en `/help` con el próximo `desplegar.sh api`.
  2. Commit en `feat/frontend-fase-1`.
  3. Probar el aviso con una partida real (ventana sin foco y otro monitor) y agregar un SteamID real.
  4. Publicar el changelog del aviso.

## Banear una ficha sin SteamID (2026-11-25): desplegado el 2026-11-26

- **Qué es:** no se podía banear a aura67 porque su ficha no tiene SteamID; el baneo tiene que sacarlo del matchmaking igual. Detalle: [`2026-11-25-banear-ficha-sin-steamid`](bitacora/2026-11-25-banear-ficha-sin-steamid/).
- **Hecho:** replanteo `147` aplicado en producción el 2026-11-25 (23:27 UTC, respaldo `20261125T232659Z`), web `edf75ed2853f` (después reemplazada por `affd6e60867e`, que la incluye) y API `affd6e60867e`, que lo incluye. Commit `edf75ed2` en `main`.
- **Falta:**
  1. Commitear el replanteo `147` (y su inversa) también en `feat/frontend-fase-1` y `feat/mm-claim-en-sala`.
  2. `pnpm gen:api` en el frontend (solo descripciones).
  3. Banear a aura67. Si su cuenta todavía no tiene ficha (nunca buscó partida), no aparece en el buscador: queda fuera de este cambio.

## Pasos que no se oyen al quedar solo (2026-11-25): silencio del clutch sacado, falta el anti-wallhack

- **Qué es:** jugadores reportan que no oyen los pasos cuando quedan solos. Daniel pidió sacar el silencio del clutch (`!voz`). Detalle: [`2026-11-25-sin-silencio-en-el-clutch`](bitacora/2026-11-25-sin-silencio-en-el-clutch/).
- **Hecho:** `csstv_qol` **1.5.0** (md5 `a2a8f43e…`, 1.4.0 menos el silencio) y `csstv_qol.cfg` sin `csstv_qol_clutch_mute` en **#1, #2 y #3** el 2026-11-25, sin recargar: entra en el próximo cambio de mapa. El de retake no se tocó (no se pudo entrar, y ahí el silencio no corre porque el reporter está en `disabled/`). En el worktree, `csstv_qol.sp` es **1.5.1**: lo mismo más el cambio de nombres de la ficha sin desplegar (antes 1.4.1).
- **Anti-wallhack:** `Anti_Wallhack_Lite` a `disabled/` en **#1, #2 y #3** el 2026-11-25, a prueba (pedido de Daniel), sin recargar. Su código descarta pasos para el vivo y no para el espectador en primera persona, que es lo que dicen los jugadores ([`2026-11-25-sin-anti-wallhack-prueba`](bitacora/2026-11-25-sin-anti-wallhack-prueba/)).
- **Falta:**
  1. Verificar después de un cambio de mapa en #1, #2 y #3: `csstv_qol` 1.6.0 (trae lo de la 1.5.0) y sin "Anti-Wallhack Lite" en `sm plugins list` (`node docs/bitacora/2026-11-25-sin-anti-wallhack-prueba/pruebas/consola.mjs "sm plugins list"`).
  2. Uno o dos mixes y preguntar por los pasos. Si se oyen, decidir si `Anti_Wallhack_Lite` queda afuera; si no, devolverlo a `plugins/`.
  3. El `csstv_qol` subido después (1.6.0, sin el bloqueo de nombres) conserva este cambio.
  4. Que el manual salga con el próximo despliegue de la API, y publicar el changelog 2.9.75.

## El reporter de los servidores, en `main` (2026-11-25): hecho, falta lo que sigue

- **Qué es:** #1, #2 y #3 corren el reporter **2.10.2** de Kyan desde el 2026-11-13 y `main` tenía la 2.10.0. Ya están en `main` el código y el mismo binario. Detalle: [`2026-11-25-reporter-de-los-servidores-en-main`](bitacora/2026-11-25-reporter-de-los-servidores-en-main/).
- **Falta:**
  - Que el manual (cuchillo por vida y `!ready` automático) salga con el próximo despliegue de la API.
  - **Nombre de la web (`134`):** aplicada en producción el 2026-11-25 (16:15 UTC) con el reporter 2.10.3 y `csstv_qol` 1.6.0 subidos a **#1, #2 y #3**. **2026-11-26:** los tres lo corren; estaba apagado a mano por consola (`csstv_web_names` y `csstv_lock_names` en 0) y se prendió (1, el valor de fábrica) a las 18:15 UTC. Falta el manual. El #1 ya los cargó; **#2 y #3, en su próximo cambio de mapa** (hasta entonces, ahí los plugins viejos se pelean por el nombre si alguien entra en vivo con otro). Falta: que alguien lo pruebe (reconexión, reemplazo, caracteres, anticheat), avisar en Discord, y desplegar la web y la API (legales y manual). Apagado rápido: `csstv_web_names 0`. Detalle: [`2026-11-22-nick-de-la-web-en-produccion`](bitacora/2026-11-22-nick-de-la-web-en-produccion/).
  - Pedirle a Kyan el código de `csstv_ff`, que no está en ninguna rama y corre en los tres servidores. (`csstv_flash` está en `main` desde el 2026-11-25.)
  - ~~Descartar el reporter 2.11.0~~: descartado el 2026-11-26 (queda en la rama local `archivo/reporter-2.11.0`).

## Abandono del reemplazo y ELO de quien abandona si su equipo gana (2026-11-25): desplegado, falta publicar el changelog

- **Qué es:** un reemplazo que se iba en la última ronda quedaba como abandono (Artemis, −18), y quien abandona perdía lo de una derrota aunque su equipo ganara. Detalle: [`2026-11-25-abandono-del-reemplazo`](bitacora/2026-11-25-abandono-del-reemplazo/).
- **Hecho:** replanteo `145` aplicado en producción el 2026-11-25 (14:14 UTC, respaldo `20261125T141403Z`), con su inversa, pruebas, tipos y manual, en `main`; el replanteo, también en `feat/frontend-fase-1` y `feat/mm-claim-en-sala`. Daniel compensó a mano a Artemis (+18) y a 1GRIM (+40), y el nivel de sanción de Artemis volvió a 0.
- **Manual:** sale con la API, desplegada el 2026-11-25 (15:03 UTC, `171e7fbcec55`).
- **Falta:** publicar el changelog 2.9.73. No toca los servidores de juego.
- **Sin decidir:** compensar o no a los otros 10 que abandonaron y ganaron desde el 2026-11-09 (perdieron de 18 a 20 y pico, en vez de 10 a 15). Algunos ya tienen ajuste a mano.

## Beneficios VIP en la web y preveto de mapas (2026-11-24 y 2026-11-25): desplegado el 2026-11-25

- **Qué es:** comparar hasta 5, partidas favoritas, tarjeta de stats, filtros avanzados del ranking y de Partidas con búsquedas guardadas, desglose de ELO (los puntos 1 a 3 de la revisión de `origin/kyan/vip`) y el preveto de mapas para VIP. Detalle: [`2026-11-24-comparador-y-favoritas-vip`](bitacora/2026-11-24-comparador-y-favoritas-vip/), [`2026-11-24-exportar-stats-y-buscador-vip`](bitacora/2026-11-24-exportar-stats-y-buscador-vip/), [`2026-11-24-desglose-elo-vip`](bitacora/2026-11-24-desglose-elo-vip/) y [`2026-11-25-preveto-vip`](bitacora/2026-11-25-preveto-vip/).
- **Hecho:** commit `affd6e60` en `main` (la `146` también en `feat/frontend-fase-1` y `feat/mm-claim-en-sala`). El 2026-11-25 a las 19:23 (00:23 UTC del 26), sin salas ni mixes abiertos: respaldo (`~/respaldos/antes_140_146_202611260023.sql.gz` en el VPS), replanteos `140`, `141`, `142` y `146` en producción, y la API y la web en `affd6e60867e`. El preveto quedó en 2.
- **Falta:**
  1. Publicar `terms/terminos.html` y `terms/privacidad.html`, y los changelog 2.9.67, 2.9.68, 2.9.69 y 2.9.74.
  2. Probar **Compartir** la tarjeta desde un teléfono y ver una sala real con prevetos.
- **De la misma revisión, sin hacer:** stats post-torneo, cierre de temporada, widget para la bio, misiones, configs, créditos y la página Hacete VIP.
- **Días de gracia al vencer el VIP:** decidido por Daniel (2026-11-25), no se implementan. Se sacaron de los términos.

## Ranking de clips guardado (2026-11-22): desplegado, falta medir

- **Qué es:** la web se trababa de uno a tres minutos al terminar cada partida (hasta `/auth/me` tardaba 15 a 19 s). La causa: `match_clip_ranked` armaba el puesto de todos los clips de la base en cada consulta (0,9 a 1,9 s en producción) y al terminar un mix se juntaban el grabador, el bot de Discord y los 10 de la sala. El replanteo `136` guarda el puesto en `match_clip_ranks` con triggers; las vistas devuelven lo mismo, en milisegundos. Detalle: [`2026-11-22-ranking-de-clips-guardado`](bitacora/2026-11-22-ranking-de-clips-guardado/).
- **Hecho:** replanteo `136` y su inversa, probados en la base local (10 de 10 casos de triggers iguales al cálculo viejo), commiteados en `main` (`50b0fec7`) y aplicados en producción el 2026-11-22: `match_clip_list` de una partida pasó de 0,9-1,9 s a 1-4 ms. `pg_stat_statements` quedó en cero ese día.
- **Falta:** después de la próxima partida, medir con `pg_stat_statements` y el log de Caddy de la API que no haya picos, y publicar el changelog (CMLeague 2.9.63).
- **Aparte, anotado:** un resultado que llegue con fecha anterior a un cierre de temporada hace que `elo_apply_match` recalcule todo el ELO (8 s en local) con `player_elo` bloqueada.

## Super bloqueo del admin (2026-11-22): desplegado el 2026-11-23

- **Hecho:** base `135`, API y web `aaa8fe06c12b`. Detalle: [`2026-11-22-super-bloqueo`](bitacora/2026-11-22-super-bloqueo/).
- **Falta:** publicar el changelog (CMLeague 2.9.62) y ver una sala real con un super bloqueo.

## Tierlists de jugadores y equipos (2026-11-22): desplegado el 2026-11-23

- **Hecho:** la `137` en producción y la API y la web en `c3803aa60c69`, con los legales al día. Detalle: [`2026-11-22-tierlists-jugadores-equipos`](bitacora/2026-11-22-tierlists-jugadores-equipos/).
- **Falta:** publicar el changelog (CMLeague 2.9.64).

## El #3 libre, sin matchmaking, PCW ni torneo (2026-11-21): hecho en el servidor

- **Hecho:** `csstv_mm 0` (en vivo por RCON y en su `csstv_reporter.cfg`) y `SERVER_PASSWORD` fija en el panel, sin reiniciar. Los mixes siguen llegando a la web. Detalle: [`2026-11-21-servidor-3-libre`](bitacora/2026-11-21-servidor-3-libre/).
- **Revertido el 2026-11-22:** `csstv_mm 1` por RCON y en su `csstv_reporter.cfg` (respaldo `csstv_reporter copy*.cfg`), sin reiniciar y con el servidor vacío; el plugin ya maneja la contraseña. **Falta:** que Daniel vuelva a marcar los usos del #3 en la web.
- **Falta:**
  - Daniel: desmarcar matchmaking, PCW y torneo en Administración › Servidores › CMLeague #3 › Usos.
  - Ver un mix real del #3 llegar a la web y publicar el changelog (CMLeague 2.9.60).
  - La consola del panel del #3 respondía 502 ("Server must be online") estando `running`: si hace falta mandarle comandos, por RCON.
  - El #3 se cayó con un mix en vivo el 2026-11-21 a las 23:31 (hora del servidor), sin causa en los logs. Si se repite, instalar Accelerator para tener el volcado del error.
## Estadísticas de la temporada: recap y resumen global (2026-11-19): probado en local, sin commit ni despliegue

- **Estado:** pedido por Kyan. Los admins ven en vivo, durante la temporada, el recap de cualquier jugador y las estadísticas de la web y el matchmaking; al cerrar, se guarda la foto y la ve todo el mundo. Implementa el recap del plan del 2026-11-14 (que estaba para Daniel). Replanteo `129`, API y web, probados en la copia local de producción. Rama `kyan/recap-main`, que sale de `origin/main`. Detalle: [`2026-11-19-estadisticas-de-temporada`](bitacora/2026-11-19-estadisticas-de-temporada/).
- **Falta:**
  - Commit en `kyan/recap-main` (cuando Kyan lo pida).
  - Aplicar la `129` en la base del VPS (Daniel o Kyan): arma las fotos de las temporadas cerradas.
  - Desplegar la API y la web, y publicar el changelog (CMLeague 2.9.57).
  - Probar la pestaña Temporadas y guardar el JPEG y el PDF con datos reales (en la copia, el perfil no carga porque le faltan replanteos de `main`).
  - Del plan del 2026-11-14 quedan sin hacer: los avisos `recap_soon` (3 días antes) y el texto nuevo de `season_closed` ("Llegó tu recap"), y la tarjeta "Tu recap" en Para ti. Prototipo en `bitacora/2026-11-14-recap-temporada/prototipo/notices.tsx`.
  - Arma favorita y rivales del recap: necesitan `match_kills` (repetición 2D, replanteo `92` de `kyan/pruebas`). Hoy van en `null` y esas slides no se muestran.

## Protección del VPS contra floods HTTP (2026-11-20): Cloudflare activo; firewall reabierto hasta que venzan los DNS viejos

- **Hecho el 2026-11-20:** Caddy con tope de 1 GB y `Restart=always`, sin HTTP/3, vigía por Discord, DNS en Cloudflare (activo 02:53 UTC) con rate limiting, y `ufw` con 80/443 solo para Cloudflare y MVZG (03:12 UTC). Detalle: [`2026-11-20-proteccion-ddos`](bitacora/2026-11-20-proteccion-ddos/).
- **Falta:**
  - **Volver a cerrar el firewall** (`sudo bash /srv/cmleague/solo-cloudflare.sh on`) cuando no quede tráfico directo salvo MVZG y el VPS: se cerró a las 03:12 UTC y se reabrió a las 03:18 porque routers con el DNS viejo dejaban la API sin responder.
  - **El HUD de las transmisiones:** pasar `csstv_hud_host` del #1, el #2 y el #3 a `relay.cmleague.lat` (no reinicia), mostrar ese host en Administración › Servidores (API) y poner `hud` en Proxied. La API del panel de MVZG daba `DaemonConnectionException` (500) al leer archivos.
  - ~~Limitar el UDP del HUD (27500-27519) a `190.104.34.3`~~: hecho el 2026-11-20. **Un servidor de juego en otra máquina se agrega en `PERMITIDOS` de `deploy/vps/solo-cloudflare.sh`** (ver `CLAUDE.md`).
  - Quitar "En preparación" de Cloudflare en `/privacidad` y desplegar la web.
  - ~~Un chequeo desde afuera del VPS~~: ya existía, el monitor de UptimeRobot contra `https://api.cmleague.lat/api/health` cada 5 minutos ([`2026-10-28-despliegue-vps-ovh`](bitacora/2026-10-28-despliegue-vps-ovh/GUIA_IMPLEMENTACION.md)). Sigue respondiendo por Cloudflare. Falta confirmar si avisó de la caída de 01:00-01:09 UTC del 2026-11-20.
  - Ver un `ingest_server_chunk` por Cloudflare en una partida real.
  - **La API del VPS le habla a la base por `db.cmleague.lat`**, así que desde Cloudflare cada consulta sale y vuelve por Cloudflare (2.446 pedidos en 3 min a las 04:19 UTC, sobre todo `/auth/v1/user`). Pasar la URL de Supabase de `/etc/cmleague/api.env` (y de los otros `.env` del VPS que la usen) a `http://127.0.0.1:8000` y reiniciar la API con la cola vacía y sin salas en vivo.

## Sin logros de torneo dados a mano (2026-11-17): base desplegada el 2026-11-17

- **Qué es:** pedido por Daniel el 2026-11-17. Un trofeo de torneo solo se consigue con un torneo (normal o histórico), como pin. Se borraron los 17 «Campeón de torneo» dados a mano (Slendy 13, Lukas 2, kyan 1 y juanma^.^ 1) y las definiciones `campeon_torneo` y `finalista_torneo`. Detalle: [`2026-11-17-sin-logros-de-torneo`](bitacora/2026-11-17-sin-logros-de-torneo/).
- **Desplegado:** la `127`, probada antes con rollback junto con su inversa.
- **Falta:**
  1. Desplegar la API y la web con el próximo despliegue: solo textos (el error al crear desde una plantilla de torneo y "staff, caster…" en la ficha).
  2. Correr las pruebas de integración de la API con la Supabase local (no se corrieron: Docker apagado).
  3. Cargar como históricos los torneos que faltan (Titan 2, FDX CSSO y los de Slendy), y revisar TORNEO TITAN: Lukas tenía «Campeón TORNEO TITAN» a mano y ahí no tiene pin, y kyan tiene el de cuartos.
  4. Publicar el changelog 2.9.55.
  5. Borrar las tablas `*_127_respaldo` después del 2026-12-17.

## Códigos canjeables para sorteos (2026-11-16): desplegado el 2026-11-17

- **Qué es:** pedido por Kyan (propuesta en `kyan/guia`, `3a5b7102`), adaptado a `main` y aprobado por Daniel el 2026-11-16. El admin genera códigos que dan un artículo (para siempre o por días), puntos, monedas VIP o VIP por días; el jugador los canjea en la Tienda. Lo VIP de un código se usa sin ser VIP mientras esté encendido en Administración › Tienda (Daniel, 2026-11-17). Detalle: [`2026-11-16-codigos-canjeables`](bitacora/2026-11-16-codigos-canjeables/).
- **Desplegado** (commit `f00ee5ce`):
  - El respaldo `20261117T053815Z`.
  - La prueba en producción con rollback: 13 de 13.
  - La `126`.
  - La API y la web `f00ee5ce413d`.
- **Falta:**
  1. Un canje real en producción: un código de 1 uso para una cuenta de prueba, canjearlo y revertirlo.
  2. Publicar `terms/terminos.html` y `terms/privacidad.html`, y el changelog 2.9.54.
  3. Aparte: el mix `0d42d09a` (matchmaking, de_dust2_ob) sigue `live` desde el 2026-11-05 con su sala cancelada.

## Guía de la web la primera vez (2026-11-14): web desplegada el 2026-11-15 (`d3cf16b6fa9a`)

- **Estado:** pedida por Kyan. Al entrar por primera vez, después de la Bienvenida, se abre una guía en pasos: qué es ClientMod, si lo tiene instalado (si no, la descarga de `https://clientmod.ru/`) y si tiene la consola activada; después Jugar, SteamID, Partidas y ranking, equipos y torneos, y Ayuda. En español, portugués de Brasil e inglés. Solo web; prototipo en `/demo/guia`. Detalle: [`2026-11-14-guia-primera-vez`](bitacora/2026-11-14-guia-primera-vez/).
- **Falta:**
  - Confirmar los nombres del menú de Opciones de ClientMod para activar la consola, y que un hablante revise el portugués y el inglés.
  - Publicar el changelog (CMLeague 2.9.51).

## La portada se encuadra más fácil (2026-11-15): desplegado el 2026-11-15

- **Qué es:** pedido por Daniel. La portada del perfil pasa a 3:1 (2400×800) y se puede alejar al encuadrarla; lo que sobra se rellena con la misma foto difuminada ([`2026-11-15-portada-encuadre`](bitacora/2026-11-15-portada-encuadre/)). La API y la web, sin cambios en la base.
- **Desplegado** (commit `6169f01e`): la API y la web `6169f01eaa77`, a las 05:52 y 05:57 UTC.
- **Falta:**
  1. Subir una portada en producción y verla en el perfil.
  2. Publicar el changelog 2.9.49 en Discord.
  3. Decidir si se hace lo mismo con el banner de los torneos y la imagen del MVP.

## Límites configurables para los baneos del soporte (2026-11-14): desplegado el 2026-11-15

- **Qué es:** pedido por Daniel. Los límites del soporte (120 minutos, 3 baneos por jugador en 7 días) pasan a `site_config` y un admin los cambia desde Baneos › Actividad del soporte ([`2026-11-14-limites-baneo-soporte`](bitacora/2026-11-14-limites-baneo-soporte/)). Replanteo `121`, la API, la web, el manual y `/terminos`.
- **Desplegado** (commit `add29312`): la prueba en producción con rollback (12 de 12), la `121` a las 05:31 UTC, y la API y la web `add29312b03b`.
- **Falta:**
  1. Publicar `terms/terminos.html` y el changelog 2.9.48 en Discord.
  2. ~~Acentos rotos de la `117` en producción~~: arreglados el 2026-11-15 con la `122` ([`2026-11-15-acentos-117`](bitacora/2026-11-15-acentos-117/)).

## Rol Soporte (2026-11-13): desplegado el 2026-11-14

- **Qué es:** pedido por Daniel. Un rol `support` debajo del moderador: baneos de 1 a 120 minutos (no a quien ya está baneado, hasta 3 de soporte por jugador en 7 días, solo cambia o levanta los suyos), reprocesar y revisar clips, quitar fotos y logos, borrar comentarios y levantar sanciones de la cola. Todo queda en Baneos › Actividad del soporte ([`2026-11-13-rol-soporte`](bitacora/2026-11-13-rol-soporte/)).
- **Desplegado** (commit `777a477b`): la prueba en producción con rollback (19 de 19), la `117` a las 06:00 UTC, y la API y la web `777a477bac92`.
- **Falta:**
  1. Probarlo en producción con una cuenta de soporte (sin sesión, las rutas nuevas dan 401: existen).
  2. Dar el rol a las cuentas de soporte, con ficha de jugador para que salgan en Quiénes somos.
  3. Publicar `terms/` y el changelog 2.9.45 en Discord.
  4. Llevar la `117` a `feat/frontend-fase-1` y `feat/mm-claim-en-sala` solo si Daniel lo pide: siguen en la `105`.

## Ver una sala del matchmaking como admin (2026-11-14): desplegado el 2026-11-14

- **Qué es:** pedido por Kyan. "Ver sala" en Administración › Matchmaking › Salas abre la sala como "Tu última partida", con cancelar, servidor, TV y banear ([`2026-11-14-mm-admin-ver-sala`](bitacora/2026-11-14-mm-admin-ver-sala/)).
- **Desplegado** (commit `e8dbe496`, el `268eee8f` de `kyan/pruebas` llevado a `main` sin la repetición 2D): la `116` (antes, probada en producción en una transacción que se deshizo: 5 de 5), y la API y la web `e8dbe4968ef9` a las ~04:22 UTC.
- **Falta:**
  - Que un admin la abra en producción con una sala activa (sin sesión, la ruta da 401: existe).
  - Llevarlo a `feat/frontend-fase-1` y `feat/mm-claim-en-sala`: siguen en la `105` y no reciben la `115` (Daniel, 2026-11-13), así que tampoco la `116` hasta que Daniel diga.

> **RBK dejó de usarse el 2026-10-29** (Daniel). Los puntos que dicen "en RBK" quedan como historia; lo que estaba pendiente en RBK se cancela y los despliegues van solo al real y a flow.

> **Numeración nueva desde el 2026-11-08** (Kyan): **#1** es MVZG (`157703b5`), **#2** (`cd1be322`) y **#3** (`16c850ff`) son los nuevos, los tres en el panel de MVZG. flow ya no existe y el de retake (ExtremeHost) se da de baja alrededor del 2026-11-10. Lo que abajo dice "#2" o "flow" antes del 2026-11-08 es flow; "#3", el de ExtremeHost.

> **Numeración nueva desde el 2026-11-02** (Daniel): **#1** es el servidor "MVZG" (`SFTP_CSS_*_MVZG`, en el mismo panel que flow), **#2** es flow (`SERVER2_*`) y **#3** es el servidor real de siempre en ExtremeHost (`SFTP_CSS_*`). Los puntos anteriores a esa fecha llaman "#1" o "servidor real" al de ExtremeHost (hoy #3), "#2" a RBK y "CMLeague #3" a flow (hoy #2). Desde ahora, todo despliegue va a los tres en la misma tanda (ver `CLAUDE.md`). Lo que falta en el #1 nuevo está en el punto 1.44.

## Tienda, permisos y lo propio (2026-11-11 a 2026-11-14): desplegados el 2026-11-14

- **Hecho:** replanteos `118` (permisos, antes `114`) y `119` (tienda, antes `113`) en producción, y la API y la web `e0b08e9f9e82`, con lo propio guardado, el avatar en toda la web y ffmpeg en el VPS. Respaldo previo `20261114T234345Z`. Detalle: [guía de la tienda](bitacora/2026-11-11-tienda-de-puntos/GUIA_IMPLEMENTACION.md).
- **Falta:**
  1. Probar en producción con una cuenta común y una VIP: comprar, equipar, subir un fondo fijo y un avatar animado, volver a uno guardado, una denuncia desde Baneos › Imágenes, y el avatar en Quiénes somos, la sala y el widget.
  2. Recorrer en el navegador lo propio guardado y el avatar en toda la web (no se pudo: la extensión de Chrome no estaba conectada), y confirmar la proporción 1:2 del fondo de miniperfil en Jugar.
  3. Publicar `CHANGELOG_DISCORD.txt` (2.9.46) en Discord, y `terms/terminos.html` y `terms/privacidad.html` donde se publiquen.
  4. Revisar si alguien usó las funciones que estaban abiertas antes de la `118` (logs de Kong del VPS, si se conservan).
  5. En tu worktree de `main` quedan sin commit el nombre de la ficha (dice `114`) y el tope de baneo (dice `117`): los dos van a la `120` en adelante.
  6. **Después:** las misiones de Kyan (`/demo/misiones`), en su propio requerimiento.
- **Encontrado de paso** (2026-11-12): en `main`, `mm_player_card` perdió `is_me`, `linked` y `country` por un comentario en el medio de una línea del replanteo `94` (producción tiene el arreglo, commit `91ede9b2` de `feat/frontend-fase-1`); `db-local.sh` falla en la `04` en un checkout de Windows con CRLF.
- La base local tiene dos cuentas de prueba (`pruebatienda` y `pruebavip`, admin y VIP) vinculadas a fichas de la copia: se van con la próxima recarga.

## Términos y condiciones y política de privacidad (borradores, sin publicar)

- **Estado:** `terms/terminos.html` escrito y `terms/privacidad.html` reescrita el 2026-11-03, pedidos por Kyan. Cubren toda la plataforma, también lo que no está implementado, con la ley argentina (CCyC, Ley 24.240 y Ley 25.326). No tocan los servidores (ni `aurav34`, flow ni MVZG).
- **Falta:**
  - Aprobación de Daniel o Kyan y revisión de un abogado.
  - Datos completados el 2026-11-03 (Kyan): provincia de Buenos Aires, `cmleaguev34@gmail.com`, `https://dsc.gg/v34frag`, 13 años y los precios del VIP. Regiones (Kyan, 2026-11-03): Supabase en el oeste de Estados Unidos (Oregón) y el VPS de OVH en Beauharnois (Canadá). Es la **provincia** de Buenos Aires, no la Ciudad Autónoma (Kyan, 2026-11-03). Ya no queda ningún dato marcado en los textos.
  - Inscribir la base en el Registro Nacional de Bases de Datos de la AAIP.
  - Las dos páginas están en `terms/`. Google tiene cargada `https://csstv.gamer.gd/privacidad.html` para «CMLeague clips»: al publicar, subir la nueva también ahí o cambiar la URL en la consola de Google.
  - Ponerle un plazo a `player_ips`, que hoy no tiene.
  - Publicar las dos juntas y enlazarlas desde la web vieja. En el frontend nuevo ya están las rutas `/terminos` y `/privacidad`, con links en el pie y en el registro ([`2026-11-03-frontend-legales`](bitacora/2026-11-03-frontend-legales/)). Falta avisarle a Esteban y, si se quiere, una casilla de aceptación obligatoria en el registro. Los textos están en dos copias (`.html` y `features/legal/`): se cambian juntas.
  - **Cobro del VIP:** cobrar sin estar inscripto en ARCA (ex AFIP) es un tema impositivo aparte de estos textos.
- **Revisados contra la plataforma el 2026-11-03** (Daniel): lo planteado y no hecho quedó con "En preparación", y se corrigieron los resultados de torneos, las PCW y el aviso de la cola en Discord. Sin commit. Desde ahora, cada requerimiento revisa estos textos y el manual ([`2026-11-03-legales-al-dia`](bitacora/2026-11-03-legales-al-dia/)).
- **Bitácora:** [`2026-11-03-terminos-y-condiciones`](bitacora/2026-11-03-terminos-y-condiciones/) y [`2026-11-03-politica-privacidad`](bitacora/2026-11-03-politica-privacidad/).

Si retomas el proyecto en una sesión nueva, empieza por acá. El detalle de cada punto está en su carpeta de [`bitacora/`](bitacora/); el índice con todos los requerimientos es [`bitacora/README.md`](bitacora/README.md).

## La base sin conexiones libres en las horas pico (2026-11-13): desplegado el 2026-11-13

- **Qué es:** en las horas pico PostgREST se quedaba sin conexiones (`PGRST003`) y cualquier página daba "Algo salió mal". `mm_my_live` armaba en cada llamada la última sala terminada: ahora la web la pide aparte, solo cuando cambia (replanteo `115`). Y la base ocupada da `503 UNAVAILABLE` con **Reintentar** ([`2026-11-13-pool-de-conexiones`](bitacora/2026-11-13-pool-de-conexiones/)).
- **Desplegado:** la `115`, y la API y la web `ccafae6600f1`. `pg_stat_statements` se reinició al aplicar la `115` (la foto de antes está en `pruebas/`).
- **Falta:** medir de nuevo en un pico (20:00 a 06:00 UTC): `pg_stat_statements` y `docker logs supabase-rest | grep PGRST003`.
- **Queda afuera:** agrandar el pool de PostgREST (10, por defecto) y `shared_buffers` (128 MB).
- **Ramas del matchmaking:** `feat/frontend-fase-1` y `feat/mm-claim-en-sala` siguen en la `105` y no reciben la `115` (Daniel, 2026-11-13).

## Buscador con jugadores, equipos y torneos (2026-11-13): desplegado el 2026-11-13

- **Qué es:** el buscador de arriba (Ctrl+K) trae jugadores, equipos y torneos además de las páginas ([`2026-11-13-buscador-global`](bitacora/2026-11-13-buscador-global/)). Solo la web y el manual.
- **Desplegado:** la web y la API `92ea3367f5c8` (la API, por la página nueva del manual). No toca la base ni los servidores.

## Los mapas del CSS nuevo en los clips del v34 (2026-11-15): commiteado, falta el portátil

- **Qué es:** con `"client": "v34"`, el render apaga los reflejos y el HDR (`mat_specular 0; mat_hdr_level 0`), porque `de_tuscan_ob`, `de_strike_mirage`, `de_ancient_css` y `de_train_t5` traen cubemaps VTF 7.4 que el v34 no lee e iluminación HDR que sale demasiado brillante. Y `render/revisar_mapas.py` lista lo que le falta a un mapa ([`2026-11-15-render-mapas-css-nuevo`](bitacora/2026-11-15-render-mapas-css-nuevo/)). Solo `render/`.
- **Hecho:** commiteado en `main` el 2026-11-15. Probado a mano en la consola del v34 de la PC. No se grabó un clip con el render.
- **Falta:**
  1. `git pull` en el portátil, con la tarea "CMLeague clips" sin una corrida a mitad.
  2. Grabar en el portátil un clip de `de_tuscan_ob` o `de_strike_mirage` con el v34 y mirarlo.
  3. Conseguir el agua y los materiales del suelo de `de_ancient_css` (y `nature/blendprodasphaltgrass` de `de_cache`): no están en el v34, ni en ClientMod, ni en el servidor local.

## Las voces de los jugadores en los clips del v34 (2026-11-14): sin desplegar

- **Qué es:** con `"client": "v34"`, el render saca las voces de la demo (Opus de ClientMod), las decodifica con FFmpeg y las mezcla en cada tramo; la voz del juego queda sin volumen para que se vean los íconos, y el sonido del juego se adelanta 0,17 s ([`2026-11-14-render-voces-opus`](bitacora/2026-11-14-render-voces-opus/)). También corrige `/privacidad`: los clips y las demos incluyen el chat de voz.
- **Hecho:** commiteado en `main` el 2026-11-14. Probado en la PC de Daniel, sin el juego y con el 4k de spr en cbble.
- **Falta:**
  1. `git pull` en el portátil, con la tarea "CMLeague clips" sin una corrida a mitad.
  2. Grabar el clip de siege en el portátil con `render\config.v34.json` y escucharlo.
  3. Pasar la tarea del portátil a `"client": "v34"`.
  4. Publicar las páginas de `terms/`. La web, con su `/privacidad`, quedó desplegada el 2026-11-14 junto con el rol Soporte (`777a477bac92`).

## Clips de clutch perdido y de vivos sin nombre escribible (2026-11-13): commiteado, falta el portátil

- **Qué es:** el render dejaba `skipped` clips que sí se podían grabar: los dos de "New™ tam" que Daniel reprocesó y tres de "lephyxzz漏斗" ([`2026-11-13-render-clutch-perdido-y-ancla-muerta`](bitacora/2026-11-13-render-clutch-perdido-y-ancla-muerta/)). Solo `render/`.
- **Hecho:** commiteado en `main` el 2026-11-13. También arregla el menú de ClientMod abierto en algunos videos y el tramo suelto del inicio de los clutches. Probado en la PC de Daniel: 6 partidas sin el juego (`pruebas/revisar_camara.py`), y el 1v1 de tam y el 4k de lephyxzz con el juego.
- **Falta:**
  1. `git pull` en el portátil con la tarea "CMLeague clips" sin una corrida a mitad.
  2. Con la confirmación de Daniel, `pruebas/reprocesar.sql` en producción (5 clips), y revisar que queden `done`. Los dos de tam esperan su aprobación para salir en Discord.

## Nombre de la ficha en los mix (2026-11-13): descartado

- El reporter 2.11.0 (`names.inc`, replanteo `114`, `csstv_force_names`) nunca se subió y lo reemplazó el `webnick.inc` de Kyan (2.10.x, replanteo `134`), que es el que corre. Daniel lo descartó el 2026-11-26: se borró de la carpeta de `main` y queda solo en la rama local `archivo/reporter-2.11.0`. La `114` sigue aplicada en la base local (su inversa está en esa rama).
- Diferencia con lo que corre: el 2.11.0 dejaba el nombre libre en torneos y PCW; el 2.10.3 fuerza el nick de la ficha en todas las partidas.

## Chat de la sala y jugadores sin ficha en los históricos (2026-11-13): desplegado el 2026-11-13

- **Qué es:** un mensaje largo ya no estira la sala de la partida, y en un torneo histórico se cargan jugadores que no están en la plataforma solo con el nombre, en la inscripción torneo-equipo ([`2026-11-13-chat-y-jugadores-historicos`](bitacora/2026-11-13-chat-y-jugadores-historicos/)).
- **Hecho:** en `main`: replanteo `113`, la API, la web, el manual y `/privacidad`; en un histórico, **Jugadores** también con el torneo en curso o terminado. 7 de 7 en la base local, 6 de integración de la API, y probado en local con la copia de producción (también en TORNEO TITAN). La `113` quedó aplicada en la base local.
- **Desplegado** (commit `35670aa6`): la `113` (antes `probar_113.sql` pasó 7 de 7 en producción y se deshizo), y la API y la web `35670aa6f63d` a las ~15:05 UTC ([guía](bitacora/2026-11-13-chat-y-jugadores-historicos/GUIA_IMPLEMENTACION.md)).
- **Falta:**
  1. Cargar los jugadores reales de TORNEO TITAN.
  2. Publicar el changelog 2.9.42 y las páginas de `terms/` (cambió la privacidad).

## Guardar el widget en la cuenta (2026-11-11): desplegado el 2026-11-11

- **Qué es:** botón **Guardar** en el personalizador del widget; la configuración queda en la cuenta y la URL de OBS queda fija (`/widget?id=…`). Las URLs de antes siguen igual: sus opciones ganan a lo guardado ([`2026-11-11-widget-guardar`](bitacora/2026-11-11-widget-guardar/)).
- **Hecho:** en el worktree de `main`: replanteo `112`, `PUT /api/v1/me/widget`, la web, `/privacidad` y el manual. 9 de 9 en la base local, 6 de integración y 596 unitarias de la API, 737 de la web, y de punta a punta en local. La `112` quedó aplicada en la base local.
- **Desplegado** (commit `f97a565a`): la `112` (antes `probar_112.sql` pasó 9 de 9 en producción y se deshizo), y la API y la web `f97a565a104e` a las 16:55 UTC. Comprobado en producción: la API sin período, el `401` al guardar sin sesión, la URL fija y una URL de antes ([guía](bitacora/2026-11-11-widget-guardar/GUIA_IMPLEMENTACION.md)).
- **Falta:**
  1. Probar el diálogo con una cuenta real: abrir, cambiar, **Guardar** y ver que OBS lo toma.
  2. Publicar el changelog 2.9.41 (junto con el 2.9.40 de la foto, si todavía no salió).

## Foto de perfil en el widget (2026-11-11): desplegado el 2026-11-11

- **Qué es:** la foto del perfil dentro del anillo de nivel en los seis diseños del widget, con el nivel en una pastilla abajo, y **Foto de perfil** en el personalizador para apagarla (`h=photo`); apagada, el nivel queda como antes ([`2026-11-11-widget-foto-de-perfil`](bitacora/2026-11-11-widget-foto-de-perfil/)).
- **Hecho:** en el worktree de `main`: replanteo `111` (`widget_player` devuelve `photo_url`), la API y la web. 6 de 6 en la base local, 5 de integración y 596 unitarias de la API, 733 de la web y capturas en el navegador. La `111` quedó aplicada en la base local.
- **Desplegado** (commit `1f586b80`): la `111` (antes `probar_111.sql` pasó 6 de 6 en producción y se deshizo), y la API y la web `1f586b80bdfa` a las 16:16 UTC. Comprobado en producción con la foto real de la ficha número 1, con la foto prendida y apagada ([guía](bitacora/2026-11-11-widget-foto-de-perfil/GUIA_IMPLEMENTACION.md)).
- **Falta:**
  1. Verlo en OBS de verdad.
  2. Publicar el changelog 2.9.40.

## Widget para streamers en `main` (2026-11-10): desplegado el 2026-11-11

- **Qué es:** el widget para OBS del prototipo de Kyan (`kyan/pruebas`, `d9c02ee0`), con datos reales ([`2026-11-10-widget-streamers-en-main`](bitacora/2026-11-10-widget-streamers-en-main/)):
  - la base: replanteo `110`, `widget_player`;
  - la API: `GET /api/v1/players/{id}/widget`;
  - la web: la página `/widget` y **Widget para stream** en Mi perfil › Cuenta, para cualquier jugador con perfil vinculado.
- **Hecho:** en el worktree de `main`. 11 de 11 en la base local, 4 de integración y 596 unitarias de la API, 728 de la web y recorrido en el navegador con datos de la base local. La `110` quedó aplicada en la base local.
- **Desplegado:**
  - la `110`, el 2026-11-10. Antes, `probar_110.sql` contra producción pasó 10 de 11 y se deshizo; la 9 quedó salteada porque hay una temporada activa;
  - la API y la web `a737d54e2c4f`, el 2026-11-11 a las 04:58 UTC.
  - `/widget` comprobado en producción con datos reales.
- **Falta:**
  1. Probarlo en OBS de verdad.
  2. Publicar el changelog 2.9.39.

## Caída del #1 en pleno mix (2026-11-10 20:38 UTC): sin causa confirmada

- **Qué pasó:** el juego del #1 se cerró de golpe durante el mix de dust2_ob (sala `86bc974b`, 15-10, a una ronda del final). El script de arranque lo volvió a lanzar a las 20:38:48; el contenedor no se reinició. La sala quedó cancelada ("El servidor se reinició durante la partida") y la partida `c3e2bdc7` guardada como interrumpida, sin sanciones.
- **Lo que se sabe:** el servidor iba a 100 tick sin lag hasta las 20:38:31; ningún log anota un error; la consola del panel solo guarda lo de después del reinicio, y el #1 no tiene Accelerator. Fue dentro de los 17 s siguientes a que se desconectara un jugador. Era el primer mix con `csstv_qol` 1.4.0 (`!voz`), que cambia a quién escucha cada jugador cuando queda uno solo vivo: es una sospecha, no algo confirmado. La `109` (aplicada a las 20:28) no cambia el formato del poll, y el servidor siguió consultando la base sin errores.
- **Propuesto, sin hacer:** Accelerator en el #1, #2 y #3 para tener el volcado de la próxima caída; si se repite con una desconexión, volver a `csstv_qol` 1.3.2.
- **Visto también:** a las 20:40, `PGRST003` (sin conexiones libres en el pool de PostgREST) en un poll del #1, justo cuando entraba el resultado y se armaba la sala siguiente.

## Esperar 1 min 30 s antes de pedir un reemplazo y baneos por horas (2026-11-10): desplegados

- **Qué es:** `!callreplace` solo deja elegir a un compañero desconectado hace al menos 90 s (replanteo `109`, [`2026-11-10-reemplazo-espera-minima`](bitacora/2026-11-10-reemplazo-espera-minima/)), y banear por unas horas, de 1 a 72, con **Como está** al cambiar un baneo ([`2026-11-10-baneo-por-horas`](bitacora/2026-11-10-baneo-por-horas/)).
- **Desplegado el 2026-11-10:** la `109` (20:28 UTC, 5 de 5 antes contra producción), y la API y la web `64b6ffab9855` (21:17 UTC, sin salas abiertas). Commits `a282dce6` y `64b6ffab` en `main`.
- **Falta:**
  1. Probar los baneos por horas en el navegador y ver un `!callreplace` real.
  2. Publicar los dos changelogs (2.9.37 y 2.9.38).
  3. Mejora posible: que `!callreplace` diga cuánto falta en vez de "No hay ningún compañero desconectado" (plugin nuevo).

## Con todos conectados, la sala no se cancela por el plazo de conexión (2026-11-10): desplegado el 2026-11-10

- **Qué es:** replanteo `108` y el texto de la cuenta en la sala ([`2026-11-10-mm-plazo-ready`](bitacora/2026-11-10-mm-plazo-ready/)). Si al vencer el plazo de conexión están todos en el servidor, tienen 3 minutos desde el último para el `!ready`; si no arranca, se cancela sin sanción.
- **Hecho:** 6 de 6 en la base local con rollback; web con 715 pruebas, typecheck y lint.
- **Desplegado el 2026-11-10:** la `108` en el VPS y la web `fab22c418a68`. Falta verlo en una sala real.

## El baneo saca al jugador del matchmaking (2026-11-10): desplegado

- **Qué es:** un baneo nuevo saca al baneado de la cola (con su grupo), cancela su sala si no empezó y, si está jugando, marca su abandono en el acto ([`2026-11-09-mm-baneo-saca-de-cola`](bitacora/2026-11-09-mm-baneo-saca-de-cola/)).
- **Hecho el 2026-11-10:** replanteo `107` en producción, probado antes en local y en producción (29 de 29).
- **Falta:** publicar la web para que salga el punto nuevo de los términos.

## Tope de 10 GB en los dos buckets de R2 (2026-11-10): desplegado

- **Qué es:** dos veces por día, el Worker de demos y el de clips revisan su bucket y, si pasa de 10 GB, borran lo más viejo hasta 9,5 GB ([`2026-11-10-r2-tope-10gb`](bitacora/2026-11-10-r2-tope-10gb/)). Demos y volcados (la partida queda vencida); de clips, solo los que ya están en Drive.
- **Hecho el 2026-11-10:** la `106` en producción, los dos Workers desplegados y el recorte de clips corrido a mano (de 16,1 GB a 9,50 GB, 269 clips que siguen en Drive).
- **Falta:** copiar el commit a `feat/frontend-fase-1` si se quiere (no es del matchmaking).

## Bloqueo blando y límite de cambios (2026-11-09): desplegado el 2026-11-10, integrado en `main`

- **Qué es:** replanteo `104`, API, web, manual y legales ([`2026-11-09-bloqueo-blando`](bitacora/2026-11-09-bloqueo-blando/)). El bloqueo de VIP pasa a ser una preferencia con un margen de 100 de ELO de armado, aviso solo al que bloqueó y 5 bloqueos nuevos en 7 días.
- **Hecho:** base 7 de 7 con rollback, API 596 pruebas, web 711; typecheck y lint en verde.
- **Desplegado el 2026-11-10:** la `104` en el VPS (03:16 UTC), API y web `17e2b2c8dcbf` desde la rama; integrada en `main` (merge `38ccae12`) y la web desplegada desde `main` (`38ccae12e3db`).
- **Falta:** probar Jugar › Bloqueo (cuenta VIP) y Administración › Matchmaking en el navegador. Para deshacer, primero la `105`.
- **Visto al desplegar (no es de este cambio):** una sala se canceló con todos conectados; se arregla en [`2026-11-10-mm-plazo-ready`](bitacora/2026-11-10-mm-plazo-ready/).

## Bajar el máximo del grupo desarma los grupos (2026-11-09): desplegado el 2026-11-10

- **Qué es:** replanteo `105` y el aviso en la web ([`2026-11-09-mm-grupo-maximo`](bitacora/2026-11-09-mm-grupo-maximo/)). Al bajar el tamaño máximo del grupo del matchmaking, los grupos más grandes se desarman (los de la cola salen; los de una sala, cuando termina).
- **Hecho:** la `105` aplicada en la base local, 5 de 5, inversa probada; web con 712 pruebas, lint y typecheck. Commit en `main` (`f6101285`).
- **Desplegado el 2026-11-10:** la `105` en el VPS (sin salas activas; el máximo estaba en 1 y no había grupos que desarmar; `mm_tick` corre bien) y la web `38ccae12e3db`. La base de la `105` copiada en `feat/frontend-fase-1` y `feat/mm-claim-en-sala`.

## Siembra sobre la llave (2026-11-09): desplegada el 2026-11-09

- **Qué es:** la pestaña **Siembra** de un torneo muestra el formato elegido, y los equipos se arrastran (o se tocan y se ponen) en su lugar de la llave. Suma **Vaciar** y **Completar huecos** (en orden o al azar). Solo web, sin cambios en la base ni en la API ([`2026-11-09-siembra-sobre-la-llave`](bitacora/2026-11-09-siembra-sobre-la-llave/)).
- **Hecho:** 709 pruebas de la web, typecheck y lint en verde, 18 de 18 en el navegador sobre `/demo/siembra` y probado por Daniel en la página real local, con la copia de producción (2026-11-09). Commit en `main` (solo web: no va a `feat/mm-claim-en-sala`).
- **Desplegada** el 2026-11-09 (20:45 UTC, sin mixes en curso): la web `f002fa643e02`. No se copió a `feat/frontend-fase-1`.

## Resultados que no entraban y ELO por partida (2026-11-09): desplegado y commiteado en `main`

- **Replanteo `97`** ([`2026-11-09-ingreso-sin-timeout`](bitacora/2026-11-09-ingreso-sin-timeout/)): **aplicado en producción** el 2026-11-09. `ingest_server_chunk` con 30 s y las medallas solo a la cola. El 8-16 de la sala `cb04b97c` (#2) entró y quedó vinculado a la sala.
- **Replanteo `98`** ([`2026-11-09-elo-minimo-15`](bitacora/2026-11-09-elo-minimo-15/)): probado en la base local (7 de 7) y **aplicado en producción** el 2026-11-09 (19:19 UTC), con `elo_recompute_all()`.
- **Replanteo `99`** ([`2026-11-09-resultado-tardio-mm`](bitacora/2026-11-09-resultado-tardio-mm/)): una sala que el plugin canceló porque el resultado no llegó en 5 minutos se cierra como terminada cuando el resultado entra (mismo servidor, menos de 24 h). Probado en local (6 de 6) y **aplicado en producción** el 2026-11-09 (19:49 UTC).
- **Replanteo `100`, API y web** ([`2026-11-09-elo-por-partida`](bitacora/2026-11-09-elo-por-partida/)): el ELO por partida (probabilidad por ELO visible, multiplicador por el rating del mix, tope de 30 y mínimo de 10, editables en Reglas del ELO). Probado en local (base 12 de 12, API 595, web 710). **Desplegado el 2026-11-09** (base con `elo_recompute_all()`, API `f002fa643e02-local11092053` y web `f002fa643e02-local11092054`). Pestaña probada por Daniel en producción el 2026-11-09.
- **Commit:** en `main` (`3574dcd5` y `d658a492`), y la base (`97` a `100`) copiada en `feat/frontend-fase-1` (`ca474742`) y `feat/mm-claim-en-sala` (`326bcbb0`), el 2026-11-09.
- **Numeración (Daniel, 2026-11-09):** las `98` y `99` que otra sesión había commiteado en esas ramas pasaron a ser la **`101`** (`mm_ficha_is_me`, ya aplicada en producción como `98`) y la **`102`** (`pcw_chat_de_equipo`, sin aplicar). Al llevarlas a `main`, van con esos números. **Ojo:** en el worktree de `feat/frontend-fase-1` hay un `100_mm_apagar_con_sala.sql` sin commitear que choca con la `100` de `main`: tiene que ser la `103`.

## Ajuste manual del armado del matchmaking (2026-11-09): desplegado el 2026-11-09

- **Hecho:** replanteo `96`: puntos por ficha (0 por defecto, ±300, vencen a los 30 días) que se suman al ELO de armado sin tocar el ELO ni el rating, puestos solo desde la base, con historial de un año ([`2026-11-09-ajuste-manual-armado`](bitacora/2026-11-09-ajuste-manual-armado/)). Probado en la base local (`probar_96.sh`, todo en verde, con la inversa) y la `96` aplicada ahí. Términos, privacidad y manual al día.
- **Desplegado el 2026-11-09 (13:58 UTC):** respaldo `20261109T135849Z`, `probar_96.sh` contra producción en verde, la `96` con `cmleague-mm` parado, y la web `bbe20fd2da5f` (rama local `deploy/web-96` sobre `8991457b`, solo los textos legales, porque `main` ya tiene los replanteos 88 a 94 sin desplegar). Commit `6663efba` en `main` y `a8026437` en `feat/mm-claim-en-sala`. Sin ajustes cargados.
- **Falta:**
  1. La copia en `feat/frontend-fase-1`, cuando termine la copia de los replanteos 88 a 94 que está a medio hacer ahí.
  2. Publicar los `terms/` estáticos (junto con los de los requerimientos anteriores).
  3. Sin changelog (decisión de Daniel).

## Autoaceptar VIP, comentarios en el perfil e insignia de verificado (2026-11-09): desplegado el 2026-11-09

- **Desplegado el 2026-11-09 (14:09-14:35 UTC)** desde `main` (`d06cc274`, desplegado como `e53f3e7b4a96`; copias `46524bbc` en `feat/frontend-fase-1` y `62666ff2` en `feat/mm-claim-en-sala`): sin salas, cola ni mixes en vivo; respaldo `20261109T141109Z` (también en R2); `cmleague-mm` parado; contra producción, `probar_88.sh` (con una PCW de prueba: producción no tenía ninguna), la prueba de la `89`, `probar_90_91.sh`, `probar_92.sh`, `probar_93.sh` y `probar_94.sh`, todas en verde y con la inversa igual a antes; 88 → 89 → 90 → 91 → 92 → 93 → 94 desde los archivos commiteados con `PGCLIENTENCODING=UTF8` (la `96` ya estaba); `notify pgrst, 'reload schema'`; la API (`/api/health` con `e53f3e7b4a96`), `cmleague-mm` prendido de nuevo y la web con `--sin-pruebas` (las 703 pasaron antes con `--maxWorkers=2`). La `88` no recalculó nada: no había PCW jugadas, así que el ELO de nadie cambió. **Falta** mirarlo con una sesión en producción y publicar el changelog.
Pedidos por Kyan. Bitácoras [`2026-11-09-autoaceptar-vip`](bitacora/2026-11-09-autoaceptar-vip/), [`2026-11-09-comentarios-perfil`](bitacora/2026-11-09-comentarios-perfil/) y [`2026-11-09-jugadores-verificados`](bitacora/2026-11-09-jugadores-verificados/).

- **Replanteos 89, 90 y 91.**
  - La 90 y la 91 se probaron en la base local con `probar_90_91.sh`.
  - La **89** se probó el 2026-11-09 en la base local de `main` (con todo hasta la 88): sin VIP no se prende, el VIP entra aceptado, con el VIP vencido no, y la inversa deja todo igual.
- **Orden de despliegue:**
  - La 90 va antes que la API nueva: la ficha del jugador lee `players.verified`, y sin la 90 el perfil falla.
  - La 91 va después de la 90.
  - La 89 se aplica sin salas y con `cmleague-mm` parado.
- **Ramas:** la 89 y `mm.ts` van también en `feat/frontend-fase-1` y `feat/mm-claim-en-sala`. Preguntar antes.
- ~~**Después:** el sello de verificado en listas~~: hecho el 2026-11-09 en la `94` (ver abajo), salvo el buscador de arriba.

## Ajustes de los comentarios del perfil y la insignia en las listas (2026-11-09): desplegado el 2026-11-09

- **Desplegado el 2026-11-09 (14:09-14:35 UTC)** desde `main` (`d06cc274`, desplegado como `e53f3e7b4a96`; copias `46524bbc` en `feat/frontend-fase-1` y `62666ff2` en `feat/mm-claim-en-sala`): sin salas, cola ni mixes en vivo; respaldo `20261109T141109Z` (también en R2); `cmleague-mm` parado; contra producción, `probar_88.sh` (con una PCW de prueba: producción no tenía ninguna), la prueba de la `89`, `probar_90_91.sh`, `probar_92.sh`, `probar_93.sh` y `probar_94.sh`, todas en verde y con la inversa igual a antes; 88 → 89 → 90 → 91 → 92 → 93 → 94 desde los archivos commiteados con `PGCLIENTENCODING=UTF8` (la `96` ya estaba); `notify pgrst, 'reload schema'`; la API (`/api/health` con `e53f3e7b4a96`), `cmleague-mm` prendido de nuevo y la web con `--sin-pruebas` (las 703 pasaron antes con `--maxWorkers=2`). La `88` no recalculó nada: no había PCW jugadas, así que el ELO de nadie cambió. **Falta** mirarlo con una sesión en producción y publicar el changelog.
- **Qué es:** los puntos 1 a 6 de backend de la lista de Kyan, con su web ([`2026-11-09-perfil-social-ajustes`](bitacora/2026-11-09-perfil-social-ajustes/)):
  - las palabras bloqueadas en los comentarios, palabra por palabra;
  - denunciar un comentario, y la pestaña Comentarios en Administración › Baneos;
  - los baneados y los bloqueados por el dueño no comentan ni votan;
  - la insignia en el ranking, Jugadores (con el filtro Verificados), los amigos, el grupo y la sala;
  - los tipos de la base regenerados.
- **Hecho:**
  - **Base:** replanteo `94`, 7 bloques y la inversa.
  - **API:** 582 pruebas unitarias y 10 escenarios contra la API local.
  - **Web:** pruebas, lint y typecheck en verde.
  - **En el navegador:** 7 de 7.
  - La `94` quedó aplicada en la base local, después de la 89 a la 93.
- **Falta:**
  1. Commit, en la misma tanda que lo de Kyan y lo de PCW. Decidir qué va a `feat/mm-claim-en-sala`: la `94` necesita la `91`.
  2. Desplegar en orden **88 → 89 → 90 → 91 → 92 → 93 → 94** ([guía](bitacora/2026-11-09-perfil-social-ajustes/GUIA_IMPLEMENTACION.md)).
  3. El sello en el buscador de arriba y en las listas de equipos, torneos y PCW.

## Servidores nuevos #2 y #3 (2026-11-08): armados, falta darlos de alta

- **Hecho el 2026-11-08** ([`2026-11-08-servidores-nuevos`](bitacora/2026-11-08-servidores-nuevos/)):
  - #2 (`cd1be322`, `190.104.34.3:27030`) y #3 (`16c850ff`, `:27031`) recibieron la configuración del #1: MetaMod, SourceMod, Stripper, plugins, cfg y 17 mapas.
  - Se verificó byte a byte y se reiniciaron vacíos. Cargan SourceMod sin errores nuevos.
  - Tienen el reporter con `csstv_send "0"`, `csstv_mm "0"` y `csstv_claim "0"`, sin token y con el HUD apagado.
- **Falta:**
  1. **Pedirle a MVZG** que saque `-nohltv` de la línea de arranque de los dos (sin eso no hay SourceTV ni demos) y que pase `TICKRATE` a 100 (hoy 64; para nosotros es de solo lectura).
  2. **Daniel o Kyan, en Administración › Servidores:** dar de alta "Server CM League #2" y "#3" (tag `srv2` y `srv3`, `tv_port` `27066` y `27067`) y pasarle a Claude el token y el HUD de cada uno, o ponerlos en el `.env`. Con eso se completa el cfg y se prenden `csstv_send`, `csstv_mm` y `csstv_claim`, como en el #1.
  3. Pasar la fila de flow (`cedf12a8-…`) a histórico, fuera del matchmaking. Lo mismo con el de retake cuando se dé de baja.
  4. **Worker `v34frag-demos`:** sumar `PTERO_KEY_cd1be322` y `PTERO_KEY_16c850ff` (la misma key que `157703b5`) y borrar `PTERO_KEY_f337a7d9` (flow).
  5. Hacer un mix de prueba en cada uno antes de abrirlos al matchmaking.

## La página de PCW de verdad, con ofertas, y lo nuevo de Jugar (2026-11-08): desplegado el 2026-11-09

- **Desplegado el 2026-11-09 (14:09-14:35 UTC)** desde `main` (`d06cc274`, desplegado como `e53f3e7b4a96`; copias `46524bbc` en `feat/frontend-fase-1` y `62666ff2` en `feat/mm-claim-en-sala`): sin salas, cola ni mixes en vivo; respaldo `20261109T141109Z` (también en R2); `cmleague-mm` parado; contra producción, `probar_88.sh` (con una PCW de prueba: producción no tenía ninguna), la prueba de la `89`, `probar_90_91.sh`, `probar_92.sh`, `probar_93.sh` y `probar_94.sh`, todas en verde y con la inversa igual a antes; 88 → 89 → 90 → 91 → 92 → 93 → 94 desde los archivos commiteados con `PGCLIENTENCODING=UTF8` (la `96` ya estaba); `notify pgrst, 'reload schema'`; la API (`/api/health` con `e53f3e7b4a96`), `cmleague-mm` prendido de nuevo y la web con `--sin-pruebas` (las 703 pasaron antes con `--maxWorkers=2`). La `88` no recalculó nada: no había PCW jugadas, así que el ELO de nadie cambió. **Falta** mirarlo con una sesión en producción y publicar el changelog.
- **Qué es:** el prototipo de Kyan ([`2026-11-08-pcw-demo`](bitacora/2026-11-08-pcw-demo/)) pasado a `/pcw` contra la API, con el backend que le faltaba:
  - ofertas (`pcw_offers`): el que publicó elige una y se crea la partida;
  - publicar solo con VIP;
  - como equipo sin roster;
  - mapas fijos sin veto;
  - la sala real;
  - los avisos `pcw_offer*`.
  En Jugar: el chat del grupo, la denuncia desde ese chat, el menú del nombre y la partida encontrada en cualquier página. Diseño: https://claude.ai/artifact/TyjvGnDfauLS9L4AiZxLaL
- **Hecho:**
  - **Base:** replanteos `88` (de Kyan), `92` y `93` (eran la `89` y la `90`; se renumeraron el 2026-11-09 porque Kyan ya usó esos números), con sus inversas. Las pruebas pasan en la base local (7, 12 y 6 bloques) y las tres quedaron aplicadas ahí.
  - **API:** 569 pruebas unitarias en verde. En integración pasan las de PCW, torneos, notificaciones y VIP; las 10 que fallan en la suite completa fallan igual en `main` limpio.
  - **Web:** 698 pruebas, lint y build en verde.
  - **En el navegador:** se recorrió el flujo completo con dos cuentas, de publicar a la sala con el veto.
  - **Manual, términos y privacidad** al día.
- **Dónde:** worktree `v34frag-mainwt` (`main`), sin commit. El código de Kyan se trajo sin el widget para streamers.
- **Falta:**
  1. El commit en `main`. Lo del matchmaking va también en las otras ramas:
     - la `93` y `mm.ts`, en `feat/mm-claim-en-sala`;
     - la web de `features/matchmaking/`, en `feat/frontend-fase-1`.
  2. Desplegar, siguiendo [la guía](bitacora/2026-11-08-pcw-real/GUIA_IMPLEMENTACION.md):
     - la `88` recalcula el ELO de quienes jugaron PCW: avisar antes en el Discord y aplicarla sin un mix terminando;
     - después, la `89`, la `90` y la `91` de Kyan, la `92`, la `93`, la API y la web.
  3. Mirarlo en producción con dos cuentas y publicar el `CHANGELOG_DISCORD.txt` (2.9.27).
  4. **Ideas de Kyan sin backend todavía** (siguen en `/demo/pcw`):
     - aviso en Discord al publicar;
     - desafío directo;
     - otra hora en una práctica ya armada;
     - avisos a medida;
     - confiabilidad;
     - suplentes;
     - recordatorio con Conectar;
     - avisos de PCW por mensaje directo de Discord.
- **Bitácora:** [`2026-11-08-pcw-real`](bitacora/2026-11-08-pcw-real/)

## Jugadas en un solo aviso, la sección Juega del inicio y equipos más parejos (2026-11-07): desplegado el 2026-11-07

- **Hecho:** replanteo `83`, la API y la web ([`2026-11-07-jugadas-landing-emparejamiento`](bitacora/2026-11-07-jugadas-landing-emparejamiento/)). Probado en la base local (8 comprobaciones y la inversa), la API (555 pruebas) y la web (641 pruebas). La `83` quedó aplicada en la base local. Diseño: https://claude.ai/artifact/LsFJh5Q1zPyTFqVpoJSvii
- **Desplegado el 2026-11-07 (19:03-19:17 UTC)** desde `main` (`4480fbc4`; copia `0da727e7` en `feat/frontend-fase-1` y la base en `feat/mm-claim-en-sala`, `4d9deabe`): respaldo `20261107T190306Z`, `probar_83.sh` contra producción en verde, la `83` y los nombres públicos en la base del VPS (armado en 400, 200 y 3), y la API y la web `4480fbc4cd92`.
- **Falta:**
  1. Mirarlo en el navegador: el inicio, la campana con la próxima partida que tenga jugadas y Administración › Servidores.
  2. Publicar el `CHANGELOG_DISCORD.txt` (2.9.23).
  3. Ver en las próximas partidas del matchmaking si los equipos quedan más parejos.
- **Aparte:** `web/backend/test/integration/hud.test.ts` falla contra la copia de producción (elige el puerto 27501, que usa el #2). No es de este cambio.

## Amigos con solicitudes, visitas al perfil y Quiénes somos (2026-11-07): desplegado el 2026-11-08

- **Hecho:** replanteos `85`, `86` y `87`, la API y la web. Diseños: https://claude.ai/artifact/LYtK8cKdjTrbxb7vibSgLm (amigos) y https://claude.ai/artifact/JMxKj64gm6q5Tvjd5zWPLy (Equipo y visitas).
  - [`2026-11-07-amigos-con-solicitudes`](bitacora/2026-11-07-amigos-con-solicitudes/): solicitudes de amistad con aviso, Aceptar / Rechazar (en silencio) y el botón del perfil.
  - [`2026-11-07-visitas-al-perfil`](bitacora/2026-11-07-visitas-al-perfil/): cuántos visitaron tu perfil; con VIP, quiénes, y navegar sin dejar rastro (15 por semana).
  - [`2026-11-07-pagina-equipo`](bitacora/2026-11-07-pagina-equipo/): la página **Quiénes somos** (`/equipo`) con admins, moderadores y los VIP (sin los admins), y ocultarse de la lista.
- **Desplegado el 2026-11-08 (05:47-06:00 UTC)** desde `main` (`8991457b`; copia `8428d9e5` en `feat/frontend-fase-1` y la base y la API de la `85` en `feat/mm-claim-en-sala`, `9a33cd81`): respaldo `20261108T054752Z`, `cmleague-mm` parado, las tres `probar_8x.sh` en verde contra producción, las tres migraciones, API y web `8991457b20f8`, `cmleague-mm` prendido. Quedaron 31 solicitudes pendientes y 9 amistades. La web, con `--sin-pruebas` después de pasar las 667 con dos procesos (detalle en la guía de amigos).
- **Falta:**
  1. Mirarlo en `https://cmleague.lat` con una cuenta real.
  2. Publicar los tres `CHANGELOG_DISCORD.txt` (2.9.26) y los términos estáticos (`terms/`).
  3. ~~Push de `main`~~ Hecho el 2026-12-03. Falta el de `feat/frontend-fase-1` y `feat/mm-claim-en-sala`.
- **Visto al probar, sin tocar:** en la base de producción (y en la copia local) `notify_due` se puede ejecutar como `anon` y `authenticated`, y `anon` tiene permiso de `select` sobre `player_ips`. Por eso fallan `notify-due.test.ts` e `ips.test.ts`. Parece haber quedado de la mudanza al VPS (los `revoke` de las migraciones no están). Hay que revisarlo con Daniel.

## El nivel con el anillo de 10 segmentos (2026-11-07): desplegado el 2026-11-08

- **Hecho:** `LevelBadge` con el anillo y el color por tramo, y la barra de `EloMeter` ([`2026-11-07-niveles-con-anillo`](bitacora/2026-11-07-niveles-con-anillo/)). Commit `570f8163` en `main` (copia `abc6906b`), con la web `8991457b20f8`. El arreglo del diálogo de borrar torneo (el nombre con mayúsculas no activaba **Borrar**) salió en la misma web, en su propio commit (`f2a4149c`).
- **Falta:** publicar el `CHANGELOG_DISCORD.txt` (2.9.25).

## El moderador crea torneos y el premio con monto y divisa (2026-11-07): desplegado el 2026-11-07

- **Hecho:** replanteo `84`, la API y la web ([`2026-11-07-moderador-crea-torneos-y-divisa`](bitacora/2026-11-07-moderador-crea-torneos-y-divisa/)), en la copia de `main` (`v34frag-mainwt`). Lo que crea un moderador (normal o histórico) queda pendiente y lo aprueba solo un admin; el premio con monto, divisa y detalle. Probado en la base local (12 bloques y la inversa), la API y la web; no en el navegador. Manual y términos al día. La `84` quedó aplicada en la base local.
- **Desplegado el 2026-11-07 (19:25-19:48 UTC)** desde `main` (`2e298676`, copia `0c3577c4` en `feat/frontend-fase-1`): respaldo `20261107T192554Z`, `probar_84.sh` en verde, la `84` en la base del VPS, API y web `2e29867643a6`. La web, con `--sin-pruebas` después de pasar las 656 con dos procesos (detalle en la guía). Al aplicar migraciones desde Windows, usar `PGCLIENTENCODING=UTF8`.
- **Falta:**
  1. Publicar el `CHANGELOG_DISCORD.txt` (2.9.24) y los términos estáticos (`terms/terminos.html`; los de la web ya están).

## Torneos históricos, aprobación de organizadores y fase de testing (2026-11-06): desplegado el 2026-11-07

- **Hecho:** replanteo `80`, la API y la web ([`2026-11-06-torneos-historicos-y-testing`](bitacora/2026-11-06-torneos-historicos-y-testing/)). Probado en la base local (todas las pruebas SQL y la inversa), la API (548 pruebas; de integración pasan todas las de torneos) y la web (636 pruebas), y recorrido en el navegador con admin, moderador, organizador y jugador. Manual (3 páginas nuevas y 2 actualizadas), términos y privacidad al día. La `80` quedó aplicada en la base local de pruebas. Diseño: https://claude.ai/artifact/2iA9sTaDhZrd2LUG3N3dsu
- **Desplegado el 2026-11-07 (17:16-17:21 UTC)** desde `main` (`b79c62b6`, copia `072bf468` en `feat/frontend-fase-1`): respaldo `20261107T171646Z`, `probar_80.sh` contra producción en verde, la `80` en la base del VPS, API y web `b79c62b67d88`.
- **Falta:**
  1. Publicar el `CHANGELOG_DISCORD.txt` (2.9.22) y los términos estáticos (`terms/*.html`; los de la web ya están en producción).
  2. Opcional: el filtro Históricos en Administración › Equipos, que quedó fuera (los equipos históricos se corrigen desde las inscripciones del torneo).
- **Después:** [`2026-11-06-vista-previa-llave`](bitacora/2026-11-06-vista-previa-llave/) (planeado, pendiente de aprobación; replanteo `81`).

## Clips destacados en el perfil y rechazar un clip (2026-11-05): desplegado el 2026-11-06

- **Hecho:** replanteo `76`, Mi perfil › Clips (automático o elegidos; 3, 10 con VIP), la pestaña Clips de la ficha, y en Administración › Clips: **Rechazar clip**, el filtro Rechazados con **Recuperar** y los topes en Reglas ([`2026-11-04-clips-destacados-perfil`](bitacora/2026-11-04-clips-destacados-perfil/)). Probado en la base local (31 comprobaciones y la inversa), la API (543 pruebas) y la web (621 pruebas). La `76` quedó aplicada en la base local. Diseño: https://claude.ai/artifact/JtGZqvaTqnKzmSRxy7bgjA
- **Commiteado** en `feat/frontend-fase-1` el 2026-11-05 (no va en `feat/mm-claim-en-sala`: no es del matchmaking), sin los reemplazos.
- **Desplegado el 2026-11-06 (13:04-13:20 UTC)** desde `main` (`73d0e92e`), sin salas ni mixes en curso (la cola vacía; el #1 sin jugadores): la `76` en la base del VPS (antes, `probar_76.sh` contra producción: 31 comprobaciones y la inversa), la API y la web `73d0e92edcb8`.
- **Falta:** mirarlo con datos reales en el navegador y publicar el `CHANGELOG_DISCORD.txt` (2.9.17) y los términos.

## Reemplazos en el matchmaking (2026-11-05): desplegado el 2026-11-06, con el interruptor apagado

- **Hecho:** replanteo `75`, rutas `/api/v1/mm/replace/{token}`, aviso en Discord desde el worker del matchmaking, página `/mm/reemplazo/<token>`, bloque **Reemplazos** en Administración › Matchmaking y reporter **2.10.0** con `!callreplace` ([`2026-11-04-mm-reemplazos`](bitacora/2026-11-04-mm-reemplazos/)). Probado en la base local (44 comprobaciones, la inversa y los dos clics a la vez), la API (531 pruebas), la web (614 pruebas) y el plugin con bots en el servidor local (26 de 26, `e2e_bots_75.sh`). La `75` quedó aplicada en la base local.
- **Falta:**
  1. Con jugadores de verdad, en el primer mix con **Reemplazos** encendido: el menú y el voto de `!callreplace`, el bloqueo de `jointeam` y el `!gg` con un abandono cubierto (con bots no se puede).
  2. Encender **Reemplazos** en Administración › Matchmaking cuando el #1 haya cambiado de mapa (carga la 2.10.0), y probarlo en un mix.
  3. Publicar el `CHANGELOG_DISCORD.txt` (2.9.16) y los términos actualizados.
- **Commiteado** en `feat/frontend-fase-1` (`7c889be5`) y, sin la web ni el plugin, en `feat/mm-claim-en-sala` (`5592b98a`; esa rama sigue en el reporter 2.9.1).
- **Desplegado el 2026-11-06 (13:04-13:20 UTC)** desde `main` (`73d0e92e`), sin salas ni mixes en curso (la cola vacía; el #1 sin jugadores): la `75` en la base del VPS (antes, `probar_75.sh` contra producción con `cmleague-mm` parado: 44 comprobaciones y la inversa), las variables de Discord y `FRONTEND_URL` en `/etc/cmleague/season.env` (respaldo `season.env.bak-20261106`), la API con el worker y la web `73d0e92edcb8`, y el reporter 2.10.0 por la API de cada panel, comparado byte a byte: #1 genérico, #2 flow licenciado y #3 genérico en `disabled/`. La 2.9.3 quedó en `plugins/disabled/csstv_reporter_2.9.3.smx` en los tres (`pruebas/subir_2_10_0.py`). Entra en el próximo cambio de mapa.

## Supabase en el VPS (2026-11-03): hecho; faltan pruebas y el relay del HUD

- **Desde el 2026-11-03 a las 20:50 UTC, la base de producción está en el VPS** (`deploy/supabase/`, `https://db.cmleague.lat`).
  - La web estuvo caída 2 min 41 s.
  - La copia es idéntica a la nube, fila a fila.
  - Ya la usan la API, el socket, los timers, el relay del HUD, flow (#2), el #3 y el Worker de demos.
  - La nube (`wmzfwsizashpszxlvpeb`) queda sin uso, como vuelta atrás hasta el 2026-12-03: no escribirle.
  - Detalle en [`2026-11-03-supabase-en-vps`](bitacora/2026-11-03-supabase-en-vps/).
- **#1 MVZG en producción** (21:10 UTC):
  - Fila nueva `96bb5060` "Server CM League #1", con el id de su build licenciado; la vieja `7b01c85b` quedó como "flow (histórico)".
  - Su cfg ya tiene la URL, la clave y el token de producción.
  - **Con matchmaking** (`csstv_mm "1"`, `mm_enabled = true`). Toma salas cuando cargue el cfg.
  - Reiniciado: consulta la base nueva cada 5 s (2.9.2).
- **Falta:**
  - ~~**R2:** comprobar el respaldo automático del 2026-11-04~~: llegó a `cmleague-respaldos` a las 09:01 UTC, según el log del VPS. El bucket está en la cuenta de agusb06.
  - **Publicar la privacidad actualizada** en el próximo despliegue de la web (no hace falta para la base).
  - **Sin relación con el corte:**
    - Dar de alta a los streamers en producción (Administración): hay 0.
- **Matchmaking en el #1, primeros intentos (2026-11-03, los dos cancelados):**
  - **`de_nuke_old_blue` no está en el #1** y sí en el pool del 5v5: la sala se cancela con "El servidor no tiene el mapa". Subir el mapa o sacarlo del pool.
  - **Sala de `de_inferno`:** el último jugador entró a las 22:45:47, 11 s antes del plazo de conexión (5 min), porque varios tuvieron que hacer `!claim` dentro del servidor. `mm_tick` la canceló a las 22:46:00 con los 10 conectados. Revisar si el plazo debe seguir contando con todos adentro, y que el `!claim` se pueda hacer antes de entrar a la cola.
- **Primer mix completo en la base nueva (2026-11-03):** guardado y con su demo en R2, tras corregir el `panel_server_id` de flow. ~~El #1 no tiene `panel_server_id`: sus demos no se suben.~~ Arreglado el 2026-11-03: ver "Demos del #1" en el punto 1.44.
- **Ajustar Kong sin partidas en curso** (usa ~240 MB; Daniel lo deja para después).
- **flow (#2):** `csstv_claim "1"` en su cfg desde el 2026-11-03; se carga en el próximo cambio de mapa.
- **flow (#2) sin matchmaking desde el 2026-11-03 (21:25 UTC, Daniel):** `csstv_mm "0"` en su cfg y por consola, y `mm_enabled = false`. Se juega mix normal. Esa tarde tuvo `csstv_mm "1"` un rato.

## Medallas configurables (2026-11-04): desplegado, falta el cierre de la BETA

- **Hecho y probado en local** (Daniel, 2026-11-05, "sigue el plan"); el 2026-11-06 pasó a la rama `feat/medallas` (sale de `main`, worktree `v34frag-medallas`), solo con las medallas: replanteo **`79`** (era la `78`, que ya es del matchmaking), API, motor `pnpm medals:tick`, `<Medal>` con los SVG de Kyan, Administración › Medallas y la pestaña Logros. Ensayado sobre una copia de producción del 2026-11-06 ([guía](bitacora/2026-11-04-medallas-configurables/GUIA_IMPLEMENTACION.md)).
- **Reglas del 2026-11-06 (Daniel):** el progreso de las bloqueadas solo lo ve el dueño de la ficha (y el admin); las stats de la BETA no cuentan (todo desde la temporada 2; Fundador y Pionero salen de la BETA, pero llegan al abrirse la temporada 2); el podio y el top de la BETA sí se dan al cerrarla; sin el aviso "Cuenta desde el 2026-10-29".
- **Urgente: la BETA de producción cierra el 2026-11-09 a las 09:00 UTC** (en la base; los documentos decían 2026-12-03). El despliegue tiene que estar antes.
- **Desplegado el 2026-11-06 (18:53-19:00 UTC)** desde `main` (`1b4d517c`): respaldo `20261106T185310Z`, la `79` y las definiciones en la base del VPS, API y web `1b4d517c2de7` y `cmleague-medals.timer`.
- **2026-11-06 (Daniel):** el ranking de jugadores ya no muestra "(sin diseño propio)" junto a la medalla del Top 20 (`8469ee86`, web `8469ee8631e6` desplegada desde `main`). En Administración › Temporadas el selector de tramos lo sigue diciendo.
- **Cierre de la BETA (2026-11-09 09:00 UTC), comprobado:** el podio y el top con medalla y 120 Fundador. Pionero no le llegó a nadie (la partida más vieja era de un torneo histórico): se arregló con el replanteo `95` y se dio a 9 jugadores del primer mix, sin NOTIONSPAPU (baneado) ([`2026-11-09-pionero-primer-mix`](bitacora/2026-11-09-pionero-primer-mix/)).
- **Falta:**
  1. Publicar el `CHANGELOG_DISCORD.txt` de las medallas y el de [`2026-11-09-pionero-primer-mix`](bitacora/2026-11-09-pionero-primer-mix/) (2.9.29).
  2. Más adelante: `@fontsource/montserrat` (lo instala Daniel; hasta entonces, Arial).
  3. Con Kyan: diseño del Top 20 (hoy, el círculo del Top 10 en bronce), si en tamaño chico va la versión plana (pregunta 4) y que `brillo_solo_marco` sea la versión final; revisar las respuestas de Daniel a las preguntas del plan (abierta: la 8, "más mejorado").
  4. `badges/`, las misiones semanales y las insignias VIP siguen sin commit en `v34frag-main` (`feat-missions-badges`): no salen con las medallas.

## La sala en el link de reemplazo, el detalle como sala y el ELO del abandono (2026-11-06): desplegado

- **Hecho y probado en local:** replanteo `78`, la ruta `/api/v1/mm/games/{id}/room`, la sala en el link de reemplazo y en el detalle de la partida, y los topes del ELO del abandono en Administración › Matchmaking ([`2026-11-06-reemplazo-sala-y-abandono`](bitacora/2026-11-06-reemplazo-sala-y-abandono/)). Base: 12 comprobaciones y la inversa; API: 547 pruebas; web: 631. Diseño: https://claude.ai/artifact/Ndp1drqtYpRVGVcohLewjU
- **Desplegado el 2026-11-06 (14:56-15:02 UTC)** desde `main` (`8670768b`), sin salas, cola ni mixes en vivo, después del respaldo `20261106T145627Z` (también en R2): la `78` en la base del VPS (antes, `probar_78.sh` contra producción con `cmleague-mm` parado: 12 comprobaciones y la inversa), y la API y la web `8670768b56ef`. Topes: 10 a 15 si ganan, 15 a 20 si pierden.
- **Falta:** mirarlo en el navegador (el link con un reemplazo abierto, la sala del reemplazo y el detalle de una partida) y publicar el `CHANGELOG_DISCORD.txt` (2.9.19) y los términos.

## Irse en la última ronda no es abandono (2026-11-06): desplegado

- **Hecho y probado en local** (Daniel, 2026-11-06): replanteo `77`. En el matchmaking, quien sigue desconectado al terminar pero le faltó como mucho la última ronda ya no queda como abandono: sin sanción y con ELO normal. Manual y términos actualizados ([`2026-11-06-abandono-ultima-ronda`](bitacora/2026-11-06-abandono-ultima-ronda/)). Commiteado en `main` y en `feat/frontend-fase-1`; la base, también en `feat/mm-claim-en-sala`.
- **Desplegado el 2026-11-06 (14:56-15:02 UTC)** desde `main` (`8670768b`), sin salas, cola ni mixes en vivo, después del respaldo `20261106T145627Z` (también en R2): la `77` en la base del VPS (antes, `probar_77.sh` contra producción: 5 de 5 y la inversa) y la web `8670768b56ef`, en la misma tanda que la `78`.
- **Falta:** publicar el changelog.
- Los dos casos del 2026-11-04 (mew y musul) quedan como están (Daniel).

## Recuperar la contraseña y acciones de cuenta (desplegado el 2026-11-04): falta unificar la rama de la API

- **En producción:** recuperar la contraseña, las acciones de cuenta en Administración › Usuarios y la confirmación del correo encendida (`sudo sb confirmar-correo [on|off]`). Probado de punta a punta con cuentas temporales ([`2026-11-03-admin-cuentas-usuarios`](bitacora/2026-11-03-admin-cuentas-usuarios/), [`2026-11-03-recuperar-contrasena`](bitacora/2026-11-03-recuperar-contrasena/)).
- **Falta:**
  - ~~Unificar la rama de la API~~: hecho el 2026-11-04. La API `15a357169528` sale de `feat/frontend-fase-1`, con el manual y sin el anticheat ([`2026-11-04-rama-igual-a-produccion`](bitacora/2026-11-04-rama-igual-a-produccion/GUIA_IMPLEMENTACION.md)). No hace falta volver a usar `deploy/api-produccion`.
  - Publicar `terms/privacidad.html` y el `CHANGELOG_DISCORD.txt` de los dos requerimientos.
  - En la documentación de recuperar la contraseña: "Qué cambia para cada rol" y "Términos y privacidad".

## La rama del frontend igual a producción (2026-11-04): hecho

- **Hecho:** `feat/frontend-fase-1` tiene el manual en la API, el reporter 2.9.3 y los plugins que corren en los servidores, con sus binarios exactos ([`2026-11-04-rama-igual-a-produccion`](bitacora/2026-11-04-rama-igual-a-produccion/)). API `15a357169528` desplegada desde la rama y merge en `main`. A los servidores no se les subió nada.
- **Revisado el 2026-11-04:** reporter 2.9.3 en el #1 (genérico, no licenciado) y en el #2 (licenciado); en el #3 está en `disabled/`. Los puntos viejos que dicen 2.7.3 o 2.9.2 quedan como historia.
- **Falta:**
  1. Abrir `/help` con una sesión iniciada.
  2. `feat/mm-claim-en-sala` sigue con el reporter 2.9.1: el cambio a la 2.9.3 no es del matchmaking y no se llevó ahí.
- **Excepción decidida por Daniel (2026-11-04):** el `live.cfg` del #3 queda con `mp_friendlyfire 1` y `mp_flashlight 1`. El #1 y el #2 tienen `0`, y el repo copia a esos dos.
- **Accelerator en el #3:** se retiró el 2026-10-15 ([guía](bitacora/2026-10-14-crash-servidor-accelerator/GUIA_IMPLEMENTACION.md)), pero el 2026-11-04 sus archivos están otra vez en `extensions/` y `gamedata/` (visto por SFTP), con una copia en `accelerator_retirado/`. Falta confirmar con `sm exts list` que cargue. Ese día la API del panel del #3 daba `DaemonConnectionException` y el SFTP funcionaba.

## Corte a la base de producción (2026-11-03): base hecha, falta el VPS

- **Hecho el 2026-11-03 (Kyan, con Claude):** producción tiene los replanteos `01` a `69`, con respaldo previo (`C:\Users\Agus\Documents\respaldos_cmleague\prod_antes_corte_20261103.dump`) y el ELO idéntico antes y después. Antes del `04` hubo que sacar el CR de 71 funciones que se habían cargado desde Windows. Detalle en [`2026-11-03-corte-produccion/GUIA_IMPLEMENTACION.md`](bitacora/2026-11-03-corte-produccion/GUIA_IMPLEMENTACION.md) (el `PLAN.md` está en `feat/frontend-fase-1`).
- **La web vieja ya no funciona** con esta base. Daniel ya pasó el VPS a producción: desde las 17:3x UTC la API llama a la base de producción.
- **Después del corte, el 2026-11-03:**
  - Limpieza en producción: 34 fichas sin SteamID, sin partidas y sin cuenta, y 10 equipos sin jugadores ([`2026-11-03-limpieza-fichas-equipos`](bitacora/2026-11-03-limpieza-fichas-equipos/)).
  - Replanteo `70`, aplicado en staging y en producción: disolver y moderar equipos fallaba con "Algo salió mal" porque el `56` y el `58` le habían sacado la categoría a `team_staff_action` ([`2026-11-03-aviso-staff-equipos`](bitacora/2026-11-03-aviso-staff-equipos/)). Falta probarlo desde la web.
- **Falta:**
  - Comprobar con Daniel que los tres `.env` del VPS (`api`, `season` y `demos`) y `MM_LISTEN_URL` apunten a producción.
  - Configuración copiada de staging.
  - Temporada BETA.
  - Auth de producción.
  - Servidores: **#1 MVZG** a producción; **#2 flow** y **#3 `aurav34`** con el reporter nuevo.
  - Verificar la ingesta de flow, el Worker de demos y el render de clips.
- **Staging está más abierto que producción:** `anon` y `authenticated` pueden ejecutar 12 funciones internas (19 permisos) (`csstv_ingest`, `csstv_auth`, `create_server_token`, `rotate_server_token`…). En producción solo las ejecuta `service_role`. Hay que cerrarlas en staging.

## Orden de trabajo (decidido por Daniel el 2026-10-15)

**Primero todo lo de la web** (base del replanteo, backend, frontend nuevo y plan del VPS). **Los plugins quedan para el final.**

Lo que está pendiente del lado del plugin, congelado hasta entonces:
- **Plugin 2.0.0 (`!match` y `!status`):** hecho y probado con bots. **Subido el 2026-10-17 dentro de la 2.1.0** (punto 1.7); `!match` funciona recién con el corte.
  - Faltan las pruebas manuales con jugadores reales ([`PRUEBAS_MANUALES.md`](bitacora/2026-10-15-match-y-status/PRUEBAS_MANUALES.md)), que además conviene hacer con la web nueva avanzada.
  - Falta el despliegue en el servidor real y en RBK (punto 1.5).
- **Excepción:** `csstv_allchat` (chat para vivos y muertos) se hizo y se subió el 2026-10-16, a pedido de Daniel, como plugin aparte (punto 1.0).
- **Excepción:** mixes en vivo y mixes interrumpidos (plugin **2.1.0**), pedido por Daniel el 2026-10-17 para el plugin y la web vieja. Hecho, probado en local y **desplegado el 2026-10-17** en la base, la web, el servidor real y RBK (punto 1.7).
- **Excepción:** `!sell` (`csstv_sell` 1.0.0), pedido del PO, empezado por Daniel el 2026-10-19 como plugin aparte. Hecho, probado con bots y **subido a los dos servidores el 2026-10-19**; falta el menú con un jugador (punto 1.8).
- **Excepción:** `!whois` (reporter **2.3.0**), pedido por Daniel el 2026-10-19: nicks que usó un jugador en las partidas y su perfil en la web, para admins y moderadores. Implementado sin probar y **desplegado el 2026-10-20** en la base, el servidor real y RBK (punto 1.10). El menú cuando hay varias coincidencias (reporter **2.3.1**) se implementó sin probar y se **desplegó el 2026-10-20** en la base y los dos servidores (punto 1.11).
- **Excepción:** `!calladmin` con Discord y rol de moderador (`csstv_calladmin` 1.0.0), pedido por Daniel el 2026-10-19 como plugin aparte. Aprobado, hecho, probado con bots y **subido a los dos servidores el 2026-10-19**, todavía sin moderadores (punto 1.9). El webhook y el ID del rol `@MOD` están en el `.env` (`DISCORD_CALLADMIN_WEBHOOK`, `DISCORD_MOD_ROLE_ID`).
- **Excepción:** consejos de comandos en el chat cada 3 minutos y el Discord al terminar la partida (reporter **2.4.0**), pedido por Daniel el 2026-10-20. Aprobado, hecho, probado con bots y **desplegado el 2026-10-20** en los dos servidores (punto 1.12).
- **Excepción:** clips automáticos (reporter **2.5.0**), pedido por Daniel el 2026-10-23 para que los clips se vayan juntando antes de la web nueva. Aprobado, hecho, probado con bots y **desplegado el 2026-10-23** en la base y los dos servidores (punto 1.16).
- **Excepción:** contraseña del servidor con `!pw`, `!npw` y `!rpw` para admins y moderadores (`csstv_password` 1.0.0), pedido por Daniel el 2026-10-25 como plugin aparte. Aprobado, hecho, probado con bots y **subido a los dos servidores el 2026-10-25** (punto 1.19).
- **Excepción:** silenciador automático en la M4A1 y la USP con menú `!as` (`csstv_silencer` 1.0.0), pedido por Kyan el 2026-11-02 como plugin aparte. Probado en local y **subido el 2026-11-02 a los tres servidores** (#1 MVZG, #2 flow y #3 `aurav34`; md5 `81c2ef6d…`; verificado por SFTP en el #1 y el #3 el 2026-11-02, flow no se revisó). RBK ya no se usa. Traído a `feat/frontend-fase-1` el 2026-11-02 ([`2026-11-02-plugin-silenciador`](bitacora/2026-11-02-plugin-silenciador/)).
- **Excepción:** aviso de arranque, pausa automática por desconexión y charla del medio tiempo (reporter **2.7.3**, y 2.8.1 en `kyan/pruebas`, sobre la línea con matchmaking), pedido por Kyan el 2026-11-02. Probado con bots y **subido el 2026-11-02 al #1 (MVZG) y a flow (#2), licenciados, y a `disabled/` en el #3 (`aurav34`, genérico md5 `6f3c543c…`)**. La 2.7.3 se trajo a `feat/frontend-fase-1` el 2026-11-02 (sin el matchmaking del plugin, decisión de Daniel). **Falta la prueba con jugadores** ([`2026-11-02-aviso-y-pausa-automatica`](bitacora/2026-11-02-aviso-y-pausa-automatica/)).
- **No se toca el plugin** salvo que un cambio en la base lo rompa. Si un requerimiento web necesita algo del plugin, se anota acá en lugar de hacerlo.

## Decisiones anotadas para planes futuros

- **Torneos** (cuando se planee la creación de torneos):
  - El creador del torneo define cuántos jugadores del plantel puede inscribir cada equipo, con un máximo de 10. El plantel de un equipo admite hasta 10.
  - El creador también decide el formato (BO1, BO3, BO5) de las partidas.
  - **Ranking de equipos:** cada partida de torneo ganada suma puntos (30 al principio, configurable). Decidir si vale más según la fase (grupos, playoffs, semifinal, final).
  - Hoy la regla de la `07` pide 5 jugadores en el plantel para inscribirse.
  - **Un jugador no puede estar inscrito en un mismo torneo con dos equipos** (un jugador sí puede estar en varios equipos). Desde la `10` se compara contra los jugadores inscritos (`tournament_registration_players`).
  - Hecho en la `10` (2026-10-15): inscritos por equipo, plantillas con BO por fase y puntos únicos por partida ganada.
  - Daniel, 2026-10-15.
- ~~**PCW "como equipo"**~~: hecho en la `10` (2026-10-15).
- **[`docs/frontend/contrato/`](frontend/contrato/README.md)** (antes `contract.md`, partido por módulos el 2026-10-19): contrato único para el frontend con todas las decisiones de diseño (escrito el 2026-10-15, pedido de Daniel). **Mantenerlo al día:** cada entrega del backend que cambie algo para el frontend actualiza el archivo de su módulo, las novedades del índice y `decisiones.md`.
- **Pedidos del frontend al backend sin resolver** (Esteban, 2026-10-30), en la "Segunda tanda" de [`contrato-backend-equipo-torneos.md`](../contrato-backend-equipo-torneos.md). Mientras tanto, el frontend los muestra deshabilitados con "Próximamente":
  - **E9:** cancelar la solicitud de equipo nuevo;
  - **E10:** disolver un equipo;
  - **E11:** nombre y sigla editables por el líder;
  - **E12:** biografía editable por el jugador (`PATCH /me/profile` con `bio`). Hoy solo la cambia un admin.
  - **E13:** `logo_url` en el historial de equipos y los títulos de un jugador. Hoy el frontend pide el detalle de cada equipo para mostrar el logo.
  - **E14 a E18** (tercera tanda, Partidas unificadas): varios estados en `status`, `mine=true`, contadores por tipo, `mvp` en los mixes y búsqueda por nick en `GET /matches`.
  - ~~**E21 y E22**~~ (cuarta tanda, Llave por formato): **resueltos el 2026-11-01** en la API (`series_players` y `next_win`/`next_lose`) y activados en la Llave. Ver [`2026-11-01-api-llave-serie`](bitacora/2026-11-01-api-llave-serie/).

## Estado del repositorio

| Qué | Estado |
|---|---|
| Plugin 1.8.0, ELO por participación, Accelerator, bitácoras de RBK y de esos tres requerimientos, `CLAUDE.md` y este archivo | **Commiteado en `main`** el 2026-10-14 (4 commits, sin push) |
| Backend API: `web/backend/`, `supabase/schema/`, bitácora `2026-10-14-backend-base-auth-perfil/` y lo que va con ella | En la rama `feat/backend-api-fase-1`, sin merge a `main` |
| Bitácora `2026-10-14-web-pages-worker/` (plan sin aprobar) | Sin commit |
| Mixes en vivo (2026-10-17): migración `20261017120000`, plugin 2.1.0, `index.html`, ajustes de las `04`, `06` y `10` del replanteo y su bitácora | Sin commit |
| `!sell`: `csstv_sell.sp`, su `.smx` y la bitácora `2026-10-18-plugin-sell/` (2026-10-19) | Commiteado el 2026-10-19 en la rama `feat/backend-api-fase-1` (sin push) |
| `!calladmin` y moderadores: `csstv_calladmin.sp`, su `.smx`, `cfg/sourcemod/csstv_calladmin.cfg`, la bitácora `2026-10-19-calladmin-moderadores/` y la guía de comandos en PDF (2026-10-19) | Commiteado el 2026-10-19 en la rama `feat/backend-api-fase-1` (sin push) |
| Cancelar el pedido de desvincular, fecha del cambio de contraseña y `401` de `/auth/me` (2026-10-19): replanteo `22` con su inversa y sus pruebas, `web/backend` (rutas, esquemas, errores, tipos y pruebas), contrato del frontend y la bitácora `2026-10-19-api-cancelar-desvincular-fecha-password/` | Commiteado el 2026-10-19 en la rama `feat/backend-api-fase-1` (sin push) |
| Desvincular un SteamID y elegir el principal (2026-10-19): replanteo `21` con su inversa y sus pruebas, `web/backend` (rutas, esquemas, tipos y pruebas), contrato del frontend y la bitácora `2026-10-19-api-steam-desvincular-principal/` | Commiteado el 2026-10-19 en la rama `feat/backend-api-fase-1` (sin push) |
| `!whois` (2026-10-19): migración `20261019180000_whois.sql`, replanteo `23` con su inversa y sus pruebas, `csstv/whois.inc`, `csstv_claim` en `claim.inc`, reporter 2.3.0 (`.sp` y `.smx`), `csstv_reporter.cfg` y la bitácora `2026-10-19-plugin-whois/` | Commiteado el 2026-10-20 en la rama `feat/backend-api-fase-1` (sin push) |
| Menú de `!whois` (2026-10-20): migración `20261020120000_whois_menu.sql`, replanteo `23` reescrito con su inversa y sus pruebas, `csstv/whois.inc`, reporter 2.3.1 (`.sp` y `.smx`) y la bitácora `2026-10-20-whois-menu/`; además el registro del despliegue de la 2.3.0 en este archivo y en `2026-10-19-plugin-whois/GUIA_IMPLEMENTACION.md` | Commiteado el 2026-10-20 en la rama `feat/backend-api-fase-1` (sin push) |
| Consejos en el chat y Discord (2026-10-20): `csstv/tips.inc`, `csstv/summary.inc`, reporter 2.4.0 (`.sp` y `.smx`), `csstv_reporter.cfg` y la bitácora `2026-10-20-consejos-y-discord/` | Commiteado el 2026-10-20 en la rama `feat/backend-api-fase-1` (sin push) |
| Ajustes manuales de ELO y sin recalcular (2026-10-21): replanteo `25` con su inversa y sus pruebas, `web/backend` (rutas y esquemas del ELO, tipos y pruebas), contrato del frontend y la bitácora `2026-10-21-ajustes-elo-admin/` | Commiteado el 2026-10-21 en la rama `feat/backend-api-fase-1` (sin push) |
| Temporadas (2026-10-21): replanteo `24` con su inversa y sus pruebas, `web/backend` (rutas, esquemas, tipos, script del cron y pruebas), contrato del frontend (`temporadas.md` y los demás módulos), el cron en el plan del VPS y la bitácora `2026-10-20-temporadas/` | Commiteado el 2026-10-21 en la rama `feat/backend-api-fase-1` (sin push) |
| Anti-wallhack y humo (2026-10-22): bitácora `2026-10-22-anti-wallhack-y-humo/`, `PENDIENTES.md` y `PLUGINS_EXTERNOS.md` | Commiteado el 2026-10-22 en la rama `feat/backend-api-fase-1` (sin push) |
| Nombre CMLeague (2026-10-22): fuentes y `.smx` de reporter 2.4.1, sell 1.0.1, calladmin 1.0.1 y allchat 1.0.2, cfgs de `server/cfg/sourcemod/`, `CLAUDE.md` y la bitácora `2026-10-22-nombre-cmleague/` | Commiteado el 2026-10-22 en la rama `feat/backend-api-fase-1` (sin push) |
| RBK igual al real (2026-10-22): `server/cfg/sourcemod/csstv_reporter.cfg` y la bitácora `2026-10-22-rbk-igual-al-real/`, y la regla de configuración obligatoria en `CLAUDE.md` | Commiteado el 2026-10-22 en la rama `feat/backend-api-fase-1` (sin push) |
| Clips automáticos (2026-10-23): migración `20261023120000`, replanteo `26` con su inversa y sus pruebas, `csstv/clips.inc` y los cambios del reporter 2.5.0 (`.sp` y `.smx`), `csstv_reporter.cfg`, `web/backend` (rutas, esquemas, tipos y pruebas), contrato del frontend y la bitácora `2026-10-22-clips-automaticos/` | Commiteado el 2026-10-23 en la rama `feat/backend-api-fase-1` (sin push) |
| Video de los clips (2026-10-23): `render/` (C1 y C2: lector de demos, render, `procesar.py`, R2, Drive, tarea y config de ejemplo), la migración `20261023180000_clips_video.sql`, la `26` y su inversa con el video, `cloudflare/clips-worker/`, `web/backend` (`video` en los clips, `CLIPS_BASE_URL`, tipos y pruebas), el contrato del frontend, `privacidad.html`, las bitácoras `2026-10-23-clips-video/` y `2026-10-23-clips-render-automatico/` y sus filas en `bitacora/README.md` | Commiteado el 2026-10-23 en la rama `feat/backend-api-fase-1` (sin push) |
| ~~`package.json` vacío en la raíz~~ | Borrado el 2026-10-24, a pedido de Daniel |
| `docs/GUIA_BACKEND_LOCAL.md` y el cambio de `web/backend/README.md` que la enlaza | Commiteado y subido el 2026-10-24 en `feat/backend-api-fase-1` (`241e6c7`) y mergeado en `feat/frontend-fase-1` |
| ~~`.idea/`, `message.txt`, `fb.jpg`, `sg.jpg` e `image.png`~~ | Borrados el 2026-10-24, a pedido de Daniel (queda `v34FRAGNATION_reglamento.pdf` sin commit) |
| API para los mockups de Mixes, Perfil público y Ranking (2026-10-24): replanteo `27` con su inversa y sus pruebas, `web/backend` (rutas `mixes.ts` y `ranking.ts`, perfil por nick, SteamID ocultos, borrar un mix, SourceTV, esquemas, tipos y pruebas), contrato del frontend y la bitácora `2026-10-24-api-mixes-perfil-ranking/` | Commiteado el 2026-10-24 en la rama `feat/backend-api-fase-1` (sin push) |
| Notificaciones, primera etapa (2026-10-25): replanteo `28` con su inversa y sus pruebas, `web/backend` (`routes/notifications.ts`, `schemas/notifications.ts`, preferencias en `/me/profile`, tipos y pruebas), contrato del frontend (`notificaciones.md`) y la bitácora `2026-10-25-notificaciones/` | Sin commit (2026-10-25), en la rama `feat/backend-api-fase-1` |
| Estadísticas de partida estilo HLTV, backend (2026-10-25): replanteo `29` con su inversa y sus pruebas, `web/backend` (campos nuevos en `PlayerLine`, `LivePlayerLine` y `PlayerStatsDetail`, `clutchesOf`, tipos y pruebas), contrato del frontend (`partidas.md` 8h) y la bitácora `2026-10-25-stats-partida/` | Sin commit (2026-10-25), en la rama `feat/backend-api-fase-1`. Falta el frontend |
| Catálogo de mapas con pool propio por torneo y por PCW, y columnas del Histórico en el ranking de una temporada (2026-10-25): replanteo `30` con su inversa y sus pruebas, `web/backend` (`pcw-play.ts`, `events.ts`, `matches.ts`, `seasons.ts`, `ranking.ts`, `lib/db.ts`, `lib/uploads.ts`, esquemas, tipos y pruebas), `web/frontend/src/api/schema.d.ts`, contrato del frontend y las bitácoras `2026-10-25-maestra-mapas/`, `2026-10-25-pool-mapas-torneos-pcw/` y `2026-10-25-ranking-temporada-columnas/` | Sin commit (2026-10-25), en la rama `feat/frontend-fase-1`. Falta el frontend |
| ELO por ficha al sumar o quitar un SteamID (2026-10-28): replanteo `34` con su inversa y sus pruebas, descripciones en `web/backend` (`claim.ts`, `admin-players.ts`) y la prueba de integración del cambio de principal, contrato `admin.md`, textos de Administración › Jugadores y `schema.d.ts` en `web/frontend`, y la bitácora `2026-10-28-elo-por-ficha/` | Sin commit |

Mensajes de commit en formato Conventional Commits (`feat(servidor): …`, `docs(bitacora): …`), en español, como los anteriores.

## 1. Desplegar lo que ya está hecho

Ordenado por urgencia.

### 1.0 Chat para vivos y muertos (`csstv_allchat` 1.0.1): verificar en los dos servidores

- **Subido el 2026-10-16** al servidor real y a RBK (mismo `.smx`, sin licencia). Versión 1.0.1 (md5 `7ee903912264b7425e7d91517606e20a`): el chat de equipo lo lee solo el propio equipo, no los espectadores. La 1.0.0 quedó en `plugins/disabled/`. En RBK además se agregó `sm_deadtalk 2` al `live.cfg` (copia en `live.cfg.bak_20261016`).
- **Se carga en el próximo cambio de mapa.** Después, en cada servidor: `sm plugins list` muestra "CSSTV All Chat (1.0.1)", el log de errores no tiene `already one in progress` ni `Could not send a usermessage`, y con jugadores reales un vivo lee el chat de un muerto.
- **Si algo falla:** `csstv_allchat 0` en la consola lo apaga al instante.
- Publicar el changelog: `bitacora/2026-10-16-chat-vivos-muertos/CHANGELOG_DISCORD.txt`.
- **Bitácora:** [`2026-10-16-chat-vivos-muertos`](bitacora/2026-10-16-chat-vivos-muertos/)

### 1.1 Deploy del Worker con la ruta `/crash` (Accelerator) — urgente

- **Qué falta:** `cd cloudflare/demo-worker && pnpm install --frozen-lockfile && pnpm exec wrangler deploy` (desde el 2026-10-14 el proyecto usa pnpm). El secreto `CRASH_KEY` ya está cargado.
- **Por qué es urgente:** Accelerator ya está instalado en el servidor real y se activa en el próximo reinicio. Sin la ruta desplegada, cada volcado se pierde: Accelerator lo borra aunque falle la subida.
- **Comprobar:** `curl -X POST https://v34frag-demos.agusb06-ab.workers.dev/crash` tiene que responder 403. Hoy responde 404.
- **Después:** `sm exts list` en la consola del panel tiene que mostrar Accelerator 2.5.0. En el próximo crash, leer el volcado (pasos en la `DOCUMENTACION.md` de la bitácora).
- **Bitácora:** [`2026-10-14-crash-servidor-accelerator`](bitacora/2026-10-14-crash-servidor-accelerator/)
- El auto mode de Claude Code bloqueó el deploy: o lo corre Daniel (`! cd cloudflare/demo-worker && pnpm exec wrangler deploy`) o da el permiso.

### 1.2 ELO proporcional a las rondas jugadas — desplegado

- Desplegado el 2026-10-14: migración en Supabase e `index.html` publicado (la casilla "Recalcular todos los mixes" ahora viene desmarcada).
- Falta: revisar en el navegador Admin → Servidores → ELO (campos 35 y 90) y publicar el changelog en Discord.
- **Bitácora:** [`2026-10-14-elo-participacion-y-sourcetv`](bitacora/2026-10-14-elo-participacion-y-sourcetv/)

### 1.3 Plugin 1.8.0 (inicio por `!ready` con ronda de cuchillo)

- **RBK: subido el 2026-10-14** (build licenciado, 1.7.0 en `plugins/disabled/`). Se carga en el próximo cambio de mapa.
- **Servidor real: subido el 2026-10-14** (84034 bytes, md5 `750b78fc3ccdead24a0882a1b62a3379`; la 1.7.0 quedó en `plugins/disabled/csstv_reporter_1.7.0.smx`).
- Se carga en el próximo cambio de mapa en cada servidor. No recargar el plugin con una partida en curso, porque la cancela. Falta verificar con `sm_csstv_status` (o los logs) que diga `v1.8.0`.
- **Bitácora:** [`2026-10-14-ready-con-cuchillo`](bitacora/2026-10-14-ready-con-cuchillo/). El changelog para Discord está en esa carpeta.

### 1.4 RBK: SourceMod 1.10, Accelerator y ClientMod — hecho

- RBK reinició el 2026-10-14 a las 20:09: corre SourceMod 1.10.0.6490, Accelerator cargó y el plugin 1.8.0 licenciado validó su licencia.
- ClientMod no cargaba porque a RBK le faltaba `gamedata/clientmod.txt`. Se copió (junto con `clientmod_pickup.txt`) y después de los reinicios de las 20:14 y 20:17 cargan `clientmod.smx`, `CM_PickupWeapon.smx`, `IGN.smx` y `clientmod_deathnotice.smx`. **Resuelto.**
- Opcional: reemplazar los plugins base de 1.8 por los de 1.10.
- **Detalle y reversión:** [guía de RBK](bitacora/2026-10-13-servidor-rbk/GUIA_IMPLEMENTACION.md)

### 1.5 Corte del replanteo: migraciones 01 a 21 y plugin 2.0.0 (`!match` y `!status`) con 2.1.0 (mixes en vivo) y 2.2.0 (`!claim`)

> **Desactualizado (2026-11-03):** el corte ahora es con los replanteos `01` a `69` y lo describe [`2026-11-03-corte-produccion`](bitacora/2026-11-03-corte-produccion/PLAN.md). Lo de abajo queda como historia y como lista de chequeos sueltos.
>
> **Temporada BETA creada en producción el 2026-11-03** (Daniel, paso 2.5 del PLAN): número 1, desde el 2026-10-13 00:00 UTC (antes del primer mix, así cuentan los 95), fin el 2026-12-03 06:00 de Argentina, parámetros de `season_config`. Script: [`pruebas/temporada_beta.sql`](bitacora/2026-11-03-corte-produccion/pruebas/temporada_beta.sql).

Nada de esto se despliega antes del corte: la web vieja sigue usando la base de producción.

**Plugins que esperan la web nueva** (salen o se prenden en el corte, en el servidor real y en flow en la misma tanda):

| Plugin | Estado | Qué falta en el corte |
|---|---|---|
| `!match` (en el reporter desde la 2.1.0) | Subido a los dos servidores; responde con error hasta que exista `csstv_match_lookup` (replanteo `07`) | Nada que subir. Verificar `!match ZZZZZ` y hacer las pruebas manuales con jugadores (punto 4) |
| `!claim` (en el reporter desde la 2.3.0) | Subido a los dos servidores, apagado con `csstv_claim "0"` | `csstv_claim "1"` en el cfg de los dos (punto 1.10) |
| `csstv_bans` (plugin nuevo, por hacer) | Base y API hechas en local (replanteo `31`); el plugin no existe todavía | Hacerlo y probarlo con bots antes del corte; importar los `banned_user.cfg` del real y de RBK; subir el genérico al real y el licenciado a RBK. Sincroniza cada 3 minutos, al empezar cada mapa y con `!syncbans` (punto 6, "Baneos gestionados desde la web") |

- **Base:** `supabase/replanteo/01` a `21`, en orden, con respaldo previo. La `16` necesita la migración de mixes en vivo (`20261017120000`), ya aplicada en producción. La `09` aborta si hay alias repetidos sin distinguir mayúsculas, la `10` si hay roles desconocidos y la `12` si hay nombres de servidor repetidos o IPs permitidas inválidas, y la `14` si hay Workers de demos con el mismo nombre (en la copia del 2026-10-14 no hay ninguno de esos casos).
- **La `15` necesita la migración de ajustes de ELO** (`supabase/migrations/20261015210000_elo_ajustes.sql`, punto 1.6) aplicada antes: si no está, aborta.
- **La `23` (`!whois`) necesita las migraciones de producción `20261019180000_whois.sql` y `20261020120000_whois_menu.sql`** (puntos 1.10 y 1.11) aplicadas antes. En el corte, `csstv_claim "1"` en los dos servidores.
- **La `25` (ajustes de ELO desde el admin)** va después de la `24`.
- **La `38` (IPs de una ficha para el admin)** va después de la `37` y necesita la migración de producción `20261029180000_ips_jugadores.sql` (punto 1.30).
- **La `37` (reinicio total de una temporada)** va después de la `36`. La API que lee `reset_all` necesita la `37` aplicada (punto 1.29).
- **Verificar antes y después del corte que `elo_config` tenga su fila (`id = 1`):** `select * from elo_config;` tiene que devolver una fila. Sin ella, `start_elo` llega en `null` y fallan los ajustes de ELO desde el admin (`500 INTERNAL`, `23502` en `player_elo.elo`) y el ELO al terminar cada mix. Producción la tiene desde la migración `20261011230000_elo_config.sql`. Pero una base armada con `supabase/schema/public.sql` (solo esquema) más las migraciones posteriores a `BASE` queda sin ella: le pasó a staging el 2026-10-29. Si falta: `insert into public.elo_config(id) values (1) on conflict (id) do nothing;` (valores por defecto: base 30, bonus 5 y 10, mínimo 100, inicial 1000, participación de 35 a 90 %). Las otras tablas de configuración (`claim_config`, `clip_config`, `pcw_config`, `ranking_config`, `season_config` y `team_config`) sí tenían su fila en staging, pero conviene revisarlas igual. Detalle en [`2026-10-28-despliegue-vps-ovh`](bitacora/2026-10-28-despliegue-vps-ovh/GUIA_IMPLEMENTACION.md).
- **La `27` (mixes, perfil y ranking de la web nueva)** va después de la `26`. **Aborta si hay nicks repetidos** en `players` (sin distinguir mayúsculas): revisarlo antes con la consulta de su guía y renombrar las fichas sin cuenta que choquen. Después del corte, cargar el puerto de SourceTV (`tv_port`) del **servidor real y de RBK** en Admin › Servidores, para "Ver en TV". Pasos en [`2026-10-24-api-mixes-perfil-ranking`](bitacora/2026-10-24-api-mixes-perfil-ranking/GUIA_IMPLEMENTACION.md).
- **La `24` (temporadas)** va después de la `23`. Después del corte, abrir la primera temporada (BETA) con inicio antes del primer mix, con el SQL de [`2026-10-24-frontend-ranking`](bitacora/2026-10-24-frontend-ranking/pruebas/temporada_beta_local.sql) (no desde el admin, que la abre en `now()`); el cierre automático necesita el VPS (punto 6).
- **La `28` (notificaciones)** va después de la `27` (aborta si falta `mix_deletions`). Pasos en [`2026-10-25-notificaciones`](bitacora/2026-10-25-notificaciones/GUIA_IMPLEMENTACION.md).
- **La `29` (estadísticas de partida)** va después de la `28`: solo vistas, no necesita datos previos. Pasos en [`2026-10-25-stats-partida`](bitacora/2026-10-25-stats-partida/GUIA_IMPLEMENTACION.md).
- **La `30` (catálogo de mapas y ranking de temporada)** va después de la `29`. Los mapas activos de hoy quedan en Mixes y en el pool por defecto (el veto no cambia).
  - Después del corte, en Admin › Mapas: marcar los que no van a Mixes, dar de alta los que solo se juegan en algunos torneos (`mixes` y `veto_default` en `false`) y subir las fotos.
  - Pasos en [`2026-10-25-pool-mapas-torneos-pcw`](bitacora/2026-10-25-pool-mapas-torneos-pcw/GUIA_IMPLEMENTACION.md).
- **Plugin 2.2.0 con `!claim`** (bitácora `2026-10-16-claim-steamid`, que lo llama 2.1.0: el número pasó a los mixes en vivo, punto 1.7): **hecho y probado con bots el 2026-10-18**, sin desplegar. Sale en esta misma tanda: genérico al servidor real y licenciado a RBK. Pasos en [`2026-10-18-plugin-claim`](bitacora/2026-10-18-plugin-claim/GUIA_IMPLEMENTACION.md).
- ~~**`sm_status`**~~: revisado el 2026-10-17 con `smx_grep.py` sobre todos los plugins de los dos servidores: ninguno lo registra.
- **Plugin 2.0.0:** ya está subido dentro de la 2.1.0 (punto 1.7), en el servidor real y en RBK. `!claim` (la 2.2.0) también está subido, dentro de la 2.3.0 (punto 1.10): en el corte solo falta prenderlo con `csstv_claim "1"`.
- **Verificar después del corte:** `!match ZZZZZ` responde "No hay ninguna partida con ese código".
- **Changelog** para Discord: `bitacora/2026-10-15-match-y-status/CHANGELOG_DISCORD.txt` y `bitacora/2026-10-18-plugin-claim/CHANGELOG_DISCORD.txt`.
- **Bitácoras:** [`2026-10-14-replanteo-modelo-datos`](bitacora/2026-10-14-replanteo-modelo-datos/) y [`2026-10-15-match-y-status`](bitacora/2026-10-15-match-y-status/) (pasos exactos en su `GUIA_IMPLEMENTACION.md`).

### 1.6 Ajuste de ELO por el mix caído del 2026-10-15 — hecho

- **Aplicado en producción** (lo corrió Daniel en el SQL Editor): la migración `20261015210000_elo_ajustes.sql` y el ajuste `bitacora/2026-10-15-ajustes-elo/ajuste_2026-10-15_mix_caido.sql`. Verificado el 2026-10-16 con lecturas por la API pública: la tabla `elo_adjustments` existe y tiene los 4 ajustes de +20 (rbk, kyansuke, flow y honzzq), del 2026-10-15 a las 21:04 (hora de Colombia).
- **Por qué el mix no quedó en la base:** esa noche el servidor se cayó por el plugin "DeadChat" que se estaba probando (logs de errores del 2026-10-15, 21:39 a 21:43), así que el mix nunca terminó ni mandó resultado. Ver [`2026-10-16-chat-vivos-muertos`](bitacora/2026-10-16-chat-vivos-muertos/DOCUMENTACION.md).
- Es requisito de la migración `15` del replanteo (corte): ya está cumplido.
- **Bitácora:** [`2026-10-15-ajustes-elo`](bitacora/2026-10-15-ajustes-elo/)

### 1.7 Mixes en vivo y mixes interrumpidos (plugin 2.1.0): verificar en los dos servidores

- **Qué es:** la lista de mixes de la web vieja muestra los mixes en curso (una foto por ronda). Si el servidor se cae, el mix queda "interrumpido" con la última ronda, y un admin aprueba el ELO desde Admin → Servidores (mínimo 35 % de las rondas, sin empate).
- **Desplegado el 2026-10-17:**
  - Migración `20261017120000` (la corrió Daniel).
  - `index.html` publicado.
  - **Servidor real:** `.smx` genérico 2.1.0 (md5 `857e040f…`).
  - **RBK:** build licenciado 2.1.0 (md5 `928d8a19…`).
  - En los dos, la 1.8.0 quedó en `plugins/disabled/csstv_reporter_1.8.0.smx`.
- **2.1.1 subida el 2026-10-17** a los dos servidores (servidor real genérico md5 `d96245b1…`, RBK licenciado md5 `f3f684f8…`; la 2.1.0 en `plugins/disabled/csstv_reporter_2.1.0.smx`). Arregla que un reinicio desde el panel en medio de un mix lo dejaba "cancelado por cambio de mapa": ahora queda interrumpido.
- **La 2.1.0 incluye la 2.0.0** (`!match` y `!status`): Daniel eligió subirla así. `!match` responde con error hasta el corte del replanteo (le falta `csstv_match_lookup`). Ningún plugin de los servidores registra `sm_status` (chequeo hecho el 2026-10-17).
- **Se carga en el próximo cambio de mapa.** Después, en cada servidor:
  - `sm_csstv_status` muestra `v2.1.1` y "Fotos en vivo: activadas".
  - En el primer mix, la sección "En vivo" de la web se actualiza en cada ronda.
- **Si algo falla:** `csstv_live 0` en la consola apaga las fotos al instante.
- **Falta también:**
  - Publicar el `CHANGELOG_DISCORD.txt` de la bitácora.
  - Actualizar `supabase/schema/` con `volcar.sh 20261017120000` (necesita las `PG_*` del `.env` corregidas).
- **Corte:** las `04`, `06` y `10` del replanteo ya adaptan `elo_crash_apply` y `end_reason`.
- **Web nueva:** API hecha el 2026-10-17, solo en local (replanteo `16` y endpoints `/api/v1/mixes/live*` y `/api/v1/admin/mixes/*`, más `review` en partidas). Ver [`2026-10-17-api-mixes-en-vivo`](bitacora/2026-10-17-api-mixes-en-vivo/DOCUMENTACION.md) y la sección 8d del contrato.
- **Bitácora:** [`2026-10-17-mixes-en-vivo`](bitacora/2026-10-17-mixes-en-vivo/) (despliegue y reversión en su `GUIA_IMPLEMENTACION.md`).

### 1.8 `!sell` (`csstv_sell` 1.0.0): verificar en los dos servidores

- **Hecho y probado con bots el 2026-10-19** (11 casos). Los bots no obedecen `buy`, así que **faltan las compras reales** (menú de compra, `autobuy`, `rebuy`), **el menú** y la pausa táctica.
- **Subido el 2026-10-19** (a pedido de Daniel, sin la prueba con un jugador), el mismo `.smx` (sin licencia, md5 `b0131aaa2a2bb8d31081384fcf952ccb`) en los dos:
  - **Servidor real** (`SFTP_CSS_*`).
  - **RBK** (`SERVER1_*`).
  - Se carga en el próximo cambio de mapa. Verificar con `sm plugins list` y una venta real en cada uno.
- **Si algo falla:** `csstv_sell 0` en la consola lo apaga al instante.
- Publicar el changelog: `bitacora/2026-10-18-plugin-sell/CHANGELOG_DISCORD.txt`.
- **Bitácora:** [`2026-10-18-plugin-sell`](bitacora/2026-10-18-plugin-sell/)

### 1.9 `!calladmin` y rol de moderador (`csstv_calladmin` 1.0.0): verificar y sumar moderadores

- **Hecho y probado con bots el 2026-10-19** (15 casos, 3 reportes de prueba al canal real). Faltan los menús y los colores con un jugador.
- **Subido el 2026-10-19** (mismo `.smx` sin licencia, md5 `bcbf3360b2d751bc264a35939a8f7988`, cfg con el webhook, grupo `Moderador` y override de `sm_cancelmatch`; copias `*.bak_20261019` de la config de admins):
  - **Servidor real** (`SFTP_CSS_*`): `csstv_calladmin_server "v34frag #1"`.
  - **RBK** (`SERVER1_*`): `csstv_calladmin_server "v34frag #2"`.
  - Se carga en el próximo cambio de mapa. Verificación en la `GUIA_IMPLEMENTACION.md` (paso 8).
- **Moderadores** (en `configs/admins_simple.ini` de **los dos servidores**, `"STEAM_0:X:Y" "@Moderador"`; se aplica con `sm_reloadadmins` o en el cambio de mapa):
  - **Juanma** (2026-10-19): `STEAM_0:0:1500257138` y `STEAM_0:0:1113757173`. En el servidor real reemplaza su entrada anterior `"bce"` (pierde `e`, desbanear). Copias `admins_simple.ini.bak_20261019`.
  - **traica** (2026-10-19): `STEAM_0:0:829553320`. Agregado en el **servidor real** (`SFTP_CSS_*`) y en **RBK** (`SERVER1_*`), verificado bajando el archivo de nuevo. Copias `admins_simple.ini.bak_20261019_traica`. No se corrió `sm_reloadadmins`: se aplica en el próximo cambio de mapa.
  - **cype-thor** (2026-11-06, ficha `shoxmeister`): `STEAM_0:0:697913072`, sacada de un log del servidor (`L20261029.log`). Agregado en **#1**, **#2 (flow)** y **#3** por la API del panel, verificado bajando el archivo de nuevo. Copias `admins_simple.ini.bak_20261106`. No se corrió `sm_reloadadmins`: se aplica en el próximo cambio de mapa. Falta ver en la base si su ficha tiene otros SteamID.
- **Si algo falla:** `csstv_calladmin_enabled 0` corta `!calladmin` y `csstv_calladmin_modmap 0` corta el `!map` del moderador.
- Publicar el changelog: `bitacora/2026-10-19-calladmin-moderadores/CHANGELOG_DISCORD.txt`.
- **Bitácora:** [`2026-10-19-calladmin-moderadores`](bitacora/2026-10-19-calladmin-moderadores/)

### 1.10 `!whois` (reporter 2.3.0): verificar en los dos servidores

- **Implementado el 2026-10-19 sin probar** (Daniel pidió solo implementar). El reporter compila; las pruebas SQL de la `23` están escritas pero no se corrieron.
- **La prueba SQL de la `23` falla** (corrida el 2026-10-21 con `correr.sh`, al probar las temporadas): "por STEAM_0 del adicional: nicks y partidas de toda la ficha (privada igual), ficha y alias". `correr.sh` se corta ahí y no llega a las migraciones siguientes. Falta revisar si el error está en la `23` o en la prueba.
- **Desplegado el 2026-10-20** (pedido de Daniel, sin las pruebas):
  - **Base de producción:** Daniel corrió `20261019180000_whois.sql` en el SQL Editor.
  - **Servidor real** (`SFTP_CSS_*`): `.smx` genérico, md5 `dbb117f1bb383a1dfc7b5a9619109a1b`.
  - **RBK** (`SERVER1_*`): build licenciado, md5 `cb5ff8854b685700c4deee60a52b4e26`.
  - En los dos: la 2.1.1 quedó en `plugins/disabled/csstv_reporter_2.1.1.smx` y se agregó `csstv_claim "0"` al `cfg/sourcemod/csstv_reporter.cfg` (verificado bajándolo de nuevo). En RBK se borró `disabled/csstv_reporter_1.7.0.smx` (regla de Daniel: 3 versiones anteriores como mucho).
  - No se recargó nada: se carga en el próximo cambio de mapa.
- **Falta verificar** en cada servidor después del cambio de mapa: `sm plugins list` (2.3.0), `csstv_claim` en `0`, un `/whois` de un moderador y que `!claim` responda "todavía no está disponible". En RBK, por SFTP: `addons/sourcemod/logs/` sin errores de `csstv_whois`.
- **Pruebas:** base local (`pnpm db:reset` y `correr.sh`) y servidor local con bots en `CSSTV_DEBUG`. Casos en la [`GUIA_IMPLEMENTACION.md`](bitacora/2026-10-19-plugin-whois/GUIA_IMPLEMENTACION.md).
- **Pasos del despliegue (ya hechos el 2026-10-20):**
  1. **Base de producción:** correr `supabase/migrations/20261019180000_whois.sql` en el SQL Editor. Solo agrega `csstv_whois` y `csstv_steam0`; la web vieja no cambia.
  2. **Plugin 2.3.0 en los dos servidores en la misma tanda:** **servidor real** (`SFTP_CSS_*`, `.smx` genérico) y **RBK** (`SERVER1_*`, build licenciado). Se carga en el próximo cambio de mapa.
  3. **cfg de los dos:** `csstv_claim "0"` (la 2.3.0 trae `!claim`, que no funciona hasta el corte).
- **En el corte:** la `23` va después de la `22`; `csstv_claim "1"`.
- Publicar el changelog: `bitacora/2026-10-19-plugin-whois/CHANGELOG_DISCORD.txt`.
- **Bitácora:** [`2026-10-19-plugin-whois`](bitacora/2026-10-19-plugin-whois/)

### 1.11 Menú de `!whois` (reporter 2.3.1): verificar en los dos servidores

- **Implementado el 2026-10-20 sin probar.** Compila; las pruebas SQL de la `23` (27 comprobaciones) están escritas pero no se corrieron.
- **Desplegado el 2026-10-20** (pedido de Daniel, sin las pruebas):
  - **Base de producción:** Daniel corrió `20261020120000_whois_menu.sql` en el SQL Editor.
  - **Servidor real** (`SFTP_CSS_*`): `.smx` genérico, md5 `774b79c3f9d6a0cfa6869c4c57255613`.
  - **RBK** (`SERVER1_*`): build licenciado, md5 `98dcb36a7db93dc651d15667e6570dd4`.
  - En los dos, la 2.3.0 quedó en `plugins/disabled/csstv_reporter_2.3.0.smx` y en `disabled/` quedan la 2.1.0, la 2.1.1 y la 2.3.0 (en RBK se borró la 1.8.0). El cfg no cambió. No se recargó nada: se carga en el próximo cambio de mapa.
- **Falta verificar** después del cambio de mapa: `sm plugins list` (2.3.1), un `/whois` con varias coincidencias que abra el menú, uno con nombre exacto y uno desde la consola. En RBK, por SFTP: `addons/sourcemod/logs/` sin errores de `csstv_whois`. Esto reemplaza la verificación pendiente del punto 1.10.
- **Pasos del despliegue (ya hechos):**
  1. **Base de producción:** correr `supabase/migrations/20261020120000_whois_menu.sql` en el SQL Editor. La 2.3.0 que está en los servidores sigue funcionando con ella.
  2. **Plugin 2.3.1 en los dos servidores en la misma tanda:** **servidor real** (`SFTP_CSS_*`, `.smx` genérico) y **RBK** (`SERVER1_*`, build licenciado). La 2.3.0 a `plugins/disabled/`, como mucho 3 versiones anteriores (en RBK se borra la 1.8.0). El cfg no cambia.
- Pasos y casos de prueba en la [`GUIA_IMPLEMENTACION.md`](bitacora/2026-10-20-whois-menu/GUIA_IMPLEMENTACION.md). Changelog: `bitacora/2026-10-20-whois-menu/CHANGELOG_DISCORD.txt`.

### 1.12 Consejos en el chat y Discord al terminar la partida (reporter 2.4.0): verificar en los dos servidores

- **Hecho y probado con bots el 2026-10-20** en el servidor local, con tiempos cortos. Falta ver los colores con un jugador real.
- **Desplegado el 2026-10-20** (pedido de Daniel):
  - **Servidor real** (`SFTP_CSS_*`): `.smx` genérico, md5 `0c4b2bb43df76d7574942c0a251c3525`.
  - **RBK** (`SERVER1_*`): build licenciado, md5 `3bbaeaee9a049ce0c7d092ab49b42500`.
  - En los dos, la 2.3.1 quedó en `plugins/disabled/csstv_reporter_2.3.1.smx` y se borró la 2.1.0. En `disabled/` quedan la 2.1.1, la 2.3.0 y la 2.3.1.
  - Se agregó `csstv_tips_interval "180"` al cfg.
  - No se recargó nada: se carga en el próximo cambio de mapa.
- **Falta verificar** en cada servidor:
  - `sm plugins list` muestra 2.4.0.
  - Sale un consejo cada 3 minutos.
  - Al final del primer mix sale `dsc.gg/v34frag`.
  - En RBK, por SFTP: `addons/sourcemod/logs/` sin errores del reporter.
  - Esto reemplaza las verificaciones pendientes de los puntos 1.10 y 1.11, que se pueden hacer en el mismo cambio de mapa.
- **Si molesta:** `csstv_tips_interval 0` apaga los consejos al instante.
- Changelog: `bitacora/2026-10-20-consejos-y-discord/CHANGELOG_DISCORD.txt`. Detalle en la [`GUIA_IMPLEMENTACION.md`](bitacora/2026-10-20-consejos-y-discord/GUIA_IMPLEMENTACION.md).

### 1.13 Nombre CMLeague (reporter 2.4.1, sell 1.0.1, calladmin 1.0.1, allchat 1.0.2): verificar en los dos servidores

- **Qué es:** todo lo que ven los jugadores dice CMLeague en lugar de v34frag: nombre del servidor, SourceTV, prefijo del chat, avisos de `!calladmin` y autor de los plugins. El link de Discord sigue siendo `dsc.gg/v34frag` (decisión de Daniel). La infraestructura (Worker de demos, API, Supabase) conserva sus nombres.
- **Desplegado el 2026-10-22** en el servidor real (reporter genérico) y en RBK (reporter licenciado), con los cfgs (`hostname`, `tv_title`, `csstv_chat_tag`, `csstv_calladmin_server`). Se carga en el próximo cambio de mapa. Probado con bots.
- **Verificar:**
  - el nombre en la lista de servidores;
  - `[CMLeague]` en el chat;
  - `sm plugins list` con las versiones nuevas;
  - en RBK, por SFTP, los logs sin errores y `license.txt` actualizado.
- **Falta:**
  - publicar `bitacora/2026-10-22-nombre-cmleague/CHANGELOG_DISCORD.txt`;
  - si se quiere, cambiar el nombre de los archivos de las demos (`v34frag_…dem`) con el próximo deploy del Worker (punto 1.1).
- **Bitácora:** [`2026-10-22-nombre-cmleague`](bitacora/2026-10-22-nombre-cmleague/)

### 1.14 RBK igual al servidor real (con Stripper) y prórroga y medio tiempo nuevos: cancelado (RBK dado de baja el 2026-10-29)

- **Qué es:**
  - RBK queda igual a nuestro servidor. Le faltaba Stripper:Source, que les saca la niebla a los mapas, y tenía otros valores de partida y otros plugins.
  - En los dos servidores: `csstv_ot_startmoney "12000"` y `csstv_halftime_delay "5.0"` (bajado a `"3.0"` el 2026-10-24, punto 1.18).
- **Subido el 2026-10-22.**
  - Servidor real: se carga en el próximo cambio de mapa.
  - ~~RBK: falta que Daniel lo reinicie desde el panel~~: cancelado, RBK dejó de usarse el 2026-10-29.
- **Después del reinicio**, verificar por SFTP:
  - logs de errores sin nada nuevo;
  - `license.txt` actualizado;
  - `csstv_perf` con `fps_max 150 → 600`.

  Y en el juego, que no haya niebla.
- **Accelerator** quedó retirado en los dos servidores (`addons/sourcemod/accelerator_retirado/`): en el real ya estaba así sin estar anotado.
- Changelog: `bitacora/2026-10-22-rbk-igual-al-real/CHANGELOG_DISCORD.txt`.
- **Bitácora:** [`2026-10-22-rbk-igual-al-real`](bitacora/2026-10-22-rbk-igual-al-real/)

### 1.15 HUD de observer (`csstv_hud` 1.0.0): subido solo al servidor real, sin probar

- **2026-10-29: el relay pasa al VPS** (relay 2.0.0, plan [`2026-10-29-hud-relay-vps`](bitacora/2026-10-29-hud-relay-vps/GUIA_IMPLEMENTACION.md)): un relay para todos los servidores, administrado desde la web. Desplegado en el VPS contra staging (`hud.cmleague.lat`). **flow** ya tiene `csstv_hud` 1.1.0 (no lo tenía) apuntando al relay, en el puerto `27501`, como prueba autorizada por Daniel. Falta:
  - ~~confirmar la prueba con flow~~: **funcionó el 2026-10-29** (paquetes con la clave correcta, el HUD y el panel con datos, y la sesión en staging). Queda **prendido en flow** por decisión de Daniel (por consola está en `csstv_hud 0` desde el congelamiento del 2026-10-29, que fue por los bots y no por el HUD: ver la guía, "Incidentes"; volver a `csstv_hud 1`). Falta que kyan confirme si existe `maps/de_dust2_ob.nav` y, si no, generarlo. Cómo apagarlo si laguea: `GUIA_IMPLEMENTACION.md`, "Cómo apagar el HUD de un servidor";
  - ~~el frontend~~: hecho el 2026-10-29 ([`2026-10-29-frontend-hud`](bitacora/2026-10-29-frontend-hud/GUIA_IMPLEMENTACION.md)); falta desplegarlo con `desplegar.sh web`;
  - en el corte: la `36` en producción, el relay leyendo producción (`hud.json`) y el `.cfg` del HUD en **el real y flow** en la misma tanda, con el puerto y la clave de cada uno. El real necesita volver a tener `csstv_hud.smx` (avisarle a kyan).
- **2026-10-30: HUD versión 2** (relay 2.1.0, plan [`2026-10-30-hud-version-2`](bitacora/2026-10-30-hud-version-2/GUIA_IMPLEMENTACION.md)): el diseño del torneo de CS2 (marcador con siglas, vivos y clutch, tarjetas con foto y número de tecla, la vida que oscurece la tarjeta y la flash y el humo con franja y borde). Solo cambia lo que dibuja OBS; el plugin no. **Desplegado en el VPS el 2026-10-30** (build `ea72879c8f86-local10301427`, con cambios sin commit). Falta verlo con la SourceTV real en OBS y, después del commit, volver a desplegar para que el build lleve el nombre del commit.
- **2026-10-30: serie de mapas en el HUD** (relay 2.2.0, plan [`2026-10-30-hud-serie-mapas`](bitacora/2026-10-30-hud-serie-mapas/GUIA_IMPLEMENTACION.md)): en `/control`, BO1/BO3/BO5 y por mapa el pick y el ganador; el HUD muestra `CMLEAGUE | BO3 | Jugando en … | Pick de …` y las rayitas de mapas ganados. Probado en local y **desplegado en el VPS el 2026-10-30** (build `7b6540df4295-local10301756`, con cambios sin commit). Falta verlo en OBS y, después del commit, volver a desplegar. No toca el plugin.

- **2026-10-25:** ya no está en el servidor real (lo sacó kyan, según Daniel). Sigue en RBK con `csstv_hud "0"`.

- **Excepción pedida por Daniel el 2026-10-22:** sin pruebas en el servidor local y **solo al servidor real**. Desde el 2026-10-23 RBK también lo tiene (1.1.0), con `csstv_hud "0"`.
- **Subido el 2026-10-22** al servidor real (`SFTP_CSS_*`), verificado bajándolo de nuevo:
  - `addons/sourcemod/plugins/csstv_hud.smx` (14738 bytes, md5 `72645cac9e61aa5ad768586eee72d06d`).
  - `cfg/sourcemod/csstv_hud.cfg` con `csstv_hud "1"`, la clave (`HUD_RELAY_KEY` del `.env`) y **el host y el puerto vacíos**: no manda nada hasta cargarlos.
  - Usa la extensión Socket 3.0.1 que ya estaba (`socket.ext.so`, el mismo binario que en RBK).
- Se carga en el próximo cambio de mapa. Es un plugin aparte: cargarlo con `sm plugins load csstv_hud` no cancela partidas.
- **Para probar:** `csstv_hud_host` y `csstv_hud_port` con la dirección de playit.gg del streamer (en la consola y en el cfg) y `csstv_hud_status`.
- **Relay y HUD (`hud/relay/` 1.0.0): hechos el 2026-10-22**, probados solo en local con la partida simulada (`pnpm simular`): 16 pruebas, tipos y `relay.exe` armado y probado. Falta probarlos con el servidor real y playit. Guía del streamer en [`hud/relay/README.md`](../hud/relay/README.md).
  - `relay.exe` no se versiona: se arma con `pnpm build:exe` y se le pasa al streamer junto con la clave (`HUD_RELAY_KEY`).
  - **En qué se apartó del plan:** en la [guía de implementación](bitacora/2026-10-22-hud-observer/GUIA_IMPLEMENTACION.md) (documentación y guía escritas el 2026-10-23).
  - **Falta ver con la SourceTV real:** cómo ocultar las barras de espectador de CS:S debajo del HUD.
- **Íconos en el feed (`csstv_hud` 1.1.0 y relay 1.1.0): hechos el 2026-10-23.** El feed usa los íconos de ClientMod y sus agregados (asistencia, flash, wallbang, ciego, humo y no scope).
  - **`csstv_hud.smx` 1.1.0 subido el 2026-10-23 al servidor real y a RBK** (md5 `cce849f760bbef2b5d038a992c96c4bf`), verificado bajándolo de nuevo. Se carga en el próximo cambio de mapa. **RBK ya tiene el plugin**, con `csstv_hud "0"` y sin host ni clave.
  - Daniel lo probó en una transmisión el 2026-10-23: funciona bien.
  - **Relay 1.2.0 (2026-10-23):** el feed baja a `top: 122px` para quedar debajo de la barra negra del espectador del juego, y las tarjetas de los jugadores también usan íconos (arma, granadas, chaleco, C4 y el kit, que sale de `cs.ttf`). Falta pasarle al streamer el `relay.exe` 1.2.0.
  - Bitácora: [`2026-10-23-hud-iconos-feed`](bitacora/2026-10-23-hud-iconos-feed/).
- **Decidido el 2026-10-23 (Daniel):** la transmisión combina el HUD del juego con el nuestro. Así se sigue viendo el nombre del jugador mirado, en la barra de abajo del espectador. El deathnotice del juego se apaga.
- **Descartado por ahora (Daniel, 2026-10-23):** que el HUD siga solo al jugador que mira el observer (binds con `spec_player` y el log de la consola) y ocultar la barra superior del espectador (`hidepanel specgui` o un `spectator.res` en `cstrike_custom/`). Están analizados en la conversación del 2026-10-23 y no se tocan por ahora.
- **Si algo falla:** `csstv_hud 0` lo apaga al instante.
- **Bitácora:** [`2026-10-22-hud-observer`](bitacora/2026-10-22-hud-observer/)

### 1.16 Clips automáticos (reporter 2.5.0): verificar en los dos servidores

- **Qué es:** el servidor anota las jugadas destacadas de cada ronda (ace, 4k, 3k y clutches ganados) con los ticks de la demo de cada kill, y la base las clasifica, ordena y aplica los topes (2 por jugador y 10 por partida, configurables por el admin). Todavía no hay video.
- **Desplegado el 2026-10-23:** la migración `20261023120000_clips.sql` en la base (la aplicó Daniel), el reporter 2.5.0 genérico en el servidor real y el licenciado en RBK, y `csstv_clips "1"` en el cfg de los dos. Se carga en el próximo cambio de mapa. Probado con bots contra la Supabase local.
- **Verificar en cada servidor**, después del cambio de mapa:
  - `sm plugins list` con la 2.5.0;
  - registros en `match_clips` y `tickrate` en el primer mix real;
  - en RBK, por SFTP, los logs sin errores.
- **Falta:**
  - el backend (`GET /api/v1/matches/{id}/clips` y `/admin/clips/config`) y el replanteo `26` salen con el corte;
  - la galería en el frontend nuevo (contrato, sección 8g) y publicar `CHANGELOG_DISCORD.txt` cuando esté;
  - **fase C (video):** la **prueba de concepto (C1) está hecha** en la PC de Daniel (2026-10-23, [`2026-10-23-clips-video`](bitacora/2026-10-23-clips-video/)): lector de demos validado, render automático a 720p y 1080p, subida a R2. Falta probarla en el portátil. La **grabación automática (C2)** está aprobada e implementada ([`2026-10-23-clips-render-automatico`](bitacora/2026-10-23-clips-render-automatico/)); falta la prueba con el juego y desplegar. Ver el punto 1.17.
- **Bitácora:** [`2026-10-22-clips-automaticos`](bitacora/2026-10-22-clips-automaticos/)

### 1.17 Video de los clips (fase C): grabación automática implementada, falta probar con el juego y desplegar

- **C1, prueba de concepto (hecha el 2026-10-23, sin commit):** `render/` (`leer_demo.py`, `render_clip.py`, `r2.py`, `config.example.json`). Graba una jugada de una demo con una copia del cliente ClientMod (`D:\CMLeague_Render\ClientMod`) y FFmpeg, sin intervención salvo un aviso de UAC. Corre como administrador y maneja el juego escribiendo en su consola (todo lo demás falla: ver la documentación). 12,2 s de video: 5,1 MB y 82 s a 720p; 8,7 MB y 119 s a 1080p, en la PC de Daniel.
  - Los primeros cuadros sin el arma y los nombres con comillas se resolvieron en C2 (medio segundo de más que se descarta; las comillas quedan `skipped`). La prueba en el portátil pasa al paso 6 de C2.
- **C2, grabación automática (aprobada e implementada el 2026-10-23; base, Worker y Drive en producción; falta el portátil):**
  - **Qué hace:** tarea programada cada 10 min (`render/procesar.py`) que toma las jugadas visibles sin video, baja la demo, graba una partida por sesión, sube cada video a R2 (15 días) y a Google Drive (siempre), lo ata a su fila de `match_clips` y borra lo local.
  - **Piezas:**
    - la migración `20261023180000_clips_video.sql`, con la `26` y su inversa actualizadas;
    - el Worker `cloudflare/clips-worker`;
    - `video` en `GET /api/v1/matches/{id}/clips` (contrato 8g);
    - `render/drive.py` y `instalar_tarea.ps1`.
  - **Probado en local:** la base (62 pruebas), el desfase contra la demo de tuscan, `procesar.py` de punta a punta con la grabación simulada y subidas reales a R2, el Worker con `wrangler dev` (17) y el backend (291 unitarias y 104 de integración).
  - **Falta, en orden** (pasos en la [guía](bitacora/2026-10-23-clips-render-automatico/GUIA_IMPLEMENTACION.md)):
    1. ~~la prueba con el juego de verdad~~ (hecha el 2026-10-23 en la PC de Daniel: 4 videos bien al tercer intento; ver los incidentes de la guía);
    2. ~~desplegar el Worker y cargar `CLIPS_BASE_URL`~~ (hecho el 2026-10-23: `https://cmleague-clips.cmleague.workers.dev`, verificado con un video de prueba);
    3. ~~el proyecto de Google Cloud y `drive_login.py`~~ (hecho el 2026-10-23: app "En producción", token en el `.env`, `drive.py prueba` OK; falta `"drive": true` en `config.json`);
    4. ~~la migración en producción y el token de render~~ (hecho el 2026-10-23: `RENDER_*` en el `.env`, verificado con un token inventado (401) y `match_clip_list` público);
    5. el portátil (Daniel instaló un ClientMod limpio): copiar los mapas de la liga, `render/`, Python de python.org, FFmpeg, un `.env` reducido (`RENDER_*`, `CF_*_CLIPS`, `GOOGLE_*`) y `config.json` con sus rutas; abrir el juego una vez a mano; medir una jugada a 1080p;
    6. `instalar_tarea.ps1` en el portátil (no en la PC: `render/config.json` de la PC ya está en 1080p con Drive, para pruebas).
  - **Después:** el primer mix real con la 2.5.0 (clips detectados por el plugin, clutches reales, el desfase real con `tv_delay`) y su video por el Worker y en Drive.
- **Grabar con el CS:S v34 normal (2026-11-04, commiteado en `feat/frontend-fase-1`):** `"client": "v34"` en `render/config.json` abre `hl2.exe` directo, sin el launcher de ClientMod (Daniel sospecha que el launcher es lo que hace fallar los clips). Instalado en el portátil en `C:\Program Files (x86)\CSS v34 eXpandedCS`. **Probado en la PC de Daniel el 2026-11-13** (`E:\CSS v34 eXpandedCS`), con dos arreglos (commiteados en `main` el 2026-11-13): la consola se abre con la K (`bind "k" "toggleconsole"`) y, al cargar la demo, Ctrl cierra el control del espectador. **Falta:** llevar `render/` al portátil, configurarlo (paso 3b de `render/CONFIGURAR_PORTATIL.md`), grabar una jugada y ver si los polígonos se siguen deformando. Bitácora [`2026-11-04-render-sin-launcher`](bitacora/2026-11-04-render-sin-launcher/).
- **Cuentas:** los videos de los clips van al R2 de la **cuenta de Cloudflare de Daniel** (variables `CF_*_CLIPS` en el `.env`, conexión probada); las demos se quedan en la cuenta de kyan. YouTube se descartó.
- **Bitácora:** [`2026-10-23-clips-video`](bitacora/2026-10-23-clips-video/) y [`2026-10-23-clips-render-automatico`](bitacora/2026-10-23-clips-render-automatico/)

### 1.18 Medio tiempo de 3 segundos: verificar en un mix real

- **Aplicado el 2026-10-24** en el servidor real (`SFTP_CSS_*`) y en RBK (`SERVER1_*`): `csstv_halftime_delay "3.0"` (antes `"5.0"`, con el que el marcador volvía a 0 en el medio tiempo). Verificado releyendo el cfg de cada uno.
- Entra en el próximo cambio de mapa; no se recargó el plugin.
- **Falta:** ver en el próximo mix de cada servidor que el cambio de lados conserva el marcador, y publicar `bitacora/2026-10-24-medio-tiempo-3s/CHANGELOG_DISCORD.txt`.
- **Bitácora:** [`2026-10-24-medio-tiempo-3s`](bitacora/2026-10-24-medio-tiempo-3s/)

### 1.19 Contraseña del servidor (`csstv_password` 1.0.0): verificar en los dos servidores

- **Subido el 2026-10-25** al servidor real (`SFTP_CSS_*`) y a RBK (`SERVER1_*`): `addons/sourcemod/plugins/csstv_password.smx` (md5 `b5329c68684f643457b2e3dd503620cd`, el mismo en los dos, sin licencia) y `cfg/sourcemod/csstv_password.cfg`. Verificado bajándolos de nuevo. Se carga en el próximo cambio de mapa; no se recargó nada.
- `!pw <contraseña>`, `!npw` y `!rpw` con flag `b` (moderadores y admins). Solo quien la puso ve el valor. Se mantiene entre mapas; con un reinicio vuelve la del `server.cfg`.
- **Ojo en el servidor real:** su `server.cfg` tiene una contraseña de siempre. Después de un `!npw`, el servidor queda **abierto** hasta el próximo reinicio o hasta un `!pw`.
- **Falta verificar** en cada servidor después del cambio de mapa: `sm plugins list` (`CSSTV Password (1.0.0)`), un `!rpw` y conectarse con otro cliente con y sin la contraseña, y un `!npw`. Publicar `bitacora/2026-10-25-plugin-password/CHANGELOG_DISCORD.txt`.
- **Si algo falla:** `csstv_pw_enabled 0` (en la consola y en el cfg) o mover el `.smx` a `plugins/disabled/`.
- **Encontrado al desplegar:** en el servidor real **no está `csstv_hud.smx`** (ni en `plugins/` ni en `disabled/`), aunque el punto 1.15 dice que se subió la 1.1.0. Su cfg sí está, modificado el 2026-10-24 desde el panel. En RBK sí está. Según Daniel (2026-10-25), lo sacó kyan.
- **`!calladmin` con la contraseña actual (`csstv_calladmin` 1.1.0): subido el 2026-10-25 al servidor real y a RBK** (md5 `68272891142181ede191604b122e9827`; la 1.0.1 quedó en `plugins/disabled/` y el cfg viejo en `csstv_calladmin.cfg.bak_20261025`). El connect del reporte lleva el `sv_password` de ese momento, y `csstv_calladmin_address` quedó solo con IP:puerto. **Falta verificar** después del cambio de mapa: `sm plugins list` (`CSSTV CallAdmin (1.1.0)`) y un `!calladmin` de prueba después de un `!rpw`. Bitácora: [`2026-10-25-calladmin-password-actual`](bitacora/2026-10-25-calladmin-password-actual/).
- **Bitácora:** [`2026-10-25-plugin-password`](bitacora/2026-10-25-plugin-password/)

### 1.20 Fichas que perdieron el vínculo con su cuenta: se arreglan en el corte

- **10 fichas** con el reclamo aprobado y sin cuenta en producción: juanma, Lukas, vodka, notions, instt, rbk, odreaz, daniloev, always y aksev. Causa probable: el panel de admin viejo vaciaba `players.user_id` al editar una ficha con el buscador de cuentas filtrado.
- **Hecho el 2026-10-25 (local):** la migración `15` las vincula en el corte y la base local ya está corregida.
- **La web vieja no se toca** (Daniel, 2026-10-25): hasta el corte su panel puede desvincular más fichas al editarlas; la `15` también las levanta si el reclamo sigue aprobado. Opcional, con OK de Daniel: vincular las 10 en producción antes del corte.
- **Bitácora:** [`2026-10-25-vinculos-perdidos`](bitacora/2026-10-25-vinculos-perdidos/)

### 1.21 Tasas de red coherentes: verificar en los dos servidores

- **Aplicado el 2026-10-27** en el `cfg/server.cfg` del servidor real (`SFTP_CSS_*`) y de RBK (`SERVER1_*`): `sv_minupdaterate 100`, `sv_maxupdaterate 101`, `sv_mincmdrate 100` y `sv_maxcmdrate 101` (antes 101 / 100 / 101 / 100). Verificado releyendo el archivo de cada uno.
- Entra en el próximo cambio de mapa; no se recargó nada.
- **Falta:** después del cambio de mapa, ver en la consola de cada servidor que las cuatro cvars dan 100, 101, 100 y 101.
- **Bitácora:** [`2026-10-27-tasas-coherentes`](bitacora/2026-10-27-tasas-coherentes/)

### 1.22 Servidor de flow (CMLeague #3, hoy #2): pasarle el paquete

- **Armado el 2026-10-27** en `flow/` (raíz del repo, fuera de git): SourceMod 1.10, Metamod, Stripper, los plugins del #1 más los que solo tiene RBK, los cfgs de partida, `LEEME.txt` y el reporter 2.5.0 **licenciado** (UUID `7b01c85b-bc3e-4aa3-9ab5-3c2044157034`, md5 `0697263ae530ab2cf4ae2a3e7ce92281`). Sin Accelerator, sin los plugins de Extreme Host y sin mapas.
- **Instalado por flow** (verificado por SFTP el 2026-10-28: `csstv_reporter.smx` de 116417 bytes, el licenciado). Falta verificar que `game_servers.last_seen_at` de flow se actualice.
- **Acceso a flow por SFTP** (`SERVER2_*` del `.env`, verificado el 2026-10-28), sin panel ni consola: cada despliegue del plugin a los servidores incluye subirle a flow su build licenciado por SFTP. Lo que necesite la consola o la línea de arranque se le pide a flow.
- **Encontrado al armarlo:** el #1 ya no tiene `Anti_Wallhack_Lite`, `soft_detector` (con su extensión), `SendFileExploitFixV3.3`, `clientmod_emulator`, `convar_detector`, `spectatorswitch` ni `csstv_hud` (no están en `disabled/` y no hay registro). RBK sí. `CLAUDE.md` pide `Anti_Wallhack_Lite` en todos: falta averiguar quién los sacó y volver a dejar el #1 igual.
- **Bitácora:** [`2026-10-27-servidor-flow`](bitacora/2026-10-27-servidor-flow/)

### 1.23 VIP: migración aplicada en producción; falta cargar los VIP

- **Qué es:** saber en la base quién es VIP y hasta cuándo (sin fecha de fin = lifetime), antes del corte. Migración `supabase/migrations/20261028120000_vip.sql` (en `feat/backend-api-fase-1`, sin commit): tabla `vip_memberships`, `is_vip()`, `admin_vip_grant` y `admin_vip_revoke` (solo admins; Kyan es admin) y las vistas `vip_status` y `vip_public`. No toca nada de la web vieja.
- **Probada en local (2026-10-28):** 45 pruebas sobre el esquema de producción ([`pruebas/vip_produccion.sql`](bitacora/2026-10-28-vip-fase-0/pruebas/vip_produccion.sql)), re-ejecutable; con el replanteo encima, 49 pruebas de la `32`.
- **Aplicada en producción el 2026-10-28** (la corrió Daniel en el SQL Editor).
- **API hecha en local (2026-10-28)**, sin commit: `GET /api/v1/admin/vips`, `GET` y `POST /api/v1/admin/users/{id}/vip`, `POST /api/v1/admin/users/{id}/vip/revoke` y `vip` en `/me/profile`, la ficha, `GET /players`, el ranking, el comparador y `GET /admin/users`. Sale con la web nueva.
- **Falta:**
  1. ~~Aplicarla en producción~~ (hecho el 2026-10-28).
  2. Comprobar: `select count(*) from vip_memberships;` da 0 y `select is_vip('<uuid de una cuenta>');` da `false`.
  3. Cargar los VIP de Kyan, todos lifetime, con [`pruebas/carga_inicial_vip.sql`](bitacora/2026-10-28-vip-fase-0/pruebas/carga_inicial_vip.sql) en el SQL Editor (ahí no hay sesión de admin, así que `admin_vip_grant` rechaza; el script hace un `insert` con `source = 'import'`). Busca por el nick de la ficha, como los links de la web vieja:
     - **Actualizado el 2026-10-29:** los cuatro van en la misma lista con su fecha de compra (`starts_at` a la medianoche de Colombia de ese día) y lo que pagaron en la nota. Una ficha sin cuenta se salta con un aviso `PENDIENTE` en lugar de abortar, y a quien ya se cargó solo le corrige la fecha: se corre el mismo archivo entero cada vez. Probado en local con rollback (dos corridas).
     - **Ahora:** `romanxz` (romanzera) y `shoxmeister` (cypee-thor).
     - **Cuando creen su cuenta y vinculen su SteamID:** `instt` (uriel) y `sandeerz`. El VIP es de la cuenta: sin cuenta no se puede dar.
  4. Volcar el esquema con `supabase/schema/volcar.sh 20261028120000`, para que la base local parta de producción con la tabla.
- **En el corte:** el replanteo `32` suma los avisos (`vip_granted` y `vip_revoked`). Después del corte no volver a correr la migración: les saca los avisos a dar y quitar.
- **Bitácora:** [`2026-10-28-vip-fase-0`](bitacora/2026-10-28-vip-fase-0/)

### 1.24 Clips VIP y reprocesar: aplicar la migración en producción

- **Qué es:** los VIP no cuentan en el top de 5 clips del mix y suman sus 3 mejores jugadas aparte (VIP que tenían cuando se jugó el mix). Un admin puede mandar a grabar de nuevo un clip con errores: sale en Discord recién con su "Bien".
- **Hecho en local (2026-10-28)**, sin commit: migración `supabase/migrations/20261028180000_clips_vip_reprocesar.sql`, la `26` y la `28` del replanteo, la API y `render/procesar.py`.
- **Falta:**
  1. Comprobar `select per_match, per_player from clip_config;` en producción (`per_match` tiene que ser 5).
  2. Aplicar la migración en el SQL Editor.
  3. Bajar `render/procesar.py` al portátil (nombre " (reproceso N)" en Drive).
  4. Publicar el changelog: `bitacora/2026-10-28-clips-vip-y-reprocesar/CHANGELOG_DISCORD.txt`.
- **Reprocesar antes de la web nueva:** desde el SQL Editor, con las consultas de la guía. La web vieja no lo tiene.
- **Bitácora:** [`2026-10-28-clips-vip-y-reprocesar`](bitacora/2026-10-28-clips-vip-y-reprocesar/)

### 1.25 Demos de RBK a R2: cancelado (RBK dado de baja el 2026-10-29)

- **Desplegado el 2026-10-26:**
  - Worker `v34frag-demos` versión `1475d128`, con el secreto `PTERO_KEY_edbee7d6` (la key del panel de RBK, `SERVER1_PANEL_API_KEY` en el `.env`).
  - En producción, `game_servers.panel_server_id = 'edbee7d6'` para RBK.
  - En RBK (`SERVER1_*`), `csstv_demo "1"`, con la copia `csstv_reporter.cfg.bak_20261026`. Se aplica en el próximo cambio de mapa.
- RBK ya tenía `+tv_enable 1 +tv_port 27063` en el arranque del panel. Nuestro servidor no cambia.
- **Cancelado el 2026-10-29** (RBK dejó de usarse). **Limpiado el 2026-11-03:** se borró el secreto `PTERO_KEY_edbee7d6` del Worker, su key de `cloudflare/demo-worker/scripts/dev-vars.py` y las variables `SERVER1_*` del `.env`. Lo que faltaba era, con el primer mix de RBK: ver `Grabando demo` en su log, `demo_status = 'uploaded'` y la descarga desde la partida. Con el siguiente del real, que su demo suba como siempre. Publicar `bitacora/2026-10-26-demos-rbk/CHANGELOG_DISCORD.txt`.
- **Si algo falla:** `csstv_demo "0"` en RBK. Pasos completos en la [guía](bitacora/2026-10-26-demos-rbk/GUIA_IMPLEMENTACION.md).

### 1.26 Equipo y Torneos en la API (replanteo `33`): falta el frontend

- **Hecho el 2026-10-28 (local) y commiteado en `feat/backend-api-fase-1` (sin push):** replanteo `33`, API y pruebas (45 SQL, 353 unitarias y 150 de integración). Bitácora: [`2026-10-28-equipo-torneos-api`](bitacora/2026-10-28-equipo-torneos-api/).
- **Contrato para el frontend:** [`contrato-frontend-equipo-torneos.md`](../contrato-frontend-equipo-torneos.md). Rompe la inscripción a torneos (`{ active, subs }`) y saca `players_min`/`players_max`.
- **Falta:**
  - ~~Cargar los replanteos `31`, `32` y `33` en staging y redesplegar la API del VPS~~: **hecho el 2026-10-29** (staging tiene del `01` al `36` y las migraciones hasta `20261028200000`; API `91498a41bca2`). Ver [`2026-10-29-hud-relay-vps`](bitacora/2026-10-29-hud-relay-vps/GUIA_IMPLEMENTACION.md).
  - Que el frontend adopte la inscripción nueva y los campos nuevos.
  - Publicar `bitacora/2026-10-28-equipo-torneos-api/CHANGELOG_DISCORD.txt` cuando llegue a producción (poner la versión).
- No toca el plugin: nada que subir al servidor real, a RBK ni a flow.
- **Problemas del entorno vistos al probar:**
  - En `v34frag-backend` los `.sql` del checkout tenían CRLF y el replanteo `04` fallaba al cargar; se pasaron a LF en la copia de trabajo (sin cambios en Git).
  - `pruebas/correr.sh` se corta en la prueba `por STEAM_0 del adicional…` de `pruebas/23_whois.sql`, que falla por su cuenta. Sin investigar.

### 1.27 Demos y clips de los servidores externos (flow por SFTP): falta desplegar

- **Qué es:** el Worker de demos prueba primero la API del panel de cada servidor; si no tiene key o el panel no deja entrar, la demo pasa a una tarea de SFTP en el VPS que la sube a R2. Así flow, que no tiene API key, tiene demos y clips con video.
- **Hecho el 2026-10-28 y commiteado** (`6b770cc` en `feat/backend-api-fase-1`, mezclado en `feat/frontend-fase-1` con `411bca8`): migración `20261028200000_demos_servidores_externos.sql`, el Worker y la tarea (`src/jobs/demos-sftp.ts`). Sin commit: `deploy/vps/` (unidades `cmleague-demos.*`, `demos.env.example`, `demos-sftp.json.example`), `build.mjs`, `build-check.mjs`, `desplegar.sh` y `preparar.sh`.
- **Falta, en este orden:**
  1. Aplicar la migración en el SQL Editor y cargar `panel_server_id = 'f337a7d9'` y `panel_url` de flow (RBK ya tiene `edbee7d6`).
  2. Desplegar el Worker desde un árbol que tenga `6b770cc` (no hace falta secreto nuevo).
  3. VPS: `demos.env` y `demos-sftp.json` en `/etc/cmleague/`, desplegar la API (sube `demos-sftp.mjs`) y `systemctl enable --now cmleague-demos.timer`.
  4. flow: **`csstv_demo "1"` ya está subido por SFTP (2026-10-28, respaldo en `csstv_reporter.cfg.bak`)** y se toma en el próximo cambio de mapa. Falta SourceTV: pedirle a flow `+tv_enable 1 +tv_port <puerto>` en su arranque y cargar ese `tv_port` en Admin › Servidores. Mientras los pasos 1 a 3 no estén hechos, las demos se acumulan en `csstv_demos/` de flow (`csstv_demo_keep "50"`).
  5. Ver el primer mix de flow llegar a R2 y sus clips grabarse.
- **Estado al 2026-10-29 02:10 UTC:** la migración, el Worker y el timer del VPS ya están andando. SourceTV de flow graba (`flow-20261028T222354-0bbb.dem`, 50,7 MB, partida `cfd14dcb-…`, `pending` con `demo_via = sftp`). **Bloqueo:** el host de flow (`panel-mvzg.com`, `190.104.34.3`) no contesta en ningún puerto a la IP del VPS (`148.113.148.184`), aunque desde la PC de Daniel conecta. Error de la tarea: `SFTP: Timed out while waiting for handshake`. Hay que pedirle a flow que habilite esa IP en su firewall (al menos el puerto 2022). Los servidores de ExtremeHost (#1 y RBK) sí responden desde el VPS.
- **Mientras tanto, a mano:** la demo de esa partida la bajó Daniel desde el panel de flow y la subió a R2 (`demos/2026/10/flow-20261028T222354-0bbb.dem`, 50.707.873 bytes, igual que en flow). Después se marcó con `demo_mark('uploaded')` (`uploaded` a las 03:01 UTC; sus 15 clips quedaron en la cola del bot). Antes de eso, el VPS ya le había gastado los intentos (`demo_attempts` 7), pero `demo_mark` acepta `uploaded` también sobre `missing`. La demo sigue en `csstv_demos/` de flow porque no se borró a mano. Hacia las 02:35 UTC flow tampoco respondía desde la PC de Daniel (puertos 2022, 443 y 8080): falta preguntarle si bloqueó esa IP.
- **Resuelto el 2026-10-29:** flow habilitó la IP del VPS. Desde entonces el VPS subió solo las demos de tuscan (41,6 MB), mirage (9,0 MB) y mirage (55,8 MB). El SFTP de flow baja a unos 52-60 KB/s: una demo de 50 MB tarda unos 15 minutos. Con `TimeoutStartSec=900`, systemd cortaba la corrida a mitad de una demo, así que se subió a `3600` en `deploy/vps/cmleague-demos.service` y en el VPS (05:00 UTC, sin commit). Falta preguntarle a flow si su SFTP tiene un límite de velocidad.
- **Bitácora:** [`2026-10-28-demos-servidores-externos`](bitacora/2026-10-28-demos-servidores-externos/)

### 1.28 Días como VIP: aplicar la migración en producción

- **Qué es:** `active_since` y `days_active` en la vista `vip_status`: cuántos días lleva cada cuenta como VIP sin cortes (lifetime incluido), en fechas de Colombia. Migración `supabase/migrations/20261029120000_vip_dias.sql`, sin commit. Solo redefine la vista: no toca `admin_vip_grant` ni `admin_vip_revoke`, así que se puede correr también después del corte.
- **Probada en local (2026-10-29):** 7 pruebas ([`pruebas/vip_dias.sql`](bitacora/2026-10-29-vip-dias/pruebas/vip_dias.sql)) y las 45 de la fase 0 siguen en verde.
- **Falta:**
  1. Aplicarla en producción (SQL Editor). No va a los servidores (real, RBK y flow): no toca el plugin.
  2. ~~Fechas reales de la carga inicial~~: hecho el 2026-10-29. Daniel pasó las fechas de compra (uriel, cypee-thor y roman el 2026-10-26; sandeerz el 2026-10-27) y [`carga_inicial_vip.sql`](bitacora/2026-10-28-vip-fase-0/pruebas/carga_inicial_vip.sql) ahora carga cada uno desde ese día (o le corrige la fecha si ya estaba cargado). Ver el punto 1.23.
  3. Exponer `days_active` en la API (`/admin/vips`, `/admin/users/{id}/vip`, `/me/profile`) y en el frontend, cuando Daniel lo pida.
- **Bitácora:** [`2026-10-29-vip-dias`](bitacora/2026-10-29-vip-dias/)

### 1.29 Reinicio total de una temporada (replanteo `37`): desplegado en staging, falta el corte

- **Qué es:** opción "Reiniciar también a los que están debajo del piso" en Administración › Temporadas (activa y próxima). Con ella, al cerrar la temporada los de debajo del piso también se acercan al piso con el mismo porcentaje; con 0 %, todos quedan en el piso (reinicio total). Columna `reset_all` en `season_config` y `seasons`.
- **Hecho el 2026-10-29 y commiteado en `feat/frontend-fase-1` (`e529dce`):** replanteo `37` con su inversa y 23 pruebas SQL, API (`reset_all` en temporadas, configuración, `PATCH` y vista previa), contrato y frontend (un checkbox en la tarjeta del reinicio). En el backend, 392 pruebas unitarias y las 9 de integración de temporadas; en el frontend, 342.
- **Falta:**
  1. ~~Cargar la `37` en staging y redesplegar la API y el frontend del VPS~~: **hecho el 2026-10-29** (staging tiene del `01` al `37`; API y web `e529dceeb4ab`). Sin la `37`, esta API falla en temporadas (lee `reset_all`).
  2. En el corte, la `37` va después de la `36` (punto 1.5).
  3. Probarlo en el navegador contra staging: marcar la opción, guardar y ver la vista previa del cierre.
- No toca el plugin: nada que subir al servidor real, a RBK ni a flow.
- **Bitácora:** [`2026-10-29-temporada-reinicio-total`](bitacora/2026-10-29-temporada-reinicio-total/)

### 1.30 IPs de los jugadores (reporter 2.6.0): desplegado, falta verificar

- **Qué es:** el reporter guarda la IP de cada entrada al servidor (con el SteamID validado) y cuenta los intentos de conexión por IP (también los que no validan el SteamID), en lotes cada 60 segundos. Solo los admins las ven, en Administración › Jugadores, con las otras fichas que usaron la misma IP.
- **Hecho y commiteado el 2026-10-29 (`85f7fc2`):** migración de producción `supabase/migrations/20261029180000_ips_jugadores.sql` (20 pruebas), replanteo `38` (6 pruebas, con su inversa), reporter 2.6.0 (probado en el servidor local contra la Supabase local), API (3 de integración) y frontend.
- **Desplegado el 2026-10-29:** la migración en producción y en staging, la `38` en staging, la API y la web `85f7fc23653b` en el VPS, y el reporter 2.6.0 con `csstv_ips "1"` en **el real, RBK y flow** (genérico al real y licenciado a RBK y flow). El plugin se carga en el próximo cambio de mapa de cada servidor.
- **Falta:**
  1. En el corte, la `38` va después de la `37` (punto 1.5).
  2. Verificar con el primer jugador que entre: sin `IPs: no se pudieron registrar` en el log y filas en `player_ips`.
  3. Publicar `bitacora/2026-10-29-ips-jugadores/CHANGELOG_DISCORD.txt`.
  4. **Reporter 2.6.1** (pico y copia a disco de los intentos): desplegado el 2026-10-29. La migración `20261029200000_ips_intentos_hora.sql` está en producción y en staging, y el plugin en **el real, RBK y flow**. Falta verificar en cada uno, después de su cambio de mapa, que el log diga 2.6.1 y que no aparezca `IPs: no se pudieron registrar`.
- **Bitácora:** [`2026-10-29-ips-jugadores`](bitacora/2026-10-29-ips-jugadores/)

### 1.31 Datos para las medallas (reporter 2.7.0): desplegado, falta verificar

- **Qué es:** el reporter cuenta kills y HS por arma, clutchs (1v1 a 1v5 e intentos), rondas sobrevividas, ganadas de CT y de T, pistolas, ecos, bombas explotadas y el equipamiento de cada ronda. La base de producción lo guarda en `match_round_log` y `match_player_extra` para que la web nueva tenga datos desde antes del corte. La web vieja no cambia.
- **Hecho el 2026-10-29:** migración `supabase/migrations/20261029210000_medallas_datos.sql`, **aplicada en producción, staging y local** (17 pruebas en las tres). Reporter 2.7.0 probado con bots en el servidor local.
- **Desplegado el 2026-10-29** en **el real y flow** (genérico md5 `1f74ced7`, flow licenciado `f02def68`; la 2.6.1 en `plugins/disabled/`). RBK no, porque dejó de usarse. Se carga en el próximo cambio de mapa.
- **Falta:**
  1. Verificar el primer mix de cada servidor (consulta en la guía) y publicar el changelog.
  2. Lo que sigue de las medallas está en `INVESTIGACION.md`: el motor que las otorga, el modelo (clave y nivel) y las preguntas abiertas (MVP, clutch desde 1v1, umbrales de eco, cuándo se calculan).
- **Bitácora:** [`2026-10-29-medallas-datos`](bitacora/2026-10-29-medallas-datos/)

### 1.32 Clips con la cámara en otro jugador y el menú al final: falta el portátil y el reproceso

- **Qué pasaba:** los dos 3k de "New™ always" en de_cbble (mix de flow del 2026-10-29) salieron desde los ojos de Vodka, y el de la última ronda terminaba con el menú del juego.
- **Hecho el 2026-10-29 (sin commit):** `render/leer_demo.py` (el largo de `svc_UpdateStringTable` es de 16 bits: con 20 no veía a los que se reconectan), `render/render_clip.py` y `render/procesar.py` (los tramos no pasan del final de la demo). Probado con la demo; sin probar en el juego.
- **Falta:**
  1. Llevar `render/` al portátil (con la tarea desactivada).
  2. Después, y no antes, reprocesar los dos clips con `bitacora/2026-10-29-clips-pov-y-final-demo/pruebas/reprocesar_cbble.sql`, revisarlos en Drive y aprobarlos.
     - El primer reproceso (2026-10-30) dejó bien la cámara, pero el 3k de la ronda 29 no mostraba la última kill.
     - Con el render que llega al último tick y congela el cuadro: aprobar el de la ronda 18 y reprocesar otra vez el de la 29 (final del mismo `.sql`).
  3. ~~Plugin: que la demo siga grabando después del final~~: hecho en la 2.7.0 (punto 1.33). Los dos clips se aprobaron así: el de la ronda 29 queda sin la última kill.
- **Bitácora:** [`2026-10-29-clips-pov-y-final-demo`](bitacora/2026-10-29-clips-pov-y-final-demo/)

### 1.33 La demo sigue grabando 5 s después del final del mix (reporter 2.7.1): desplegado, falta verificar

- **Qué es:** `FinishMatch` corta la demo 5 s después (`Demo_StopLater`), para que la última kill del mix se vea en los clips.
- **Desplegado el 2026-10-30 como 2.7.1** en **el real y flow** (genérico md5 `9418edaa`, flow licenciado `087ffe0b`; la 2.7.0 en `plugins/disabled/`). La 2.7.0 se había desplegado con builds anteriores a este cambio: Daniel lo notó en su clutch de la última ronda del mix de tuscan en flow (2026-10-30). Se carga en el próximo cambio de mapa.
- **Falta:**
  1. Verificar el primer mix de cada servidor: el log dice 2.7.1 y la demo llega unos 5 s después del final.
  2. Publicar el changelog.
  3. El clip de ese mix (`569f24cc`, daniloev, ronda 29) necesita el render nuevo del punto 1.32 y un reproceso: su demo ya quedó cortada.
- **Bitácora:** [`2026-10-29-demo-segundos-finales`](bitacora/2026-10-29-demo-segundos-finales/)

### 1.34 Clips de nuke que fallaron por una kill justo después del salto: falta el portátil y el reproceso

- **Qué pasaba:** los 6 clips de nuke_old_blue_ep (`flow-20261029T210433-5ce4`, 2026-10-30) quedaron `failed` con "la demo pasó de largo el tick 70272 (3 veces)". El control miraba la primera kill de cualquiera después del salto, y había una 1,5 s después.
- **Hecho el 2026-10-30 (sin commit):** `render/render_clip.py` mira la primera kill desde 2,5 s después del salto (`SEEK_SLACK_SECONDS`). Probado con la demo; sin probar en el juego.
- **Falta:**
  1. Llevar `render/` al portátil.
  2. Con la confirmación de Daniel, devolver los clips a la cola con `bitacora/2026-10-30-render-kill-cerca-del-salto/pruebas/reprocesar_nuke.sql` y revisar que queden `done`.
- **Bitácora:** [`2026-10-30-render-kill-cerca-del-salto`](bitacora/2026-10-30-render-kill-cerca-del-salto/)

### 1.35 Clips de dust2 que fallaron por una línea de consola larga: falta el portátil y el reproceso

- **Qué pasaba:** los 5 clips del mix de dust2_ob de GO TO KNOW contra New™ (`flow-20261029T234042-496d`) fallaron dos veces con "no apareció 'CML_PASO_14'": la consola corta la línea en unos 255 caracteres y ese paso medía 259 (la cámara llega a «New™ CH1LI» desde un jugador de nombre largo).
- **Hecho el 2026-10-30 (sin commit):** `render/render_clip.py` parte en varias líneas los pasos de más de 250 caracteres (`console_lines`). Probado con la demo; sin probar en el juego.
- **Falta:**
  1. Llevar `render/` al portátil.
  2. Con la confirmación de Daniel, devolver los clips a la cola con `bitacora/2026-10-30-render-linea-consola-larga/pruebas/reprocesar_dust2.sql` y revisar que queden `done`.
- **Bitácora:** [`2026-10-30-render-linea-consola-larga`](bitacora/2026-10-30-render-linea-consola-larga/)

### 1.36 Colores del chat: reporte de daño y plata del equipo (reporter 2.7.2): desplegado, falta verificar

- **Qué es:** la paleta del artifact "Colores del chat de CMLeague" (aprobada por Daniel el 2026-10-30). El reporte de daño sale en español, una línea por jugador con dado, recibido y vivo o muerto. La plata del equipo sale sin total, una línea por compañero, con el color según lo que le alcanza. Etiqueta nueva `{#gris}`.
- **Hecho el 2026-10-30 (sin commit):** `qol.inc`, `stats.inc` y la versión 2.7.2. Compila sin avisos; `plugins/csstv_reporter.smx` ya es la 2.7.2.
- **Falta:**
  1. ~~Probar con bots~~: **hecho el 2026-10-30** (el texto sale bien; ver la guía).
  2. ~~Desplegar~~: **hecho el 2026-10-30** en **el real** (`.smx` genérico, md5 `5d2136e7`) y **flow** (build licenciado, md5 `ba676761`). La 2.7.1 quedó en `plugins/disabled/` de los dos. Falta ver en el primer mix de cada uno que el log diga 2.7.2 y que los colores se vean bien, con ClientMod y sin él, y publicar el `CHANGELOG_DISCORD.txt`.
  3. Pasarle el artifact a kyan para que ajuste los colores del retake.
- **Bitácora:** [`2026-10-30-colores-chat`](bitacora/2026-10-30-colores-chat/)

### 1.37 Pendientes de la API para el frontend (replanteo `39`): commit del 2026-11-01, sin desplegar

- **Qué es:** lo que pidió el frontend en `pendientes-backend-cmleague.md` (E9 a E18 y E20): filtros, contadores y MVP en `GET /matches`, cancelar la solicitud de equipo con su fecha y el motivo del rechazo, disolver un equipo, nombre y sigla editables por el capitán, biografía del jugador, logos en el historial y los títulos, y cierre y total de jugadores en las temporadas.
- **Hecho el 2026-10-30 en local y commiteado el 2026-11-01** (en `feat/backend-api-fase-1`): replanteo `39` con su inversa y sus pruebas SQL, API, tipos, pruebas unitarias y de integración, y el contrato del frontend.
- **Falta:**
  1. Llevarlo a `feat/frontend-fase-1` (merge del backend, 2026-11-01).
  2. Cargar la `39` en staging y redesplegar la API del VPS. Sin la `39`, esta API falla en `/matches`, equipos, temporadas y Mi perfil (lee columnas nuevas).
  3. En el corte, la `39` va después de la `38` (punto 1.5).
  4. El frontend activa lo suyo y regenera `src/api/schema.d.ts`.
  5. E19 (búsqueda global ⌘K) queda para más adelante.
- No toca el plugin: nada que subir al servidor real ni a flow.
- **Bitácora:** [`2026-10-30-api-pendientes-frontend`](bitacora/2026-10-30-api-pendientes-frontend/)

### 1.38 Rating de la serie y enlaces de la llave (E21 y E22): commit del 2026-11-01, sin desplegar

- **Qué es:** lo que pidió la Llave por formato del frontend: `next_win`, `next_win_slot`, `next_lose` y `next_lose_slot` en `GET /events/{id}/matches`, y `series_players` (stats de la serie con el rating ponderado por rondas) en `GET /matches/{id}` de torneo y PCW.
- **Hecho el 2026-11-01** en `feat/backend-api-fase-1` (sin migración) y llevado a `feat/frontend-fase-1` con merge. El frontend ya los usa: rating de la serie en el detalle resumido, y origen y destino de cada lado en la Llave.
- **Falta:** redesplegar la API del VPS junto con lo del punto 1.37. No toca la base ni el plugin.
- **Bitácora:** [`2026-11-01-api-llave-serie`](bitacora/2026-11-01-api-llave-serie/)

### 1.39 Crear un equipo al instante (replanteo `40`): commit del 2026-11-01, sin desplegar

- **Qué es:** cualquier usuario con SteamID crea su equipo sin aprobación (`POST /api/v1/teams`). Tope de equipos por capitán configurable (`max_led`, 1 por defecto), aptitud por modo en la ficha (`eligible_modes`) y el ranking de equipos solo con los que tienen 5 jugadores o suplentes. Se borran la aprobación, el rechazo y la cancelación de solicitudes.
- **Hecho el 2026-11-01** en `feat/backend-api-fase-1` y llevado a `feat/frontend-fase-1` con merge.
- **Falta:**
  1. Cargar la `40` en staging después de la `39` y redesplegar la API. Al cargarla, las solicitudes pendientes se resuelven solas (se crea el equipo o se rechazan con el motivo).
  2. En el corte, la `40` va después de la `39`.
- No toca el plugin: nada que subir al servidor real ni a flow.
- **Bitácora:** [`2026-11-01-equipo-al-instante`](bitacora/2026-11-01-equipo-al-instante/)

### 1.40 Gestión de torneos (replanteo `41`): commit del 2026-11-01, sin desplegar

- **Qué es:** Administración › Torneos. Moderadores que operan todos los torneos (sin cancelar ni borrar), siembra por ranking (torneos y PCW) con la etapa de entrada del suizo según la siembra, y cada mapa de una serie con un mix vinculado a mano o el resultado a mano ("Sin detalle de la partida").
- **Hecho el 2026-11-01** en `feat/backend-api-fase-1` y llevado a `feat/frontend-fase-1` con merge.
- **Falta:**
  1. Cargar la `41` y la `42` (fin real del torneo) en staging después de la `40` y redesplegar la API.
  2. En el corte, la `41` y la `42` van después de la `40`.
- No toca el plugin.
- **Bitácora:** [`2026-11-01-admin-torneos`](bitacora/2026-11-01-admin-torneos/)

### 1.41 Moderar equipos (replanteo `43`): commit del 2026-11-01, sin desplegar

- **Qué es:** Administración › Equipos con "Moderar equipos" (moderadores y admins: lista, historial, renombrar, quitar logo y miembros; admin además líder, sumar, rol, disolver) y "Configuración equipo" (admin). Motivo opcional y aviso obligatorio al líder (`team_staff_action`).
- **Hecho el 2026-11-01** en `feat/backend-api-fase-1` y llevado a `feat/frontend-fase-1` con merge.
- **Falta:**
  1. Cargar la `43` en staging después de la `42` y redesplegar la API.
  2. En el corte, la `43` va después de la `42`.
- No toca el plugin.
- **Bitácora:** [`2026-11-01-moderar-equipos`](bitacora/2026-11-01-moderar-equipos/)

### 1.42 Retraso del HUD por streamer y por servidor (relay 2.3.0): desplegado, falta verlo con flow

- **Qué es:** en `/control`, cada streamer elige para cada servidor SourceTV (`tv_delay`), en vivo o un retraso fijo de 1 a 300 s. El relay arma una vía por retraso; el servidor de CS manda lo mismo de siempre.
- **Solución urgente del 2026-11-01, sacada el 2026-11-02:** `"delay"` volvió a `null` en `/etc/cmleague/hud.json` (respaldos `hud.json.bak_20261101` y `hud.json.bak_20261101_delay0`).
- **Hecho el 2026-11-01:** relay 2.3.0, 47 pruebas en verde, prueba de humo con `pnpm simular` y desplegado en el VPS (`e0aa0ccc791d`).
- **Falta:**
  1. Verlo en `/control` con flow.
- No toca el plugin ni los servidores de juego.
- **Bitácora:** [`2026-11-01-hud-retraso-por-servidor`](bitacora/2026-11-01-hud-retraso-por-servidor/)

### 1.43 Frontend del matchmaking (`/play`): web desplegada en staging, con commit

- **Qué es:** `/play`, `/admin/matchmaking` y el aviso de reconexión, traídos de `kyan/pruebas` con el diseño de la web y sin los cosméticos de la tienda.
- **Hecho el 2026-11-01:** web `e0aa0ccc791d-local11020314` en el VPS (`cmleague.lat`), desde `feat/frontend-fase-1` con los cambios sin commit. La API de staging (`4079c8a22757`) ya tenía las rutas `/mm`, el WebSocket y el worker `cmleague-mm`.
- **Falta:**
  1. ~~Commit del frontend~~: **hecho el 2026-11-02** en `feat/frontend-fase-1`, con push (pedido por Daniel).
  2. Abrir la cola en Administración › Matchmaking (`mm_config.open` está en `false`) y decidir si se apaga `require_anticheat`.
  3. Un servidor que tome las salas. **Decidido por Daniel el 2026-11-01: por ahora no se toca el plugin de ningún servidor.** El plugin consulta la base de su `csstv_api_url`, y nuestro servidor real apunta a producción, que no tiene el matchmaking.
  4. ~~Redesplegar la API de staging con `6c56bd84`~~: **hecho el 2026-11-02**. API `c7a329085628`: `kyan/pruebas` más `feat/backend-api-fase-1`, armada en una rama temporal local para no sacar el matchmaking. Web `6d228f93b4dc-local11020706` desde la carpeta de siempre (con `/play`). Ver la guía de [`2026-11-01-pagina-serie`](bitacora/2026-11-01-pagina-serie/GUIA_IMPLEMENTACION.md).
- **Incidente del 2026-11-01:** el panel de Administración › Matchmaking daba 500 por tres errores de la `48`. Corregidos en staging y en `kyan/pruebas` (`a6ca687c`). Ver la guía de la bitácora.
- **Bitácora:** [`2026-11-01-frontend-matchmaking`](bitacora/2026-11-01-frontend-matchmaking/)

### 1.44 Servidor #1 nuevo (`SFTP_CSS_*_MVZG`): dejarlo igual al #3

- **Qué es:** el servidor "MVZG", nuestro, que Daniel sumó a la documentación el 2026-11-02. Pasa a ser el **#1**; flow es el **#2** y el servidor real de ExtremeHost ("aurav34"), el **#3**. Su acceso SFTP está en el `.env` como `SFTP_CSS_SERVER_MVZG`, `SFTP_CSS_SERVER_PORT_MVZG`, `SFTP_CSS_USER_MVZG` y `SFTP_CSS_PASSWORD_MVZG`. Desde el 2026-11-03 tiene API key del panel: `SFTP_CSS_API_KEY` (servidor `157703b5`). Está en **el mismo panel y la misma máquina que flow** (`190.104.34.3`), como otro servidor. Lo armó kyan el 2026-10-27 copiando el de flow: hasta el 2026-11-02 tenía el token y el tag de flow (`csstv_reporter.cfg.bak`) y sus dos demos se llaman `flow-…`.
- **Revisado por SFTP el 2026-11-02** (solo lectura), comparado contra el #3:
  - **Ya está bien:** `hostname "CMLeague #1"`, `tv_title`, `csstv_server_tag "MVZG"` con token propio, `csstv_calladmin_server "CMLeague #1"` y `_address "190.104.34.3:27022"`, HUD prendido contra `hud.cmleague.lat:27501` con clave, FastDL propio, `csstv_demo "1"`, Stripper igual (con `global_filters.cfg` y `maps/`), `mapcycle.txt` igual, `warmup.cfg` y `end.cfg` iguales, el resto de `server.cfg` y de `csstv_reporter.cfg` igual (MR3 12000, medio tiempo 3 s, `sv_pure`, `phys_timescale`, humo, tasas), `kacr_eyes_antiwall "0"`, `csstv_perf` y los mismos admins.
  - **Reporter:** la **2.7.3 licenciada** (`96bb5060-…`, 126814 bytes) que subió kyan el 2026-11-02 (bitácora `2026-11-02-aviso-y-pausa-automatica` en `kyan/pruebas`). Daniel dice que puede llevar el genérico; no hace falta cambiarlo mientras el licenciado funcione con su token.
- **Decisiones de Daniel (2026-11-02) sobre las diferencias:**
  1. **El #1 es para probar el matchmaking:** por eso manda a staging (`csstv_api_url` = `STAGING_SUPABASE_URL`, `edaljnirzvisiaathitt`). El #3 apunta a producción (`wmzfwsizashpszxlvpeb`). Queda así.
  2. **`live.cfg` del #1 con `mp_friendlyfire 0` y `mp_flashlight 0`** (el #3 y el repo tienen `1`): queda así por ahora.
  3. **`Anti_Wallhack_Lite` en `disabled/` en el #1:** se sacó para ver si arreglaba el error del sonido. Todavía no se sabe si lo arregló. Excepción temporal a `CLAUDE.md`.
  4. **El #3 es el servidor de retake y 2vs2** (`v34_retake`, `v34_wingman`); por eso no tiene los mismos plugins que el #1. **Falta versionar esos plugins en esta rama:** los fuentes (`v34_retake.sp`, `v34_wingman.sp`, `v34_dm.sp`, sus `.inc`, `configs/retake/`) y la bitácora `2026-10-30-plugin-retake` están en `origin/kyan/pruebas`; hay que traerlos.
  5. `sv_allowupload 0` en el #1 y `1` en el #3: está bien.
  6. **Demos del #1:** seguramente no tiene cargados los datos de SFTP en Administración, porque es para el matchmaking. Sin cambios.
- **Hecho el 2026-11-02:** `csstv_server_tag "MVZG"` → `"srv1"` en el `csstv_reporter.cfg` del #1, para que las partidas y las demos nuevas se llamen `srv1-…` (las dos `flow-…` que hay son de antes). Respaldo `csstv_reporter.cfg.bak_tag`, verificado bajándolo de nuevo. Se aplica en el próximo cambio de mapa; no se recargó nada. El tag solo da el prefijo del `match_uid` (el servidor se identifica por el token).
- **Hecho el 2026-11-02:** en el #3, `csstv_server_tag "srv1"` → `"srv3"` (pedido por Daniel), con el respaldo `csstv_reporter.cfg.bak_tag` y verificado bajándolo de nuevo. El reporter del #3 está en `disabled/`, así que se usa recién cuando se vuelva a activar. Las partidas y demos viejas del #3 siguen como `srv1-…`.
- **Demos del #1 (2026-11-03, Daniel): hecho, falta verlo con una partida.**
  - **Problema:** las partidas del #1 en producción quedaban con `demo_status = none`. El log decía `Demo no grabado: tv_enable está en 0`: el `server.cfg` tenía los demás `tv_*` pero no `tv_enable`, y la línea de arranque tampoco (venía de la copia de flow).
  - **`server.cfg` del #1, subido por SFTP y verificado bajándolo de nuevo:** `tv_enable 1` agregado, y `tv_port 27064` → `27065`. El arranque del panel y `game_servers.tv_port` usan 27065, y el `server.cfg` (que corre después) lo pisaba. Respaldo: `cstrike/cfg/server.cfg.bak_20261103`. No se reinició ni se recargó nada: se toma en el próximo cambio de mapa. El arranque hace `+exec server.cfg` antes de `+map`, así que también vale tras un reinicio.
  - **La línea de arranque no se toca:** la API del cliente solo deja editar variables, y la única libre (`Boot_Custom_Command`, máximo 20 caracteres) ya la usa `tv_password`.
  - **API key del panel del #1:** Daniel la creó el 2026-11-03 y está en el `.env` como `SFTP_CSS_API_KEY`. Probada: entra a `https://panel-mvzg.com`, ve el #1 (`157703b5`) y también flow (`f337a7d9`), y `files/list` de `/cstrike/csstv_demos` da 200.
  - **Producción:** `game_servers.panel_url = 'https://panel-mvzg.com'` para `96bb5060` (ya tenía `panel_server_id = '157703b5'`). Secreto `PTERO_KEY_157703b5` cargado en el Worker `v34frag-demos` (`wrangler secret put`, por stdin). Con eso, las demos del #1 bajan por la API del panel: no hace falta sumarlo a `demos-sftp.json` del VPS.
  - **Falta:**
    1. En la próxima partida del #1, ver `Grabando demo` en su log y la partida con `demo_status = uploaded`.
    2. ~~Sumar `PTERO_KEY_157703b5` a `cloudflare/demo-worker/scripts/dev-vars.py` (con `SFTP_CSS_API_KEY`) para `wrangler dev`.~~ Hecho el 2026-11-03.
  - **Limpieza del `.env` (2026-11-03, Daniel):** se borraron `SERVER1_*` (RBK), `ENSAYO_*` (ensayo del corte) y `FLOW_CSSTV_SERVER_TOKEN` (token de la fila histórica `7b01c85b`). Staging (`STAGING_*`) se deja porque se sigue usando. Las `NUBE_*` y `SUPABASE_ACCESS_TOKEN_PROD` se pueden borrar después del 2026-12-03, cuando venza la vuelta atrás a la nube.
  - **Visto de paso en los logs del #1 (sin tocar):** `addons/sourcemod/configs/adminmenu_cfgs.txt` tiene un error de sintaxis en la línea 33, y `CM_PickupWeapon` no puede escribir su cfg (permisos).

### 1.45 API key del panel de flow en el Worker de demos: cargada, falta ver la primera demo (y pronto la del #1)

- **Qué es:** desde el 2026-11-02 tenemos la API key del panel de flow (`SERVER2_PANEL_API_KEY` en el `.env`). Con ella, el Worker baja las demos de flow por la API del panel en vez de por SFTP desde el VPS, que va a 52-60 KB/s (punto 1.27).
- **Probada el 2026-11-02, solo lectura:** `GET https://panel-mvzg.com/api/client` da HTTP 200 y ve **solo** el servidor `f337a7d9` (flow, propietario), no el #1. `files/list` de `/cstrike/csstv_demos` también da 200: lista `flow-20261028T222354-0bbb.dem`, que ya está en R2 desde el 2026-10-29 y no se borró a mano.
- **No hace falta código ni migración:** el Worker ya usa `PTERO_KEY_<panel_server_id>` (`cloudflare/demo-worker/src/index.js`, `panelFor`), y flow ya tiene `panel_server_id = 'f337a7d9'` y `panel_url` en `game_servers` (punto 1.27). Si la API falla, la demo sigue yendo por SFTP.
- **Hecho:** `cloudflare/demo-worker/scripts/dev-vars.py` arma `PTERO_KEY_f337a7d9` con `SERVER2_PANEL_API_KEY` para `wrangler dev`.
- **Criterio (Daniel, 2026-11-02):** el estándar es trabajar siempre con la API key del panel; el SFTP queda solo para cuando no se pueda por API.
- **Hecho el 2026-11-02:** secreto `PTERO_KEY_f337a7d9` cargado en el Worker `v34frag-demos` de producción (`wrangler secret put`, por stdin). `wrangler secret list` lo muestra junto a `ADMIN_KEY`, `CRASH_KEY`, `DEMO_WORKER_TOKEN`, `PTERO_KEY_edbee7d6` y `PTERO_PANEL_API_KEY`. No se corrió `/run` a mano: lo toma el próximo cron.
- **Falta:**
  1. Ver que la próxima demo de flow llegue a R2 por la API, sin `demo_via = sftp`.
  2. ~~**Cuando llegue la key del #1**~~ (hecho el 2026-11-03: ver "Demos del #1" en el punto 1.44) (en el mismo panel, `panel-mvzg.com`; su `panel_server_id` es `157703b5`, el sufijo del usuario de SFTP): guardarla en el `.env` (por ejemplo, `SFTP_CSS_PANEL_API_KEY_MVZG`), probarla igual y sumarla a `dev-vars.py` como `PTERO_KEY_157703b5`. Ojo: el #1 manda a la Supabase de **staging** (punto 1.44) y el Worker de producción no ve sus partidas. Para tener sus demos haría falta un Worker apuntando a staging, o esperar a que el #1 pase a producción.

### 1.46 Matchmaking sin SteamID vinculado (replanteos `49` a `52`, plugin 2.8.2): en staging y en el #1

- **Qué es:** se puede entrar a la cola sin SteamID y se vincula con `!claim` en el servidor de la primera sala. Mientras tanto queda de espectador. Decidido por Daniel el 2026-11-02 (opción A), en lugar de esperar 5 partidas sin vincular.
- **Dónde:** base y plugin en la rama nueva `feat/mm-claim-en-sala` (worktree `E:\Css V34 Web\v34frag-mmclaim`, sale de `origin/kyan/pruebas`). Web en `feat/frontend-fase-1`.
- **Falta:**
  1. Probar el plugin con un servidor y dos clientes, uno sin vincular.
  2. ~~Commit de las dos ramas~~: hecho el 2026-11-02.
  3. ~~Aplicar la `49` en staging (`edaljnirzvisiaathitt`) y desplegar la web de staging~~: hecho el 2026-11-02 (web `b7a10ff39137`).
  4. **#1: subido el 2026-11-02** (pedido por Daniel, solo ahí): 2.8.2 licenciada `96bb5060-…`, `csstv_password` de la línea del matchmaking y en el cfg `csstv_claim "1"` y `csstv_mm "1"`. Respaldos `.bak_2.7.3`, `.bak_pre_mm` y `.bak_mm`. Entra en el próximo cambio de mapa: **confirmar que `mm_server_state` muestre `plugin_version = 2.8.2`**. Desde entonces la contraseña del #1 la maneja la web. #2 (flow, licenciado `7b01c85b-…`) y #3 (`aurav34`, genérico) reciben la 2.8.2 cuando se abra el matchmaking, en la misma tanda.
  5. ~~Decidir `min_mixes`~~: en 0 (Daniel, 2026-11-02), replanteo `50`, aplicado en staging.
  6. ~~Decidir `min_account_days`~~: en 0 (Daniel, 2026-11-02), replanteo `51`, aplicado en staging.
  7. **Replanteo `52` (2026-11-02, aplicado en staging):** las cuentas nuevas no tienen ficha y la `49` sola no las dejaba entrar a la cola. Ahora `mm_join` les crea una, y el `!claim` la une con la ficha vieja del jugador si la tiene, con su historial y su ELO. **Va en el corte junto con la `48`**, porque producción tiene miles de fichas viejas sin cuenta.
- **Bitácora:** [`2026-11-02-mm-claim-en-sala`](bitacora/2026-11-02-mm-claim-en-sala/)

### 1.47 Ajustes después del primer matchmaking (replanteos `53` a `55`): en staging, con commit

- **Qué es:** la serie del matchmaking fuera de Partidas, la flecha de volver, el detalle del mix con el MVP y los clips, la imagen fija del MVP (Administración › Matchmaking › General) la respuesta inmediata en Aceptar y en el veto, y la foto de cada jugador en Jugar (`55`).
- **Dónde:** base y API en `feat/mm-claim-en-sala`; web en `feat/frontend-fase-1`.
- **Hecho el 2026-11-02:** `53` a `55` en staging, API `8e78f7650291-local11021850` (rama temporal: `feat/mm-claim-en-sala` más `feat/backend-api-fase-1`, ya borrada) y web `7f7ca3e0f8f4-local11021851`, que también lleva lo de Palmarés y PCW.
- **Falta:** subir la imagen del MVP y mirarlo en el navegador. ~~El commit~~: hecho el 2026-11-02 (`67bc65bb` en `feat/mm-claim-en-sala` y `26fa9a71` en `feat/frontend-fase-1`, junto con Palmarés). Con el corte, junto con la `48`.
- **Segunda etapa del rendimiento (pendiente):** que el aviso del socket traiga el cambio en sí (quién aceptó, qué mapa), para no pedir el estado completo.
- **Bitácora:** [`2026-11-02-ajustes-primer-mm`](bitacora/2026-11-02-ajustes-primer-mm/)

## 2. Investigaciones abiertas


### 1.48 Iniciar partidas de torneo y PCW (replanteo `56`, plugin 2.9.0): con commit y en staging, sin plugin en ningún servidor

- **Qué es:** el organizador inicia una partida de torneo en un servidor libre y apto (Administración › Servidores › Usos del servidor); en una PCW, los dos equipos se marcan listos y entran a la fila. La reserva dura toda la serie, el veto tiene reloj (30 s, al azar si vence), la espera es la del organizador (máximo 20 min) o 15 y 5 min en PCW, y una PCW abandonada sanciona 3 o 7 días. El servidor queda ocupado en el acto, también para el matchmaking.
- **Dónde:** base, plugin y API en `feat/mm-claim-en-sala` (worktree `E:\Css V34 Web\v34frag-mmclaim`); web en `feat/frontend-fase-1`.
- **Falta:**
  1. ~~Commit de las dos ramas~~: **hecho el 2026-11-02** (`d4c407b2`, `6f22bf43` y `421cc8a3` en `feat/mm-claim-en-sala`; `60b16f3d` en `feat/frontend-fase-1`). Sin push.
  2. ~~Staging~~: **hecho el 2026-11-02**: `56` aplicada, API `3c6a8b357cd1` y web `60b16f3db869`.
  3. Elegir con Kyan el servidor de prueba (el matchmaking está apagado en todos), prender ahí Torneos y PCW y subirle el reporter 2.9.0, `csstv_mm "1"` y las cfg `live_*.cfg`.
  4. Probar con clientes en el #1: una BO3 de torneo y una PCW con abandono.
  5. La lista de partidas listas para iniciar y en curso en Administración › Torneos (no se hizo).
  6. Que la página de la serie escuche `booking.update` por el socket (hoy se refresca cada 5 s).
  7. Producción con el corte, junto con la `48`; el plugin a los tres servidores en la misma tanda (#1, flow licenciado `7b01c85b-…` y #3).
  8. El manual de usuario por rol: en curso, ver 1.49 (sus páginas de capitán y organizador cubren lo de este punto).
- **Bitácora:** [`2026-11-02-iniciar-torneo-pcw`](bitacora/2026-11-02-iniciar-torneo-pcw/)

### 1.50 Aviso de la cola en Discord (replanteo `57`): en staging y probado en #avisos

- **Qué es:** "Avisar en Discord" en la barra de "Buscando": publica en #avisos "@player Hay gente en la queue, ¡mándate!". Uno cada 15 min para todos; moderadores y admins, siempre.
- **Hecho el 2026-11-02:** commit, `57` en staging, el webhook y el rol en `/etc/cmleague/api.env` (respaldo `.bak_antes_discord`), API `51b2127f7777` y web `21dc2fb36f7e`.
- **Probado en #avisos el 2026-11-02** (con el visto bueno de Daniel).
- ~~**Falta:** regenerar el webhook~~: regenerado en Discord ("Avisos") y cargado el 2026-11-03 en el `.env` y en `/etc/cmleague/api.env` (respaldo `api.env.bak_antes_webhook_avisos_202611031915`), con `cmleague-api` reiniciada (`/api/health` bien, producción). El nuevo también se pegó en el chat. Producción ya tiene la `57` (corte).
- **Bitácora:** [`2026-11-02-aviso-cola-discord`](bitacora/2026-11-02-aviso-cola-discord/)

### 1.51 `!claim` en la primera partida y varios SteamID (replanteo `58`, reporter 2.9.1): en staging y el 2.9.1 en el #1

- **Qué es:** un SteamID nuevo se suma al instante a la ficha con `!claim` (opción A de Daniel), con aviso a los admins; el plantel del matchmaking usa todos los SteamID; los textos ya no dicen "entra al servidor".
- **Hecho el 2026-11-02:** commit, `58` en staging y la web `21dc2fb36f7e`.
- **Hecho el 2026-11-02:** el 2.9.1 licenciado en el #1 (entra en el próximo cambio de mapa; el 2.9.0 en `disabled/`).
- **Falta:** probarlo con alguien que entre desde otra PC. Producción con el corte, junto con la `48`.
- **Bitácora:** [`2026-11-02-claim-varios-steamid`](bitacora/2026-11-02-claim-varios-steamid/)

### 1.52 Matchmaking con avisos que traen el dato y estado liviano (replanteo `59`): con commit y en staging

- **Qué es:** `queue.changed` actualiza el contador sin pedir nada, "Partida encontrada" se abre con el aviso, el estado se parte en liviano (`/mm/state/live`) y perfil (`/mm/profile`), y cada aviso pide solo lo suyo. Sin cambios en el plugin (nada que subir al #1, #2 ni #3).
- **Hecho el 2026-11-02:** `59` con inversa y 11 pruebas SQL; API (440 pruebas) y web (524 pruebas).
- **Hecho el 2026-11-02:** commit, `59` en staging, API `4225068507f9` y web `f11f1952fd60`.
- **Falta:** medir con jugadores (logs de la API) y comparar con la tabla del plan. Producción con el corte.
- **Bitácora:** [`2026-11-02-mm-avisos-livianos`](bitacora/2026-11-02-mm-avisos-livianos/)

### 1.53 El flujo de la sala del matchmaking (replanteo `60`): con commit y en staging

- **Qué es:** aceptar sin la carrera con el tick (sancionaba a quien aceptó en el último instante), 3 s de pausa antes de otra sala para quien vuelve a la cola, aviso de cancelación con el motivo, Jugar como principal con la pestaña "Tu última partida", y la pantalla al día cuando otro actúa durante una acción propia. Sin cambios en la API ni en el plugin.
- **Hecho el 2026-11-02:** `60` con inversa y 17 pruebas SQL; web (530 pruebas).
- **Hecho el 2026-11-02:** commit, `60` en staging y la web `8049dc993a51`.
- **Falta:** probarlo con jugadores; actualizar `docs/manual/jugador/buscar-partida.md` cuando se suba el manual. Producción con el corte.
- **Bitácora:** [`2026-11-02-mm-flujo-sala`](bitacora/2026-11-02-mm-flujo-sala/)

### 1.54 El matchmaking de staging en la rama del frontend: con commit y push

- **Qué es:** `feat/frontend-fase-1` ya tiene la base (replanteos `45` a `62`; los `45` a `47` del anticheat solo porque el `48` los exige), la API (`mm`, `bookings`, socket y worker), el VPS (`cmleague-mm`) y el reporter 2.9.1 de `feat/mm-claim-en-sala`, sin lo demás de kyan. Desde ahora, todo cambio del matchmaking fuera de la web se commitea en las dos ramas (regla en `CLAUDE.md`).
- **Hecho el 2026-11-02:** commit `55ad155e` (rama `merge/mm-en-frontend`, worktree `v34frag-mmfront`) y fast-forward de `feat/frontend-fase-1`. API: typecheck, 437 pruebas y build bien. Reporter 2.9.1 y `csstv_password` 1.1.0 compilan sin avisos.
- **Hecho el 2026-11-03:** push de `feat/frontend-fase-1` y de `feat/mm-claim-en-sala` (las dos al día con `origin`).
- **Falta:** borrar el worktree `v34frag-mmfront` y la rama `merge/mm-en-frontend`. El `.smx` del repo en esta rama sigue siendo el 2.7.3.
- **Bitácora:** [`2026-11-02-mm-en-rama-frontend`](bitacora/2026-11-02-mm-en-rama-frontend/)

### 1.49 Manual de usuario por rol: con commit y en staging (2026-11-03); faltan las capturas

- **Qué es:** la sección Ayuda (`/help`) con el manual (`docs/manual/`), solo con sesión y filtrado por rol en la API (`/api/v1/manual`). Desde ahora cada `DOCUMENTACION.md` lleva "Qué cambia para cada rol" y se actualiza la página del manual al terminar (`docs/bitacora/PLANTILLA.md`).
- **Dónde:** manual, web y bitácora en `feat/frontend-fase-1`; API en `feat/mm-claim-en-sala` (worktree `E:\Css V34 Web\v34frag-mmclaim`).
- **Hecho:** la regla, la API, la web y los textos de las 7 secciones (37 páginas, 3 ocultas por PCW; 2026-11-03), sin capturas. La API se probó en local contra staging con tokens reales.
- **Falta:**
  1. Que Daniel revise las páginas. Los tres puntos "Para revisar" de la guía (reportes solo para admin, "Reprocesar" y el nombre del equipo) los resolvió el punto 1.56.
  2. Las capturas, desde staging (`daniloev`, `kyan` y `adminprueba`, credenciales `STAGING_TEST_*`).
  3. Los links "¿Cómo funciona?" en Jugar, la página de una serie y Administración › Torneos.
  4. ~~Commit y despliegue en staging~~: hecho el 2026-11-03 (`ebaecd9c`, `c4b004a4`, API `0d5732881cbe` y web `e53200f83840`).
- **Valores reales (2026-11-03):** los números configurables del manual van con marcadores (`{{mm.aceptar}}`) que la API reemplaza con `manual_valores()`, replanteo `65`, **aplicado en staging**. Sale con la API del manual ([`2026-11-03-manual-valores-reales`](bitacora/2026-11-03-manual-valores-reales/)).
- **Bitácora:** [`2026-11-02-manual-usuario`](bitacora/2026-11-02-manual-usuario/)

### 1.55 Imagen del inicio de sesión configurable (replanteo `67`): con commit y en staging (2026-11-03)

- **Qué es:** el panel derecho de Iniciar sesión, Registro y Bienvenida muestra la imagen que sube un admin en Administración › Usuarios › Inicio de sesión (4:5, 1600 × 2000, bucket `photos/site/`). Sin imagen, queda gris (Daniel, 2026-11-03).
- **Dónde:** base, API y web en `feat/frontend-fase-1`.
- **Hecho el 2026-11-03:** replanteo `67` con inversa y 10 pruebas SQL (corridas en local con `pg_safeupdate`), API (466 pruebas) y web (553 pruebas).
- **Falta:**
  1. ~~Correr las pruebas SQL~~: hecho el 2026-11-03.
  2. ~~Commit~~: hecho el 2026-11-03 en `feat/frontend-fase-1`. La base y la API también en `feat/mm-claim-en-sala` (`95942673`, 2026-11-03).
  3. ~~Staging: la `67`, la API y la web~~: hecho el 2026-11-03. Falta subir una imagen y mirarla en 1440, 1920 y un teléfono.
  4. La página del manual de Admin (`docs/manual/admin/imagen-inicio-sesion.md`), con el resto de la sección Admin (punto 1.49).
  5. Producción con el corte.
- **Bitácora:** [`2026-11-03-imagen-login`](bitacora/2026-11-03-imagen-login/)

### 1.56 Reportes solo para el admin, lista de clips y nombre del equipo (replanteo `68`): con commit y en staging (2026-11-03)

- **Qué es:** los reportes del matchmaking los resuelve solo un admin (web, API y base); pestaña **Clips** en Administración › Clips para reprocesar varios a la vez; el capitán cambia el nombre y la sigla desde **Editar equipo** cada `team_config.rename_days` días (30 por defecto, configurable en Configuración equipo). Pedido por Daniel el 2026-11-03.
- **Dónde:** base en las dos ramas; API en `feat/mm-claim-en-sala`; web, manual y bitácora en `feat/frontend-fase-1`.
- **Hecho el 2026-11-03:** replanteo `68` con inversa y 5 pruebas SQL (pasaron en staging, deshechas), API (481 pruebas unitarias), web (557 pruebas) y las 6 páginas del manual.
- **Falta:**
  1. ~~Pruebas SQL y `68` en staging~~: el `68` ya estaba aplicado (lo hizo la sesión anterior sin anotarlo) y las pruebas pasaron el 2026-11-03.
  2. ~~Commit~~: `034d280a` en `feat/mm-claim-en-sala` y `e53200f8` en `feat/frontend-fase-1` (base y API en las dos), sin push.
  3. ~~Staging~~: API `0d5732881cbe` y web `e53200f83840`, el 2026-11-03. Falta mirarlo en el navegador (la web de staging pide la contraseña de Caddy).
  4. Producción con el corte. No toca a los servidores de juego.
- **Bitácora:** [`2026-11-03-reportes-clips-nombre-equipo`](bitacora/2026-11-03-reportes-clips-nombre-equipo/)

### 1.57 La foto de cada integrante en el plantel (replanteo `69`): en staging, sin commit

- **Qué es:** `team_members_view` usa la foto de la cuenta si la ficha no tiene (como `player_overview`). Roles de equipo y el plantel mostraban la inicial (Daniel, 2026-11-03).
- **Falta:** commit (la `69` en las dos ramas) y producción con el corte. `vip_status` tiene el mismo problema (lista de VIP de Administración), sin tocar.
- **Bitácora:** [`2026-11-03-foto-en-plantel`](bitacora/2026-11-03-foto-en-plantel/)

### 1.58 Amigos al instante y la misma foto de perfil (replanteo `71`): desplegado (2026-11-03)

- **Qué es:** sumar o sacar a un amigo avisa `friend.changed` por el socket, y la otra persona lo ve sin recargar. En la foto, gana la última que se subió (Daniel, 2026-11-03): al subir la suya, el jugador deja de ver la de su ficha. Antes, el menú de la cuenta mostraba la foto nueva y el resto de la web la de la ficha.
- **Dónde:** base en `feat/frontend-fase-1` y en `feat/mm-claim-en-sala` (es del matchmaking); web en `feat/frontend-fase-1`.
- **Hecho el 2026-11-03:** replanteo `71` (era el `70`: el `70` es el de Kyan) con inversa y 11 pruebas SQL (en local con `pg_safeupdate` y en staging, deshechas), web (560 pruebas), commit en las dos ramas y la base aplicada en staging.
- **Falta:**
  1. ~~Staging~~: aplicada y con el respaldo renombrado a `replanteo71_fotos_ficha` (2026-11-03).
  2. ~~Producción~~: aplicada el 2026-11-03 (kyan y saiko pasaron a la foto de su cuenta; las de ficha, en el respaldo).
  3. ~~Web~~: `507a9d528e2b` en el VPS el 2026-11-03. La API no cambió.
  4. Probar con dos cuentas: B suma a A y A lo ve al instante; cambiar la foto y verla igual en el menú de la cuenta, la ficha, el ranking y Jugar.
- **Bitácora:** [`2026-11-03-amigos-y-foto-perfil`](bitacora/2026-11-03-amigos-y-foto-perfil/)

### 1.59 Equipos del matchmaking más parejos con el rating (replanteo `73`): en `main`, sin desplegar

- **Qué es:** con `mm_config.balance_rating` encendido, los equipos se reparten con un ELO de armado: ELO + ajuste por el rating 5v5 reciente, con tope (±100 por defecto). Apagado (como viene), igual que antes. La ventana de la cola, el capitán, el veto y el ELO que se gana o pierde siguen con el ELO.
- **Hecho el 2026-11-04 en `main`:** replanteo `73` con inversa, prueba en staging (`pruebas/probar_73.sh`, con rollback), el bloque del admin, el manual y los términos (sección 8). La API no cambió.
- **Falta:**
  1. Aplicar el `73` en producción **sin un mix en curso** (el `alter table mm_config` bloquea un instante al worker del matchmaking).
  2. Desplegar la web desde `main`.
  3. Encender el interruptor, revisar las primeras salas (consulta en la guía) y publicar el changelog.
- **Bitácora:** [`2026-11-04-mm-equipos-con-rating`](bitacora/2026-11-04-mm-equipos-con-rating/)

### 2.0 Tirones y sonido en el servidor real (hoy #3)

- **Quejas (2026-10-18):** cuesta escuchar pasos y puertas, y los jugadores "aparecen y desaparecen".
- **Hallazgos:**
  - Arranca con `-tickrate 101 +fps_max 101`: `fps_max` igual al tickrate.
  - En `server.cfg` las tasas mínimas (101) están por encima de las máximas (100).
  - El servidor está fijado a un solo núcleo.
  - ~~Ningún plugin bloquea sonidos~~: corregido el 2026-10-22. `Anti_Wallhack_Lite.smx` (subido el 2026-10-20) intercepta sonidos, y KACR tenía su anti-wallhack prendido desde el 12/10.
- **Hecho:** `csstv_perf` (plugin de medición) subido **solo al servidor real** el 2026-10-18. Se carga en el próximo cambio de mapa y escribe `logs/csstv_perf_AAAAMMDD.log`.
- **Primer mix medido (2026-10-18, 10 jugadores):** la red y el CPU están bien (0 % de pérdida, choke saliente ~0, ningún tick perdido). El 30 % de los ticks sale a destiempo porque el `fps_max` real es **150**: lo fuerza `extreme_host.smx`, el plugin del hosting, en cada mapa. Detalle en la guía de la bitácora.
- **Siguiente, de a uno y con visto bueno:**
  1. ~~Datos de al menos un mix~~: hecho.
  2. ~~`fps_max 600`~~: hecho con `csstv_perf` 1.1.0. Medido el 2026-10-19 en dos mixes: los ticks que llegan tarde de verdad bajaron de 0,75 % a 0,12 %. El "30 % a destiempo" del primer análisis era el redondeo del reloj (7,8 ms), no algo real. Lo que queda son jugadores puntuales (jordipolla con choke entrante de 24 a 55 % todo el mix: sus FPS). Detalle en la guía.
  3. ~~Tasas coherentes~~: aplicadas el 2026-10-27 en el real y en RBK con los mínimos en 100 y los máximos en 101 (punto 1.21).
  4. **Anti-wallhack apagados y humo más denso: aplicado el 2026-10-22 en los dos servidores**, se carga en el próximo cambio de mapa.
     - Los logs del 18 al 22/10 siguen limpios: 99,97 % de ticks y 0 % de pérdida. La causa más probable de que los jugadores "aparezcan y desaparezcan" son los anti-wallhack, que ocultan a los rivales (`SetTransmit`).
     - Cambios: `kacr_eyes_antiwall "0"` en el real y en RBK, `Anti_Wallhack_Lite.smx` a `disabled/` (solo en el real) y `clientmod_smoke_type 2` en el real y en RBK.
     - **Falta:** verificar en la consola después del cambio de mapa, preguntar a los jugadores después de uno o dos mixes, publicar el `CHANGELOG_DISCORD.txt` y preguntar quién subió `Anti_Wallhack_Lite.smx` y por qué.
     - **Prueba A/B (2026-10-22, pedido de Daniel):**
       - El humo `2` quedó aprobado.
       - En el **servidor real** los dos anti-wallhack se volvieron a prender (`kacr_eyes_antiwall "1"` y `Anti_Wallhack_Lite.smx` de vuelta en `plugins/`); en **RBK** siguen apagados.
       - Después se volvió a apagar el de KACR en el servidor real (`kacr_eyes_antiwall "0"` en los dos servidores). **Hoy solo queda prendido `Anti_Wallhack_Lite.smx` en el servidor real**, y se prueba ese plugin solo.
       - **Resultado:** Daniel confirmó que así funciona bien. El 2026-10-22 se subió `Anti_Wallhack_Lite.smx` también a RBK, así que los dos servidores quedan iguales: sin el anti-wallhack de KACR, con `Anti_Wallhack_Lite` y con el humo en `2`.
       - Falta publicar el `CHANGELOG_DISCORD.txt`.
     - Si siguen las quejas en los dos servidores: `se_clockcorrection_ticks 2` (ClientMod) solo, en los dos.
     - Bitácora: [`2026-10-22-anti-wallhack-y-humo`](bitacora/2026-10-22-anti-wallhack-y-humo/).
- **Bitácora:** [`2026-10-18-diagnostico-red-servidor`](bitacora/2026-10-18-diagnostico-red-servidor/)

### 2.1 Crashes del servidor real

El servidor real se cae seguido (unas 12 veces entre el 12 y el 14 de octubre). Los momentos no tienen relación entre sí: con `bot_add`, con el servidor vacío, a mitad de un mix y en bucle al arrancar. El crash del 14/10 a las 16:41 coincidió con el inicio de una pausa (`!pause`), pero lo más probable es que sea casualidad. No quedó ningún rastro de dónde muere.

- **Siguiente paso:** el deploy del punto 1.1 y esperar el próximo crash.
- **Hipótesis sin confirmar:**
  - Un ataque con exploits de srcds viejos. Mecha subió `SendFileExploitFixV3.3.smx` el 14/10 a las 16:52, y KACR registró conexiones en spam y cvars corruptas.
  - Algún plugin externo agregado el 13/10: ClientMod, CSS:DM (extensiones subidas sin plugin) y otros.
  - Bots en mapas sin `.nav`.
- **Si molesta en los mixes:** `csstv_pause_mode 0` en el cfg del servidor apaga `!pause` sin recompilar.
- **Detalle:** [`2026-10-14-crash-servidor-accelerator/DOCUMENTACION.md`](bitacora/2026-10-14-crash-servidor-accelerator/DOCUMENTACION.md) e inventario en [`PLUGINS_EXTERNOS.md`](PLUGINS_EXTERNOS.md).

### 2.2 SourceTV solo en primera persona — en pausa

Daniel quiere que el director automático de la SourceTV siga mostrando las kills, pero siempre en primera persona, sin planos en tercera persona ni cámaras fijas.

- **Por qué no es simple:** el motor v34 no tiene una cvar para esto. Las únicas son `tv_allow_static_shots`, `tv_allow_camera_man` y `tv_delay`, verificadas en los binarios. Las tomas se mandan con `BroadcastEvent`, así que `HookEvent` no las ve.
- **Idea analizada:** un parche en memoria desde el plugin, con gamedata y `StoreToAddress`:
  - En `CHLTVDirector::StartChaseCameraShot`, forzar `bInEye = 1`.
  - Hacer que `CHLTVDirector::StartFixedCameraShot` vuelva apenas entra.
  - Sumar `tv_allow_static_shots 0`.
- **Para seguir:** desensamblar `server_i486.so` (Linux, con símbolos) y `server.dll` (local).
- Daniel dijo "no lo analicemos todavía".
- **Detalle:** la sección 3 de la primera versión del plan se resumió al principio de [`2026-10-14-elo-participacion-y-sourcetv/PLAN.md`](bitacora/2026-10-14-elo-participacion-y-sourcetv/PLAN.md).

**Descartado:** sacar la voz de la retransmisión de la SourceTV y dejarla en la demo. La demo se graba con lo mismo que se transmite, y `tv_relayvoice 0` apaga las dos cosas. Daniel decidió dejarlo como está.

## 3. Planes sin aprobar

| Plan | Qué propone | Qué falta |
|---|---|---|
| [`2026-11-04-medallas-configurables`](bitacora/2026-11-04-medallas-configurables/PLAN.md) | Medallas configurables: plantillas base de `badges/nuevas` + definiciones (objetivo, métrica y diseño) desde Administración › Medallas, motor con `medals:tick` y sin emoji en ninguna parte | Aprobación y las 13 preguntas de la sección 14. Pedirle a Kyan el Top 20 y `generar_medallas_perfil.py`. **La fase 1 tiene que estar antes del cierre de la BETA (2026-12-03 06:00 de Argentina)**, o esas medallas se otorgan con emoji |
| [`2026-10-14-web-pages-worker`](bitacora/2026-10-14-web-pages-worker/PLAN.md) | Plan general: API REST (Hono + OpenAPI) por la que pase todo lo que hoy hace el navegador contra Supabase, motor de torneos en el backend, frontend nuevo y despliegue con GitHub Actions | **Parcialmente superado:** el backend avanza con su propio plan (sección 6) y el hosting pasó de Cloudflare Pages y Workers a un VPS (OVH desde el 2026-10-25). La parte de despliegue hay que replanearla para el VPS |
| [`2026-10-16-despliegue-vps`](bitacora/2026-10-16-despliegue-vps/PLAN.md) | Despliegue de la web nueva en el VPS (OVH VPS-1 en Hillsboro, Ubuntu 26.04, desde el 2026-10-25; el plan dice Hostinger y los cambios están en su guía): servidor, Caddy, servicio de la API, pipeline, DNS, SMTP de Auth, ensayo en staging y orden del corte | Aprobación de Daniel y los requisitos de su sección 9 (dominio, VPS, Resend, Supabase de staging, permisos en GitHub). Daniel pidió no implementarlo todavía |

## 4. Verificaciones que nunca se hicieron

No bloquean nada, pero quedaron anotadas como pendientes.

| Qué | Dónde |
|---|---|
| Prueba con jugadores reales de la QoL 1.2.0: TAB después del medio tiempo, sin menú de modelos al cambiar de lado, tildes en el chat de ClientMod, daño igual al de la consola, contador del freezetime en pausa, `!hp`, reproducir la demo | [`2026-10-11-qol-servidor/GUIA_IMPLEMENTACION.md`](bitacora/2026-10-11-qol-servidor/GUIA_IMPLEMENTACION.md), sección "Pendiente" |
| Revisión en el navegador de la web del ELO: columnas, perfil, insignias, tema claro y oscuro | [`2026-10-11-elo-jugadores/GUIA_IMPLEMENTACION.md`](bitacora/2026-10-11-elo-jugadores/GUIA_IMPLEMENTACION.md) |
| Web del ELO configurable, demos y ELO por participación: nunca se probaron en el navegador (solo sintaxis) | Guías de cada una |
| **`!match` y `!status` con jugadores reales** (17 casos: stand-ins que entran solos, cambio de mapa real en una serie, faka con `!switch`, suplentes, `!status` en pausa, la web nueva mostrando el código…). Las prueba Daniel, mejor cuando la web nueva esté más avanzada | [`2026-10-15-match-y-status/PRUEBAS_MANUALES.md`](bitacora/2026-10-15-match-y-status/PRUEBAS_MANUALES.md) |
| `sm_csstv_status` en el servidor real para confirmar 1.5.0, 1.6.0 y 1.7.0 | **Resuelto indirectamente el 2026-10-14:** el servidor tiene la 1.7.0 (83946 bytes) y los logs muestran mixes con ronda de cuchillo y licencia válida |
| RBK: confirmar que cargó la 1.7.0 licenciada | **Resuelto el 2026-10-14:** `data/csstv/license.txt` se actualizó a las 18:33 (licencia validada) |

## 5. Cosas sueltas del servidor real

- `configs/adminmenu_cfgs.txt` tiene una sección sin cerrar (línea 33) y `basecommands` lo reporta en cada mapa.
- `CM_PickupWeapon.smx` no puede escribir su cfg por permisos.
- En `extensions/` hay archivos de CSS:DM (13/10, 22:50) sin ningún plugin que los use. Habría que preguntar quién los subió y si se pueden borrar.
- `start.sh` en la raíz no es lo que usa el panel: el arranque real lo define Pterodactyl (puerto 27062 en la consola). Ver la nota de `+tv_enable 1` en la bitácora `2026-10-11-qol-servidor`.

## 6. Backend API (`web/backend`)

Primera fase (base, Auth y Mi perfil; Node 24 + Hono + TypeScript) **terminada el 2026-10-14**: 161 pruebas y cobertura del 96 % (mínimo exigido: 60 %), probada en local contra una Supabase en Docker con el esquema real. Nada desplegado.

- **Bitácora:** [`2026-10-14-backend-base-auth-perfil`](bitacora/2026-10-14-backend-base-auth-perfil/). Cómo trabajar en el backend: [`web/backend/README.md`](../web/backend/README.md).
- **`.env` de la raíz:** la línea 30 se llama `PG_PASSWORD` pero tiene el usuario. Tiene que ser `PG_USER=postgres.<ref del proyecto>` (el valor está en Supabase → Connect → Session pooler) (usuario del *Session pooler*). Hasta que se corrija, `supabase/schema/volcar.sh` necesita `PGUSER` y `PGPASSWORD` a mano.
- **Hosting decidido:** VPS **OVH VPS-1 en Hillsboro, Oregón** (2 vCPU, 4 GB, 40 GB NVMe), con dominio propio y **Ubuntu 26.04 LTS** (24.04 si OVH todavía no tiene la imagen). Reemplaza al KVM 1 de Hostinger (cambio de Daniel del 2026-10-25): está al lado de la Supabase de producción (`us-west-2`), tiene backup diario y sale más barato. Se contrata en `us.ovhcloud.com` (cuenta aparte de la de ovhcloud.com) y en un VPS de datacenter, no de Local Zone. Cloudflare se queda solo con el Worker de demos y R2. El despliegue (build, servicio de Node, Caddy con HTTPS, DNS, pipeline y SMTP para Supabase Auth) tiene plan propio, sin aprobar: [`2026-10-16-despliegue-vps`](bitacora/2026-10-16-despliegue-vps/PLAN.md).
- **Después de esta fase**, en este orden (decidido por Daniel):
  1. ~~**Fase de "replantear" módulos**~~: **terminada el 2026-10-15**, solo en local (migraciones 01 a 08 en `supabase/replanteo/`, más la `09` de jugadores y equipos; se aplican en el corte). Ver [`2026-10-14-replanteo-modelo-datos`](bitacora/2026-10-14-replanteo-modelo-datos/DOCUMENTACION.md).
  2. ~~**Endpoints de dominio**~~: **terminados el 2026-10-16**, solo en local. Cada uno con su plan:
     - ~~Jugadores, equipos, plantel, ranking y su admin~~: **hechos el 2026-10-15**, solo en local (migración `09` y endpoints). Ver [`2026-10-15-api-jugadores-equipos`](bitacora/2026-10-15-api-jugadores-equipos/DOCUMENTACION.md).
     - ~~Partidas, torneos y PCW~~: **hechos el 2026-10-15**, solo en local (migración `10` y endpoints). Ver [`2026-10-15-api-partidas-torneos-pcw`](bitacora/2026-10-15-api-partidas-torneos-pcw/DOCUMENTACION.md).
     - ~~Listados con paginación, filtros y orden en el servidor~~ (requisito obligatorio de Daniel): **hechos el 2026-10-15**, migración `11`. Ver [`2026-10-15-get-paginacion-filtros`](bitacora/2026-10-15-get-paginacion-filtros/DOCUMENTACION.md). Todo endpoint nuevo de lista tiene que seguir la convención de `docs/frontend/contrato/api.md` (sección 1, "Listados").
     - ~~Admin de servidores (tokens, licencias, panel)~~: **hecho el 2026-10-16**, solo en local (migración `12` y endpoints `/api/v1/admin/servers`). Ver [`2026-10-16-api-admin-servidores`](bitacora/2026-10-16-api-admin-servidores/DOCUMENTACION.md).
     - ~~Configuración del ELO y recálculo~~: **hechos el 2026-10-16**, solo en local (migración `13`, la simulación, y endpoints `/api/v1/elo/config` y `/api/v1/admin/elo/*`). Recalcular pide doble confirmación (`confirm: "estoy seguro"`). Ver [`2026-10-16-api-elo-config`](bitacora/2026-10-16-api-elo-config/DOCUMENTACION.md).
     - ~~Perfiles sin reclamar, `!claim` y varios SteamID por ficha~~ (base y backend): **hechos el 2026-10-16**, solo en local (migración `15` y endpoints). El **plugin 2.2.0** con `!claim` quedó hecho el 2026-10-18 ([`2026-10-18-plugin-claim`](bitacora/2026-10-18-plugin-claim/)) y sale en el corte. Falta el frontend. Ver [`2026-10-16-claim-steamid`](bitacora/2026-10-16-claim-steamid/DOCUMENTACION.md).
     - ~~Demos desde el admin~~: **hechas el 2026-10-16**, solo en local (migración `14` y endpoints `/api/v1/admin/demos*` y `/api/v1/admin/demo-workers`): resumen, listado, reintentar una demo perdida y tokens del Worker de demos (el token nuevo pide doble confirmación). Ver [`2026-10-16-api-demos-admin`](bitacora/2026-10-16-api-demos-admin/DOCUMENTACION.md).
     - ~~Preferencias de la cuenta (`preferences.theme_fx`)~~: **hechas el 2026-10-18**, solo en local (migración `18` y `GET`/`PATCH /api/v1/me/profile`), a pedido del frontend. Ver [`2026-10-18-preferencias-perfil`](bitacora/2026-10-18-preferencias-perfil/DOCUMENTACION.md).
     - ~~Plantilla "Grupos de doble eliminación + playoffs" (`groups_double`) y sorteo~~: **hechos el 2026-10-18**, solo en local (migración `17` y `POST /api/v1/events/{id}/draw`). Ver [`2026-10-18-torneo-grupos-doble`](bitacora/2026-10-18-torneo-grupos-doble/DOCUMENTACION.md).
     - ~~Estado de los servidores, cambio de contraseña y mis partidas~~: **hechos el 2026-10-19**, solo en local (migración `19` y `GET /api/v1/servers/status`, `POST /api/v1/me/password`, `GET /api/v1/me/matches`, filtro `server` en `GET /api/v1/matches`). El contrato del frontend pasó a `docs/frontend/contrato/` (un archivo por módulo). Falta consultar RBK con A2S cuando se cargue su `connect_address`. Ver [`2026-10-19-api-servidores-password-historial`](bitacora/2026-10-19-api-servidores-password-historial/DOCUMENTACION.md).
     - ~~Ping, modo, región y partidas en vivo en el estado de los servidores~~: **hechos el 2026-10-19**, solo en local (migración `20` y campos nuevos en `GET /api/v1/servers/status` y en el admin de servidores). Probados en local (pruebas SQL, unitarias y de integración). Después del corte, cargar modo y región del servidor real y de RBK. Ver [`2026-10-19-api-servidores-ping-modo-region`](bitacora/2026-10-19-api-servidores-ping-modo-region/DOCUMENTACION.md).
     - ~~Desvincular un SteamID (con aprobación del admin) y elegir el principal desde Mi perfil~~: **hechos el 2026-10-19**, solo en local (migración `21`, `POST /api/v1/me/steam/{steamid}/unlink` y `/primary`). Probados en local (pruebas SQL, unitarias y de integración). Falta el frontend. Ver [`2026-10-19-api-steam-desvincular-principal`](bitacora/2026-10-19-api-steam-desvincular-principal/DOCUMENTACION.md).
     - ~~Cancelar el pedido de desvincular un SteamID y fecha del último cambio de contraseña~~: **hechos el 2026-10-19**, solo en local (migración `22`, `DELETE /api/v1/me/steam/{steamid}/unlink` y `password_changed_at` en el usuario). En la misma tanda, `/auth/me` con una sesión cerrada pasó a responder `401` en vez de `500` (bug reportado por el frontend). Probados en local (pruebas SQL, unitarias y de integración). Falta el frontend. Ver [`2026-10-19-api-cancelar-desvincular-fecha-password`](bitacora/2026-10-19-api-cancelar-desvincular-fecha-password/DOCUMENTACION.md).
     - ~~Temporadas (medallas al top y reinicio del nivel 10)~~: **hechas el 2026-10-21**, solo en local (migración `24`, endpoints `/api/v1/seasons*`, `/api/v1/players/{id}/seasons` y `/api/v1/admin/seasons*`, y el script del cron `pnpm season:tick`). Probadas en local (pruebas SQL, unitarias y de integración). En el corte: aplicar la `24` y abrir la primera temporada **con inicio antes del primer mix**, para que cuenten todos los mixes (BETA, el nombre puede cambiar; decidido por Daniel el 2026-10-24). No se puede con el botón del admin (`season_start` la abre en `now()`): se hace con el SQL de [`2026-10-24-frontend-ranking/pruebas/temporada_beta_local.sql`](bitacora/2026-10-24-frontend-ranking/pruebas/temporada_beta_local.sql), ya probado en local. **El cierre automático necesita el VPS** (timer de systemd y `season.env` con la clave de servicio, en el plan del VPS); hasta entonces se cierra con el botón. Falta el frontend. Publicar `CHANGELOG_DISCORD.txt` cuando la web nueva esté en línea. Ver [`2026-10-20-temporadas`](bitacora/2026-10-20-temporadas/DOCUMENTACION.md).
     - ~~Ajustes manuales de ELO desde el admin y sin "Recalcular ELO"~~: **hechos el 2026-10-21**, solo en local (migración `25`, `/api/v1/admin/elo/adjustments` y `GET /api/v1/players/{id}/elo-adjustments`; se borraron `POST /api/v1/admin/elo/recompute` y `/simulate`). Probados en local (pruebas SQL, unitarias y de integración). La web vieja conserva su botón hasta el corte (pedido de Daniel). Falta el frontend. Ver [`2026-10-21-ajustes-elo-admin`](bitacora/2026-10-21-ajustes-elo-admin/DOCUMENTACION.md).
     - **"Olvidé mi contraseña"** (pendiente): necesita el envío de correos (Resend, plan del VPS). Cuando esté, `POST /auth/recover` con el enlace al frontend y la pantalla para poner la nueva.
     - ~~Mixes en vivo e interrumpidos~~: **hechos el 2026-10-17**, solo en local (migración `16` y endpoints `/api/v1/mixes/live*`, `/api/v1/admin/mixes/*` y `review` en partidas). Aprobar el ELO pide doble confirmación y vincula el juego si se jugaba con `!match`. Ver [`2026-10-17-api-mixes-en-vivo`](bitacora/2026-10-17-api-mixes-en-vivo/DOCUMENTACION.md).
- **Baneos gestionados desde la web** (plan aprobado el 2026-10-26): **base y API hechas el 2026-10-26**, solo en local (replanteo `31`, rama `feat/backend-api-fase-1`). Tabla `bans` (lista única para todos los servidores, incluido RBK), rol `moderator` (permanente solo admin; el moderador cambia o levanta cualquiera que no sea permanente), funciones del plugin (`csstv_ban_check`, `csstv_bans_since`, `csstv_ban_add`, `csstv_ban_lift`) y `/api/v1/bans`, `/api/v1/players/{id}/bans` y `/api/v1/admin/bans*`. Ver [`2026-10-25-baneos-web`](bitacora/2026-10-25-baneos-web/DOCUMENTACION.md). Falta, en este orden:
  - el frontend: página pública "Baneos", Administración › Baneos, el botón "Banear", el aviso en la ficha y `moderator` en los roles de Administración;
  - el plugin `csstv_bans` (congelado hasta el final, o como excepción si Daniel la pide): consulta al conectarse, sincronización cada 3 minutos y al empezar cada mapa (no cada 30 s, para no cargar el #1; Daniel, 2026-10-26) y `!syncbans` para moderadores y admins. También la importación de los `banned_user.cfg` del real y de RBK;
  - el despliegue con la web nueva (Daniel, 2026-10-26): el plugin, en el servidor real y en flow (build licenciado) en la misma tanda. Está en la lista de plugins que esperan la web nueva (punto 1.5).
- ~~**Maestra de mapas**~~ (pedido por Daniel el 2026-10-24): **backend hecho el 2026-10-25**, solo en local (replanteo `30`). Es el catálogo `map_pool`:
  - un mapa disponible o retirado (no se borra);
  - `mixes`: el select de Mixes;
  - `veto_default`: el pool por defecto del veto;
  - la foto de hasta 2 MB.

  Además, cada torneo tiene su pool, que elige el organizador, y cada PCW el suyo, que elige quien publica. Ver [`2026-10-25-pool-mapas-torneos-pcw`](bitacora/2026-10-25-pool-mapas-torneos-pcw/DOCUMENTACION.md), que reemplazó el diseño de [`2026-10-25-maestra-mapas`](bitacora/2026-10-25-maestra-mapas/GUIA_IMPLEMENTACION.md).
  - **Frontend en `kyan/newcmleague`:** catálogo de mapas en Administración, selección para Mixes, fotos de mapas, selector de pool en torneos y PCW. El formulario de torneo valida el pool por defecto y el personalizado, respeta el máximo y permite retirar mapas ya incluidos sin perder el estado del borrador. **No está desplegado**; el plugin sigue pendiente para informar los `.bsp` instalados en cada servidor.
  - **Plugin, en pausa por el orden de trabajo:** para la advertencia "a este servidor le faltan N mapas" en `GET /api/v1/admin/servers`, el reporter tiene que informar los `.bsp` de `maps/` (por ejemplo, al validar la licencia o al cargar un mapa). Hoy no lo hace.
- ~~**Pedidos del frontend de Mixes**~~ (2026-10-24, bitácora [`2026-10-24-frontend-mixes`](bitacora/2026-10-24-frontend-mixes/GUIA_IMPLEMENTACION.md)): **hechos el 2026-10-25** (`677425d`), solo en local y sin migración: `match_id` en el `404` de `GET /api/v1/mixes/live/{uid}`, `level` y `elo` en `PlayerLine` y `LivePlayerLine`, y `review` en `MixItem`. Ver [`2026-10-25-api-pedidos-mixes`](bitacora/2026-10-25-api-pedidos-mixes/DOCUMENTACION.md). Falta usarlos en el frontend.
- **Pedidos del frontend de Ranking** (2026-10-24, bitácora [`2026-10-24-frontend-ranking`](bitacora/2026-10-24-frontend-ranking/GUIA_IMPLEMENTACION.md)):
  - ~~Orden de los sin puesto en `GET /api/v1/seasons/{id}/standings` y en la vista previa del cierre~~: **corregido el 2026-10-24** (`5f786eb`, rama `feat/backend-api-fase-1`, con push): `runList` acepta `elo:desc`.
  - ~~(Opcional) `teams`, `rating`, `kd` y el filtro `level` en esa respuesta~~: **hecho el 2026-10-25**, solo en local (replanteo `30`): rating y K/D de los mixes de la temporada (guardados en la foto del cierre), equipos actuales, filtros `level` y `team` y orden por `rating` y `kd`. Ver [`2026-10-25-ranking-temporada-columnas`](bitacora/2026-10-25-ranking-temporada-columnas/DOCUMENTACION.md). **Frontend implementado en `kyan/newcmleague`**: la tabla de temporada muestra y permite ordenar Rating y K/D, además de equipos. Falta integrar/desplegar la rama.
- **Pedidos del frontend de Perfil público** (2026-10-24, bitácora [`2026-10-24-frontend-perfil-publico`](bitacora/2026-10-24-frontend-perfil-publico/GUIA_IMPLEMENTACION.md)):
  - ~~`is_captain` en `GET /api/v1/players/{id}/teams`~~: **hecho el 2026-10-24** (`5f786eb`, con push). Sin migración: la vista ya lo tenía.
- **Notificaciones, segunda etapa: hecha en local el 2026-10-29, sin desplegar** (bitácora [`2026-10-29-notificaciones-programadas`](bitacora/2026-10-29-notificaciones-programadas/GUIA_IMPLEMENTACION.md)): replanteo `35` con `notify_due()` y el timer `cmleague-notify` (partida de torneo o PCW en 1 hora, PCW vencida sin rival, temporada por terminar 24 horas antes, partida de torneo sin resultado a las 3 horas y VIP que vence en 3 días). En el VPS ya corre contra staging desde el 2026-10-29 (`cmleague-notify.timer`, con la `35` en staging). **Frontend implementado en `kyan/newcmleague`**: textos y navegación de los tipos programados, incluido `match_no_result` para la categoría de administración y los avisos de partida próxima, PCW y cierre de temporada. Falta aplicar la `35` en producción y desplegar la rama; no se ha validado la entrega real del timer en producción. La primera etapa (replanteo `28`) está hecha en local, sin desplegar.
- **Estadísticas de partida: frontend** (2026-10-25, bitácora [`2026-10-25-stats-partida`](bitacora/2026-10-25-stats-partida/PLAN.md), sección 4): el backend (replanteo `29`) está hecho en local. **Frontend implementado en `kyan/newcmleague`**: pestañas General/Avanzado/Entrada/Clutch en las salas de mix y matchmaking, y jugadas clave en el perfil público (`KeyPlays`). La tarjeta independiente "Estilo de juego" sigue sin constar como implementada. Falta integrar/desplegar la rama.
- **Estadísticas de partida: lo que necesita el plugin, en pausa** (decidido por Daniel el 2026-10-25): precisión, KAST, RWS, rondas sobrevividas, trades, clutches perdidos, kills por minuto, MVP por ronda y Swing. No se planifica por el riesgo de lag en el servidor; si se retoma, medir antes con `csstv_perf`.
- **Dependencias de desarrollo con avisos de seguridad** (`npm audit`: `sharp` y `miniflare` vía wrangler, y `source-map-js`): no corren en producción. Se corrigen al pasar wrangler a 4.151 o superior, en `web/backend` y en `cloudflare/demo-worker`.
- **Matchmaking viejo:** lo desarrollaba mchssj (rama `origin/feat/matchmaking-5v5`) y estaba inestable. Se borra en el corte (`03_matchmaking.sql`); si se rehace, es desde cero.

## 7. Deuda técnica

### 7.0 Prueba del replanteo `23` desactualizada

`docs/bitacora/2026-10-14-replanteo-modelo-datos/pruebas/23_whois.sql` espera `player_nick = 'Ficha23'`, pero desde la `09` el nick de una ficha vinculada a un usuario es su alias (`Alias23`). Por eso `correr.sh` se corta en la `23` y no llega a probar de la `24` en adelante. Hay que cambiar el valor esperado (encontrado el 2026-10-23; no se tocó, porque es de otro requerimiento). La `27` (2026-10-24) se probó con el mismo ciclo de `correr.sh`, a mano.

Además, `pruebas/24_temporadas.sql` falla en "la fecha de fin tiene que ser futura" sobre la base local de hoy, con o sin la `37` (visto el 2026-10-29; sin investigar). La `37` se probó con su propio ciclo a mano: aplicar, prueba, segunda aplicación que aborta, inversa con la estructura idéntica y volver a aplicar. Las pruebas de la `30`, `34` y `35` pasan con la `37` aplicada.

### 7.2 Ensayo del corte con la copia de producción del 2026-10-25 (02:02 UTC)

Cargada en la base local, con los replanteos 01 a 27 encima. Aparecieron dos datos que frenan el corte y hay que resolver en producción antes de aplicarlo (en la copia local se renombraron para seguir):

- **Alias repetido `musul`** (frena la `09`): dos cuentas. La original es del 2026-10-08 y tiene ficha (`18973074-…`). La otra es del 2026-10-20, sin ficha (`18b6b088-…`), y parece un registro duplicado. En local quedó como `musul_2`. Falta que Daniel decida qué hacer con ella.
- **Nick repetido `geusz`** (frena la `27`): dos fichas sin cuenta, cada una con su SteamID. Una tiene 2 partidas y 2 equipos (`9321d9c9-…`); la otra, 4 partidas y ningún equipo (`401abdde-…`). En local, la segunda quedó como `geusz_2`. Falta decidir si se fusionan (¿misma persona con dos Steam?) o se renombra una.
- **`cargar_datos.sh` choca con `clip_config`:** la migración de clips crea la fila `id = 1` y la copia también la trae. Para cargar, se vaciaron las tablas de `public` antes de `public.sql`. Hay que sumarlo al script.

### 7.1 Voz en partida (reemplaza "`sm_deadtalk 0` obligatorio")

Daniel definió el 2026-10-16 (opción B): **en el calentamiento se escuchan todos; en la partida, solo el propio equipo, vivos y muertos.** Lo hacen los cfg de fase (`sv_alltalk 1` en `warmup.cfg` y `end.cfg`; `sv_alltalk 0` y `sm_deadtalk 2` en `live.cfg`), ya puestos en los dos servidores. Ver [`2026-10-16-chat-vivos-muertos`](bitacora/2026-10-16-chat-vivos-muertos/DOCUMENTACION.md).

## Contexto útil para una sesión nueva

- **Convenciones:**
  - Cada requerimiento va en `docs/bitacora/AAAA-MM-DD-slug/` con `PLAN.md` (no se edita después), `DOCUMENTACION.md`, `GUIA_IMPLEMENTACION.md` y `pruebas/` opcional, más una fila en el índice. Formato en [`bitacora/PLANTILLA.md`](bitacora/PLANTILLA.md).
  - Todo en español, con diagramas Mermaid.
  - Changelog para jugadores: `CHANGELOG_DISCORD.txt` en la carpeta del requerimiento. Texto plano, primera línea `v34frag X.Y.Z --  Changelog` (dos espacios después de `--`), con tuteo y sin detalles técnicos.
- **Credenciales:** todas en el `.env` de la raíz, que no se versiona. `SFTP_CSS_*_MVZG` es el #1 (nuevo, desde el 2026-11-02), `SERVER2_*` es flow (#2), `SFTP_CSS_*` sin sufijo es el servidor real de ExtremeHost (#3) (`SERVER1_*` era RBK, dado de baja el 2026-10-29), `FTP_WEB_*` es la web, `PTERO_PANEL_*` es la API del panel, y además `DEMO_WORKER_TOKEN` y `ACCELERATOR_CRASH_KEY`. Para SFTP se usó `paramiko` en un entorno virtual aparte.
- **Servidor local de pruebas:**
  - Está en `E:\CSS DEDICATED SERVER\server`: SourceMod 1.10, Accelerator, puerto 27016, RCON con la clave de `cstrike\cfg\server.cfg`.
  - Las pruebas se hacen con bots en `$2000$` y equipos desparejos (3 contra 1), con la build de depuración (`spcomp csstv_reporter.sp CSSTV_DEBUG=`) y `csstv_debug_fakecmd <userid> <comando>`.
  - **Envía a la Supabase real:** poner `csstv_send 0` después de cada carga del cfg y vaciar `data/csstv/queue/` antes de reiniciar.
  - Scripts en `docs/bitacora/2026-10-13-plugin-1-6-0/pruebas/lib.sh`.
  - **Con la Supabase local corriendo** (Docker), srcds toma la interfaz de Docker (`172.24.0.1`): RCON va por esa dirección.
  - **Bots:**
    - `bot_add_ct <nombre>` solo acepta nombres de `BotProfile.db`. Para otros nombres se usa `sm_rename`; con `CSSTV_DEBUG`, el SteamID falso sale del nombre actual.
    - Un `jointeam` de un bot que procesa el motor **tira el servidor**, aun sin nuestro plugin. Para moverlos se usa `!team` / `sm_team`.
- **Servidores (numeración del 2026-11-02):**
  - **#1:** "MVZG", nuestro, en el mismo panel y la misma máquina que flow, acceso `SFTP_CSS_*_MVZG`. Revisado el 2026-11-02 (punto 1.44).
  - **#2:** flow, externo, build licenciado, acceso `SERVER2_*` sin panel ni consola.
  - **#3:** el servidor real de siempre ("servidor real" o "#1" en todo lo anterior al 2026-11-02). ExtremeHost (Pterodactyl, Linux), SourceMod 1.10. No tenemos RCON: se verifica con la consola del panel o con logs por SFTP.
  - Los servidores de terceros (flow) llevan build licenciado, nunca el `.smx` genérico. **Regla:** todo despliegue va al #1, al #2 y al #3 en la misma tanda (ver `CLAUDE.md`).
- **Pruebas de SQL:** PostgreSQL 18 local (`initdb` + `pg_ctl` en un puerto libre), `docs/bitacora/2026-10-11-elo-jugadores/pruebas/stub_supabase.sql`, todas las migraciones en orden y después los `pruebas_*.sql`.
