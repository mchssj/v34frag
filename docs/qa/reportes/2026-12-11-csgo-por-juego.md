# QA csgo: todo separado por juego, etapa 1 (2026-12-11)

Cuentas: `admin` (daniloev), `moderator`, `support`, `organizer`, `csgo_sinvip` (jugador sin VIP). Ambiente: worktree `v34frag-csgoweb` (web en 5173, API en 8787, Supabase local con el replanteo 183).

Recorrido:
- **Por la API:**
  - baneos por juego y en todos los juegos;
  - `GET /bans` y `/players/{id}/bans` con `game`, y `PlayerDetail.bans`;
  - `mm/state.by_game` y `mm/profile.sanctions`;
  - sanciones y exclusiones de la cola: listar y levantar por juego;
  - IPs sueltas por juego, bloqueos por reconexión y reportes de la cola por juego;
  - cupo del soporte;
  - equipos: crear, nombre y sigla repetidos en otro juego, tope por juego, ranking, búsqueda y `players/{id}/teams`.
- **En el navegador, cambiando el juego de arriba:**
  - Administración › Baneos, con todas sus pestañas y el diálogo **Banear** con la casilla;
  - Jugadores, Usuarios y Equipos, y el resto de Administración (28 pantallas por juego);
  - las 22 pantallas del jugador (Inicio, Jugar, Partidas, Mixes, Torneos, PCW, Ranking, Ranking de equipos, Tienda, Inventario, ELO, Mi equipo, Buscar equipo, Quiénes somos, Perfil, Temporada, perfiles públicos y Ayuda);
  - el buscador de arriba;
  - soporte, moderador y organizador;
  - celular (390) en tema oscuro.

Capturas en `E:\Css V34 Web\v34frag-csgoweb\web\frontend\e2e\qa\capturas\qa-csgo-*\` (ignoradas por git).

**Lo que no se pudo probar y por qué:**
- **Un reporte de la cola de CS:GO:** en la copia no hay ninguna sala ni partida de CS:GO, y el juego del reporte sale de ellas (`mm_report_game`). El filtro sí se probó: los 8 reportes salen en v34 y ninguno en CS:GO.
- **Que el baneo saque de la cola:** el anticheat es obligatorio y la cola está cerrada por la temporada.
- **Un `!ban` en un servidor de CS:GO de verdad.**
- **La guarda de PCW:** publicar pide VIP. Se revisó en el código: el trigger `teams_game_rules` rechaza poner un equipo de CS:GO como padre del bando de la PCW, y `tournament_registrations_game` rechaza inscribirlo en torneos.

## Resultado de la etapa 1

La separación por juego de la etapa 1 **funciona**. No encontré ningún módulo de la etapa 1 mezclado.

- **Baneos:**
  - El de v34 no aparece ni frena en CS:GO.
  - El de "todos los juegos" aparece en los dos con la etiqueta **Todos los juegos** y frena en los dos (`by_game`).
  - Uno de CS:GO puesto encima del de todos deja los dos activos, y el diálogo lo avisa.
  - La casilla viene apagada.
- **Sanciones y exclusiones de la cola:**
  - Cada juego tiene las suyas, y **Mis sanciones** muestra las del juego elegido.
  - Levantar la de CS:GO no toca la de v34.
- **IPs y bloqueos:** las IPs sueltas se filtran por juego, y las de "todos" salen en los dos. Lo mismo los bloqueos por reconexión.
- **Equipos:**
  - Mismo nombre y sigla en otro juego: se acepta.
  - El tope de capitanías es por juego (`led: {v34: 1, csgo: 1}`).
  - Mi equipo, Buscar equipo, el ranking, el buscador, el pie de la barra lateral, el inicio y Administración › Equipos muestran los del juego elegido.
  - Un equipo de v34 abierto por link estando en CS:GO lleva la etiqueta "EQUIPO · CS:S V34".
- **Hallazgos:** los de abajo son de avisos y textos, no de mezcla de datos.

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|
| 1 | medio | Administración › Baneos › **Banear** con **Banear en todos los juegos** | El baneo de todos los juegos levanta sin avisar el baneo que la persona ya tenía en un juego (si vence antes). El diálogo solo avisa cuando el que se reemplaza es del mismo alcance (`b.game === scope`), y el que se levanta puede ser del otro juego, que no se está viendo. El manual sí lo dice ("reemplaza además los de cada juego que terminen antes"), pero en el diálogo no aparece. | 1) En v34, banear un SteamID por 1 día. 2) Cambiar a CS:GO, banear al mismo con la casilla y 1 semana: solo sale el aviso general. 3) El de v34 quedó "Reemplazado por un baneo nuevo". Se reprodujo dos veces: por la API con `csgo_sinvip` y por la web con `76561190000099901`. | Un aviso como el de siempre: "Ya tiene un baneo activo en CS:S v34 (hasta …). Este lo reemplaza y el anterior queda levantado." | `BanDialog.tsx:181` (`const replaces = actives?.find((b) => b.game === scope)`); captura `qa-csgo-banui/03-csgo-todos-dialogo.png` y `05-v34-todos.png` |
| 2 | medio (ya conocido, con un efecto nuevo) | Diálogo **Banear** con un nick que tiene `_` | Los avisos "Ya tiene un baneo activo en …" y "Ya está baneado en todos los juegos" no salen. El diálogo busca los baneos activos por el alias (`activeBansForOptions(targetLabel(target))`), y el buscador no encuentra nicks con guion bajo: `GET /bans?q=csgo_sinvip` da 0 con un baneo activo, y `q=sinvip` da 1. Es el error viejo de `searchTerm`, pero ahora además esconde el aviso de los dos baneos a la vez. | Banear a `csgo_sinvip` teniendo ya uno activo. | Buscar los activos por `player_id` o `steam_id`, no por el texto | `BanDialog.tsx:170-180`; `web/backend/src/lib/db.ts` (`searchTerm`) |
| 3 | bajo | Administración › Usuarios, detalle de la cuenta | Dice "Baneado hasta el 12 dic 2026: QA prueba csgo", sin el juego. En Jugadores, la misma persona dice "Baneado en CS:GO hasta el 12 dic 2026". | Banear en CS:GO, elegir CS:GO arriba y abrir la cuenta en Usuarios. | "Baneado en CS:GO hasta …", como en Jugadores (`inScope(ban.game)`) | `AccountsTab.tsx:372-374` frente a `FichasTab.tsx:467-469`; captura `qa-csgo-fichas/csgo-cuentas.png` |
| 4 | bajo | Administración › Equipos en CS:GO | Salen los filtros **Nombre reportado**, **De draft** y **En un torneo**, que son cosas de v34 (los torneos y el draft todavía no existen en CS:GO). **Nombre reportado** no muestra nada en CS:GO a propósito (`game === "v34"`), pero el filtro queda. | Elegir CS:GO y abrir Administración › Equipos. | Esconderlos en CS:GO o explicar que son de v34 | `AdminTeamsPage.tsx:194`; captura `qa-csgo-movil/csgo-_admin_teams.png` |
| 5 | bajo | Mi equipo sin equipo, en CS:GO | El texto dice "Todavía no hay torneos de CS:GO", pero debajo sigue el atajo **Torneos oficiales**. | Con una cuenta sin equipo de CS:GO, abrir Mi equipo. | Sin el atajo en CS:GO, o que diga que los torneos son de v34 | captura `qa-csgo-moderator/csgo-_myteam.png` |
| 6 | bajo (viejo) | Jugar en CS:GO y en v34 | `block_reason` habla de vos: "Tenés un baneo activo en los servidores", "Tenés una sanción vigente". El resto de la web trata de tú. Viene del replanteo 48, pero ahora se ve también en CS:GO. | `GET /mm/state` → `by_game.*.block_reason` | "Tienes …" | `supabase/replanteo/48_matchmaking.sql:342` |
| 7 | bajo (viejo) | Jugar, aviso de exclusión | Doble punto: "Puedes volver a jugar el 11/12, 08:42 p. m..". | Con una exclusión de la cola vigente, abrir Jugar. | Un solo punto | `PlayPage.tsx:149-150` |

**Ya conocidos (no son hallazgos):**
- El medidor de ELO de Jugar muestra el de v34.
- "Los mejores de la temporada", "Partidas en vivo" y "Tus últimas partidas" de Jugar no filtran por juego.
- La pestaña **Sanciones de PCW** de Administración › Equipos es la de v34 en los dos juegos.
- Las invitaciones a grupos y los reemplazos usan el ELO de v34.
- El buscador no encuentra nicks con `_` (ver el #2).
- **Ruido del ambiente:** `GET /cosmetics?players=…` da 400 en Quiénes somos, porque el id de la ficha de `csgo_prueba` (`00000000-0000-0000-0000-0000000c5601`) no es un uuid válido para la API.

## Módulos por juego

(a) separado por juego · (b) común a propósito · (c) todavía mezclado o solo de v34.

| Módulo | Clase | Nota |
|---|---|---|
| Administración › Baneos (Activos, Vencidos, Levantados, Todos) | (a) | Contadores, lista, detalle e historial de la persona por juego. Los de todos, con su etiqueta |
| Baneos › Matchmaking (sanciones y exclusiones de la cola) | (a) | Levantar pasa el juego |
| Baneos › Jugadores (reportes de la cola) | (a) | Insignia de pendientes por juego |
| Baneos › IPs sin ficha | (a) | |
| Baneos › Bloqueos por reconexión | (a) | El juego sale del servidor |
| Baneos › Comentarios, Tierlists, Imágenes y Actividad del soporte | (b) | Comunes, según la documentación |
| Diálogo **Banear** y casilla "Banear en todos los juegos" | (a) | Ver #1 y #2 |
| Cupo del soporte | (b) | Se cuenta por persona; `banned` es por juego |
| Administración › Jugadores (fichas) | (b) ficha, (a) baneo | "Baneado en CS:GO …" |
| Administración › Usuarios (cuentas) | (b) cuenta, (a) baneo | Ver #3 |
| Administración › Equipos | (a) | Ver #4. **Sanciones de PCW**: (c), ya conocido. **Configuración equipo**: común |
| Mi equipo, Crear equipo y Buscar equipo | (a) | |
| Ranking de equipos (página e inicio) | (a) | CS:GO vacío, con su mensaje |
| Buscador de arriba (equipos) | (a) | Los jugadores, torneos y páginas son comunes |
| Pie de la barra lateral ("Capitán de …") | (a) | |
| Perfil público: sus equipos | (a) | |
| Jugar: bloqueo, sanción, exclusión y Mis sanciones (`by_game`) | (a) | |
| Jugar: medidor de ELO | (c) | Ya conocido |
| Jugar: en vivo, recientes, top y cierre de temporada | (c) | Ya conocido o etapa 2 |
| Inicio: tarjeta Jugar | (a) | |
| Inicio: Tu nivel, Top jugadores, En vivo ahora, Torneos activos y Próximas partidas | (c) | Etapas 2 y 3 |
| Barra **EN VIVO** de arriba (el mix de v34 también en CS:GO) | (c) | La misma familia que el feed de Jugar |
| Ranking de jugadores | (c) | Tiene la pestaña de ELO de CS:GO del port, pero temporadas, medallas e histórico son de v34 (etapa 2) |
| Perfil: estadísticas, historial, ELO y medallas; `/elo` y `/season/N` | (c) | Etapa 2 |
| Partidas, Resultados y Mixes | (c) | La API no tiene `game` (etapa 2) |
| Torneos, PCW y Administración › Torneos | (c) | Etapa 3. El organizador ve **Crear torneo** igual en CS:GO, y crea uno de v34 |
| Administración › Servidores y ELO | (c) | Muestra los de los dos juegos; la API acepta `game`, pero la página no lo usa (etapa 3) |
| Administración › Matchmaking (General, Mapas, Sonidos, Servidores, Salas, Métricas y Aceptaciones) | (c) | Etapa 3. General y Mapas ya van por modo, con los modos de CS:GO |
| Administración › Ranking, Temporadas, Medallas, Mapas, Clips y Anticheat | (c) | Etapa 3. El anticheat es común a propósito |
| Tienda, Inventario y Administración › Tienda | (b) | Puntos, monedas y VIP comunes. CS:GO tiene su pestaña de cosméticos |
| Cuenta, perfil propio, notificaciones, amigos, Quiénes somos y Ayuda | (b) | |

## Lo que quedó creado

Nada. Borré todo con la API de Administración o con SQL en la Supabase local:
- **Baneos:**
  - seis: `ee08e690…`, `427c8460…` y `8ed14e42…` de `csgo_sinvip`, y `b84c023a…`, `038d5663…` y `7939077c…` del SteamID inventado `76561190000099901`, que no tenía ficha ni se le creó;
  - dos IPs sueltas, `203.0.113.77` (CS:GO) y `203.0.113.78` (todos): `4eb5d1e9…` y `be21f2e0…`.
- **Sanciones de la cola de `csgo_sinvip`** (las metí por SQL, porque no hay forma de generarlas sin jugar): sus filas de `mm_penalties`, `mm_penalty_log` (408 y 409) y `mm_bans`. No tenía ninguna antes.
- **Equipos:**
  - `QA Equipo v34` de v34 (`e57e8642…`), `QA Equipo v34` de CS:GO (`0963205c…`) y `QA Equipo GO 2` (`33490bce…`), borrados con `DELETE /admin/teams`;
  - los 3 avisos "Se borró el equipo" que eso le mandó a `csgo_sinvip` (27364 a 27366).
- **Otros:** una visita de perfil de `csgo_sinvip` a `musul`.
- **Comprobación:** los conteos volvieron a los del principio (103 baneos, 225 equipos, 12 IPs y 119 sanciones, todo de v34).
- **Archivos:** borré las pruebas temporales (`_qa-csgo-*.tmp.spec.ts`) y `test-results/qa-csgo`. La API y la web siguen corriendo.

## Ideas (no son bugs)

- **Jugar en CS:GO** dice "Todavía no hay servidores de CS:GO" (`servers.by_game` solo trae v34), aunque Administración › Servidores tiene "CS:GO local de pruebas". Seguramente no está habilitado para la cola en la copia. Vale la pena revisarlo antes de que Daniel pruebe.
- En Administración, las pantallas de las etapas 2 y 3 se ven igual en los dos juegos y no avisan que muestran todo o solo v34. Un aviso chico ("Esta sección todavía no se separa por juego") evitaría pensar que un torneo creado en CS:GO es de CS:GO.
