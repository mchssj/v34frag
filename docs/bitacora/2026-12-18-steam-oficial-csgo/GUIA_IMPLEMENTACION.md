# Cuenta oficial de Steam para jugar CS:GO: guía de implementación

## Estado

**Desplegado el 2026-12-19** (15:28 a 15:30 UTC): replanteos 190, 191 y 192 en la base de producción, API y web `30377928` desde `main`, 72 imágenes en el R2 y los plugins en el CS:GO #1 de MVZG. **CS:GO quedó deshabilitado**, sin avisar a nadie. Respaldo previo: `20261219T152343Z` (también en R2). Falta un grupo de dos y vincular una cuenta real en producción (ver "Falta").

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/supabase/190_steam_oficial_csgo.sql` y `reversas/190_…` | Tablas, esquema `interno` y las funciones y vistas que buscan de quién es un SteamID |
| `web/backend/src/routes/steam.ts`, `lib/steam-openid.ts`, `schemas/steam.ts` | Rutas de vinculación y de admin |
| `web/backend/src/lib/{errors,ratelimit}.ts`, `wrangler.toml` | Errores `V9001` y `V9002`, y el límite `steamLink` |
| `web/backend/src/routes/{matches,live,clips,pcw-play}.ts` | En CS:GO no se devuelve el `steam_id`, y el ELO sale de la cuenta de Steam |
| `web/frontend/src/features/steam/`, `routes/_app/steam-return.tsx` | Ventana, Vinculación, vuelta de Steam y sección de admin |
| Otras pantallas de la web | Textos según el juego: equipos, torneos, inicio, tarjeta, sala, tienda y anticheat |
| `csgo_port/scripting/`, `plugins/`, `servidor/csgo/cfg/sourcemod/csstv_reporter.cfg` | `!claim` solo como aviso y `csstv_validate_steamid "1"`. Reporter 2.13.4-juegos, skins 1.2.2 y Bridge 1.4.2-juegos |
| `web/backend/scripts/copia-produccion.sh`, `supabase/schema/volcar.sh`, `deploy/supabase/migrar-vps.sh` | Copian también el esquema `interno` |
| `docs/manual/`, `terms/`, páginas legales | Ver `DOCUMENTACION.md` |

## Despliegue (hecho el 2026-12-19)

El detalle está en la [guía de los guantes](../2026-12-18-csgo-guantes/GUIA_IMPLEMENTACION.md): fue una sola tanda. Queda el punto 6.

Con el visto bueno de Daniel y CS:GO todavía deshabilitado:

1. Respaldo de la base y ensayo del `190` con `rollback`, y `prueba_190.sql`, que termina en `rollback`.
2. Aplicar `190_steam_oficial_csgo.sql`.
3. Confirmar que la API de producción tiene `SUPABASE_SERVICE_KEY`: sin ella, vincular responde 501.
4. API y después web.
5. Servidor de CS:GO #1 (`38935e89`): los tres `.smx` y `csstv_reporter.cfg`. Se cargan al cambiar de mapa o reiniciar, con la confirmación de Daniel justo antes. Los de v34 (#1, #2, #3 y #4) no se tocan.
6. Vincular una cuenta real y buscar partida antes de activar los modos de CS:GO.

## Pruebas

### Base (copia local)

`pruebas/prueba_190.sql`: 71 comprobaciones correctas. Incluye el mismo número en v34 y en CS:GO, cola, ELO, baneos, cambio y baja de la cuenta, equipos, borrado de fichas y la lista pública de baneos. La ida y vuelta con la inversa dejó iguales funciones, vistas y permisos (comprobado con la primera versión; después se volvió a aplicar la inversa y el `190` dos veces, sin errores).

### API y web

| Qué | Resultado |
|---|---|
| API `pnpm test` y `tsc` | 866 pasaron; limpio |
| Web `tsc -b`, `eslint` de lo cambiado y `vitest` | 986 de 988 en la corrida completa; las 2 que fallaron por tiempo (`ServerIpBansPanel`) pasan solas |
| Navegador, con Playwright | Ventana, ida a Steam, respuesta inventada rechazada por Steam, Vinculación, admin y cola |
| QA por rol | `docs/qa/reportes/2026-12-18-{csgo,usuario,admin}-steam.md` |

### Lo que corrigió el QA

- `ban_list` mostraba sin sesión la cuenta de Steam de los baneados en CS:GO, y atribuía un baneo de CS:GO al jugador de v34 con el mismo número.
- Un baneo de CS:GO sigue al número de la cuenta en el servidor; la web no lo tenía en cuenta si la cuenta pasaba a otra ficha.
- Borrar una ficha con cuenta de Steam, con un baneo activo en todos los juegos o con un baneo sin SteamID ahora se rechaza y explica por qué.
- Invitar a un equipo de CS:GO miraba el SteamID de v34.
- El admin podía poner un `STEAM_0:…`, un link de otro sitio o un número recortado.
- Inicio y Tarjeta no avisaban que falta la cuenta a quien ya tiene ficha de v34.
- La ventana de "Quitar cuenta" parecía cargando, y otros textos.

## En qué se apartó del plan

- **`mm_party_respond`** no se tocó: un jugador sin cuenta puede entrar al grupo, y `mm_join` revisa a todo el grupo al buscar.
- **`steam_owner_in`** está en el esquema `interno`, no en `public`, para que nadie pregunte por la API de la base de quién es una cuenta.
- **`!claim` en CS:GO ya no vincula** (Daniel, 2026-12-18): Steam identifica a cada uno y la cuenta se vincula en la web. Queda como aviso. La base no mira el código, así que un plugin viejo tampoco vincula.
- **Respuestas que iban a la consola** (Daniel, 2026-12-18): las que llegan después de una consulta a la web (`!claim`, `!match`, la lista local de bloqueos) o desde el menú de elegir lado ahora van al chat.
- **Menús de skins (`cml_skins` 1.2.3)** (Daniel, 2026-12-18): `!knife` y `!ws` se vuelven a abrir en la misma página cuando la base guarda. `!ws` marca las skins de un cuchillo que el jugador no tiene o no lleva puesto, y avisa al elegirlas. Probado con un bot en el local: la Bayonet pasa de la skin 563 a la 42.
- **Aviso en la tienda** (Daniel, 2026-12-18): la ficha de una skin de cuchillo dice si no tienes ese cuchillo (con «Ver el cuchillo») o no lo llevas puesto (con «Ponerme el cuchillo»). No impide comprarla. Es solo de la web (`CsgoPanel.tsx`).
- **Cambio de lado en CS:GO** (partida de Daniel con bots, 2026-12-18): después del cuchillo solo reaparecieron 2 de 5 en su equipo. `MoveToTeam` usaba `ChangeClientTeam`, que en CS:GO mata al que está vivo y deja a algunos muertos en el reinicio. Ahora usa `CS_SwitchTeam`, y después de cada reinicio revive a quien haya quedado muerto (`Timer_RespawnMissing`, que lo anota en el registro). Probado con 10 bots en el medio tiempo con y sin charla y en la prórroga: 10 de 10 vivos, sin que hiciera falta revivir a nadie. Y con Daniel, después del cuchillo con `!switch`: 10 de 10. **Sin este plugin no se abre el CS:GO #1 a jugadores.**
- **Contador de vivos apagado en CS:GO** (`csstv_alive_hud "0"`, Daniel, 2026-12-18): el juego ya los muestra arriba. Hay que subir también `cfg/sourcemod/csstv_reporter.cfg`.
- **Dinero en la prórroga:** medido, los 10 empiezan cada lado con 12000; los bots compran en el primer segundo y por eso parece que tienen menos. Sin cambios.
- **Partida corta con bots (2026-12-18):** 5-3 con dos prórrogas, guardada como de CS:GO, con ELO de CS:GO de 1000 a 1030 en la cuenta oficial de Steam y el de v34 sin cambios (1244, 119 partidas).
- **Colores del chat en CS:GO** (Daniel, 2026-12-18): CS:GO no acepta los colores RGB de ClientMod, y todo menos el verde salía en blanco. Ahora usa su paleta: verde `\x04`, rojo `\x07`, amarillo `\x09`, CT `\x0B`, T `\x10` y gris `\x08`, con un espacio antes del primer color, que CS:GO necesita para mostrarlo. Cambian `csstv_reporter`, `csstv_calladmin`, `csstv_password`, `csstv_qol`, `cml_anticheat_bridge` y `cml_skins` (su prefijo pasa de rojo a verde, como los demás). Compilado; **falta verlo en el juego**.
- **v34, reporter 2.13.4:** las respuestas tardías de `!claim` y `!match`, la lista local de bloqueos y el menú de elegir lado van al chat, como en CS:GO. Solo en el código: va a #1, #2, #3 y #4 en la misma tanda, sin mix en curso y con la confirmación de Daniel. **Falta probarlo en un servidor de v34.**
- **La cuenta de Steam es información pública** (Daniel, 2026-12-18: "en páginas como faceit también es información pública"). El plan decía que la ven solo el dueño y el staff. Las tablas de partidas y ELO quedan como están, legibles sin sesión.
- **Equipos y torneos de CS:GO** también piden la cuenta de Steam.
- **Launcher:** abre Steam en el navegador, no Vinculación. El launcher muestra `cmleague.lat` dentro de su ventana, así que no podía mandarla afuera sin publicar otra versión.

## Falta

1. ~~Un inicio de sesión real en Steam.~~ Hecho por Daniel en local el 2026-12-18: la cuenta quedó vinculada.
2. Un grupo de dos en la web (la copia local permite 1 por grupo; la regla está probada en la base), una sala y un reemplazo de CS:GO.
3. Los plugins en un servidor de CS:GO: solo se compilaron.
4. Menor: si un admin quita la cuenta mientras el jugador busca partida, ahora se le avisa a su pantalla, pero no se probó en el navegador.

## Cómo revertir

1. Web y API: desplegar la versión anterior. Van antes que la base, porque usan las tablas nuevas.
2. Base: `csgo_port/supabase/reversas/190_steam_oficial_csgo.sql`. Se pierden las cuentas vinculadas: guardar antes `player_steam_accounts` y `steam_account_log`.
3. Servidor de CS:GO: los `.smx` y el cfg anteriores.

## Prueba en el dedicado local con Steam real

`E:\csgo_ds` quedó preparado el 2026-12-18; Steam aceptó el token de repuesto (regenerado, estaba vencido) y el servidor arranca: los tres `.smx` nuevos (el Bridge sigue en `disabled/`), `csstv_validate_steamid "1"`, `sv_lan 0` y App ID `4465480` en `csgo/steam.inf` y `steam_appid.txt`. Se levanta con `E:\csgo_ds\iniciar-prueba-steam.ps1`, que lee `CSGO_GLST_REPUESTO` del `.env`. Los pasos y los errores conocidos están en [`csgo_port/servidor/README.md`](../../../csgo_port/servidor/README.md), "Servidor local de pruebas". Los archivos anteriores están en `E:\csgo_ds\respaldo-2026-12-18-steam\`: para volver al modo LAN, se copian encima.

En la misma PC, Steam cuenta el servidor como el juego abierto: **primero se abre CS:GO y después el servidor**. El GOTV va en el `27025` y `clientport` en el `27006`, porque el cliente usa el `27020` y el `27005`: si el servidor toma el `27005`, se queda con las respuestas que eran para el juego y la conexión no avanza.

**NoLobbyReservation (terceros, aprobado por Daniel para el local el 2026-12-18):** el CS:GO independiente pide una reserva de sala que solo dan los servidores de Valve; sin este plugin, el cliente entra y sale enseguida, y hasta reiniciar el juego ya no conecta a ninguno. Fuente: `github.com/eldoradoel/NoLobbyReservation`, compilado desde el código; sus firmas coinciden con `engine.dll` y `engine.so` 1.38.8.1. El servidor de MVZG no lo tiene: **hay que instalarlo antes de que alguien entre**.
