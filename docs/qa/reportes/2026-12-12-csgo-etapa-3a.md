# QA CS:GO, etapa 3a: todo separado por juego (2026-12-12)

Ambiente: worktree `v34frag-csgoweb` con el replanteo 185 aplicado en la Supabase local, API `:8787` y web `:5173` (no se reiniciaron).

**Cuentas:** `admin` (daniloev), `organizer`, `moderator`, `support`, `user` ("colapinto peek"), `csgo_prueba` y `csgo_sinvip`.

**Recorrido**, de punta a punta con datos `QA `:
- Mapas: API, Administración › Mapas, fotos con `?game=`, perfil › Mapas y la sala de la serie.
- Torneos: crear, editar, cambio de juego, pool, inscripción entre juegos, siembra, fixture, servidor de la partida, histórico, página pública, Administración › Torneos e Inicio.
- Draft: elegibles por juego y formulario.
- PCW: publicar, ofertas entre juegos, tablón, oferta y Tu anuncio.
- Partidas, con los filtros PCW y Torneo.
- Mi equipo con y sin equipo, Administración › Equipos y Ranking de equipos.
- Ayuda: las 7 páginas.
- Celular (390) y tema oscuro.

**No se pudo probar:**
- **El draft de CS:GO de punta a punta:** hay 0 jugadores aptos, porque nadie tiene ranking de CS:GO en la temporada.
- **Una PCW de CS:GO hasta la partida:** hacen falta 8 cuentas con ficha. La oferta de un equipo de otro juego se probó con una transacción y `rollback`.
- **"Iniciar la partida":** en la copia no hay servidores libres, y no conviene mandarles nada a los dedicados de CS:GO.
- **Partidas terminadas de CS:GO en Partidas:** no hay ninguna.

## Hallazgos

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|
| 1 | alto | Torneo de CS:GO › Gestionar partida › Horario y servidor; sala › Iniciar la partida | **Una partida de un torneo de CS:GO se vuelve de v34** si se le pone un servidor de v34:<br>- La lista de servidores trae todos: "CM League #1, #2, #3…" junto a "CS:GO local de pruebas".<br>- La base no rechaza un servidor de otro juego.<br>- `tg_matches_game` toma el juego del servidor.<br>- Si después se quita el servidor, la partida **sigue siendo v34**. | 1. Torneo `csgo_2v2` con dos equipos de CS:GO y el fixture generado.<br>2. `PATCH /api/v1/matches/{id}` con `{"server_id":"<CM League #3>"}`: `matches.game` pasa a `v34`.<br>3. Con `{"server_id":null}` sigue en `v34`.<br>Reproducido dos veces: con #3 y con #1. | Solo se ofrecen y se aceptan servidores del juego del torneo. El juego de la partida de un torneo no cambia. El manual dice "se juega en un servidor de CS:GO". | - `MatchSheet.tsx:159` y `:283` usan `serversOptions`, que llama `GET /servers?per=100` sin `game` (`features/admin/events/api/queries.ts:114`).<br>- `ServerPanel.tsx:412` usa `freeServersOptions("official")` sin `game` (`series/api/booking.ts:68`).<br>- `match_start` no compara juegos; se leyó el código, sin probarlo porque no hay servidores libres. |
| 2 | medio | PCW con CS:GO elegido: tablón, "Mandar oferta" y Tu anuncio | **El ELO de los bandos de una PCW de CS:GO es el de v34.**<br>- El anuncio de "QA CSGO Alfa" muestra **"Ellos +517"**: el promedio de 823 y 1244, el ELO de v34 de dos integrantes, y 0 de los otros dos.<br>- La oferta dice "ELO medio 0 contra 517".<br>- Tu anuncio muestra "ELO 517".<br>- El filtro "Mi nivel" compara con eso. | 1. Publicar una PCW de CS:GO con un equipo que tenga jugadores con ELO de v34.<br>2. `GET /pcw/posts?game=csgo`: `side.roster[].elo` es el de v34. | El ELO de CS:GO (`elo_key_game`), o nada si no tiene. | `routes/pcw-play.ts` › `sidesOf` › `eloBySteam(...)` (línea ~52), que no recibe el juego. Capturas `cap/m_pcw_dark.png` y `cap/user_pcw_offer_csgo.png`. |
| 3 | medio | Sala de la serie (`/match/{id}`) y popover de la llave de un torneo de CS:GO | **"Alineaciones · rating de las últimas 4 semanas (5v5)" muestra el rating de v34** (0.72, 1.27, 0.79) en una partida de CS:GO. Además dice "(5v5)" en un 2v2. | Abrir la sala de la final de un torneo de CS:GO con jugadores que juegan mixes de v34. | Solo partidas del juego de la serie. | La función `player_recent_rating(uuid[], int)` no filtra por `matches.game`. `routes/matches.ts:361`. Captura `cap/match_room.png`. |
| 4 | medio | Inicio › "Próximas partidas" | **No filtra por juego.** Con CS:GO arriba lista partidas de torneos de v34 ("Prueba 173 · Semifinal", "Grupos jwko8c…"), y con v34 arriba saldrían las de CS:GO. | Elegir CS:GO arriba y abrir `/home`. | Las del juego elegido, como "Torneos activos", que sí filtra. | `features/home/api/queries.ts:34`: `upcomingMatchesOptions` sin `game`. Captura `cap/home_csgo.png`. |
| 5 | medio | Torneo histórico de CS:GO › buscar equipo existente | **El buscador de equipos parecidos sugiere equipos de v34**: "QA Hist Eq 1…", "QA Org Eq 1…" y "Alfa qh8sph". Al elegir uno, la API responde **409 "Ese equipo es de otro juego: el torneo es de CS:GO"**. | 1. Crear un torneo histórico `csgo_5v5`.<br>2. `GET /events/{id}/similar-teams?q=QA`: trae equipos `v34`.<br>3. `PUT /events/{id}/registrations/<uno de ellos>`: 409.<br>Reproducido con dos equipos. | Sugerir solo equipos del juego del torneo. | `routes/events.ts:659`: `historic_team_similar(p_name)` sin juego. Crear un equipo histórico nuevo sí sale de CS:GO, y eso está bien. |
| 6 | medio | `PATCH /api/v1/events/{id}`, solo por la API | **Cambiar el modo a otro juego y mandar el pool en la misma llamada da 204, pero el pool se pierde** (`map_pool` queda `null`). Además, el pool se valida contra el juego **anterior**: un pool de mapas de CS:GO se aceptó al pasar el torneo a v34. | Con un torneo de CS:GO sin inscritos:<br>- `{"game_mode":"5v5","map_pool":["de_dust2_ob","de_inferno","de_cache"]}`: 204 y `map_pool` vacío.<br>- `{"game_mode":"csgo_5v5","map_pool":["de_inferno","de_mirage","de_nuke"]}`: 204 y vacío.<br>- `{"game_mode":"5v5","map_pool":["de_ancient","de_anubis","de_vertigo"]}`: 204, sin error. | Validar el pool contra el juego nuevo y guardarlo, o rechazar con un 400. No descartarlo sin avisar. | Los triggers corren en orden alfabético: `events_guard` pone `new.map_pool := null` antes de que `events_map_pool` valide (185, sección 2). El formulario de edición solo ofrece modos del juego del torneo, así que en la web no se llega. |
| 7 | bajo | Mi equipo con un equipo de CS:GO (`/myteam`, `/teams/{id}`) | - **"Jugador estrella"** muestra nivel 6, 1.244 de ELO, rating 1.10, K/D y ADR **de v34**: pide `GET /players/{id}?game=v34`.<br>- La línea de modos dice **"Apto para csgo_2v2 · Falta 1 para csgo_5v5"**, con el código interno. | Elegir CS:GO arriba y abrir Mi equipo con el equipo de CS:GO. | Stats de CS:GO, o nada si no tiene. El modo con su nombre ("2 vs 2"), como en v34. | `features/teams/components/StarPlayer.tsx:13-15`. `team_eligible_modes` devuelve el `code`. |
| 8 | bajo | PCW con **CS:S v34** elegido, si tienes un anuncio abierto de CS:GO | - "Tu anuncio" muestra el de CS:GO ("QA CSGO Alfa", "ELO 517") **sin decir que es de CS:GO**.<br>- "Publicar una PCW" sigue activo y abre el formulario con los mapas de v34, aunque la API admite un solo anuncio abierto entre todos los juegos. | 1. Con `csgo_prueba`, publicar en CS:GO.<br>2. Cambiar arriba a v34 y abrir `/pcw`. | Marcar el juego del anuncio, o decir "Tienes una PCW abierta en CS:GO", y no ofrecer publicar otra. | `GET /me/pcw/post` no recibe `game`. Captura `cap/prueba_pcw_v34.png`. |
| 9 | bajo | Jugar (feed de mixes en vivo y recientes) | Pide `GET /maps?include_inactive=true&per=100` **sin `game`**. Con CS:GO arriba, las fotos de los mapas salen del catálogo de v34: de_inferno, por ejemplo, usaría la foto de v34. | Con CS:GO arriba, abrir `/play` y mirar la red. | `&game=<elegido>`. | `features/matchmaking/source.ts:227`. La sala de la serie también pide primero `maps?game=v34` y después la de CS:GO: es el valor por defecto mientras carga, sin efecto visible. |
| 10 | bajo | Inscribir equipo en un torneo de CS:GO | El error dice "Cada equipo inscribe 2 jugadores activos **(modo csgo_2v2)**", con el código interno. | `PUT /events/{id}/registrations/{team}` con 1 activo en un torneo `csgo_2v2`. | "(2 vs 2)" o "(modo 2v2 de CS:GO)". | Respuesta de la API. |

## Lo que funciona

**Mapas**
- `GET /maps?game=csgo` trae los 7 de CS:GO, y `?game=xx` responde 400.
- de_overpass y de_vertigo ya no están en v34.
- `PUT /admin/maps` con `game` no toca el otro juego. Sin `game`, pide los de v34.
- La foto con `?game=csgo` va a `maps/csgo/...` y no toca la de v34; al borrarla, se borra del storage.
- Administración › Mapas cambia con el selector.
- El perfil › Mapas, en CS:GO, lista los 7.

**Torneos**
- El torneo toma el juego del modo.
- `GET /events?game=` y `GET /game-modes?game=` filtran: hay 49 torneos de v34, igual que antes.
- Crear torneo ofrece solo los modos y los mapas del juego elegido; al editar, los del torneo.
- El pool rechaza mapas de otro juego, con "no está disponible".
- La inscripción de un equipo de otro juego se rechaza, y la página ofrece el equipo de CS:GO del capitán aunque arriba esté v34.
- Con inscritos, el torneo no cambia de juego (409).
- La siembra por ranking usa `elo_key_game`.
- Las partidas generadas son de CS:GO.
- La página del torneo dice "CS:GO · 2v2".
- Inicio › Torneos activos y Administración › Torneos filtran por el juego elegido.
- El equipo histórico nuevo de un torneo de CS:GO sale de CS:GO.

**Draft**
- `GET /admin/draft-eligible?game=csgo` da 0 aptos y 2 recomendados, y `?game=v34` da 64.

**PCW**
- El anuncio toma el juego del equipo, aunque llegue `game: v34`.
- El pool rechaza mapas de v34.
- El tablón filtra por juego.
- Un equipo de v34 no puede ofertar a una PCW de CS:GO ("Ese equipo es de otro juego", por `teams_game_rules`).

**Partidas y equipos**
- Partidas en CS:GO: ya no aparece el aviso viejo, y los filtros PCW y Torneo responden con un estado vacío propio.
- Mi equipo sin equipo, en CS:GO, muestra "Torneos oficiales".
- Administración › Equipos en CS:GO muestra "En un torneo" y "De draft", sin "Nombre reportado".

**Ayuda y vista**
- Las 7 páginas de ayuda cargan.
- La página del torneo y la de PCW se ven bien en el celular (390) y en tema oscuro.

## Lo que quedó creado

**Todo lo creado se borró y se verificó:**
- **Torneos y partidas:** los torneos `QA CSGO Copa`, `QA CSGO Vacio` y `QA CSGO Historico` y la partida de la Copa. `events` vuelve a tener 49 filas, todas de v34; `matches`, 1272, todas de v34.
- **Equipos:**
  - `QA CSGO Alfa`, `QA CSGO Beta`, `QA V34 Gamma` y `QA Hist CSGO`, con sus miembros, invitaciones e historial.
  - Ningún equipo que no sea de v34.
- **PCW:** el anuncio y su bando de PCW.
- **Avisos:** 12 notificaciones: invitaciones y "torneo cancelado".
- **Mapas:**
  - La entrada `csgo/de_dust2_ob`, que se agregó para probar `PUT /admin/maps`.
  - Las posiciones de los mapas de CS:GO volvieron a 301-307: el `md5` del catálogo es igual al de antes.
- **La foto de prueba** de `csgo/de_inferno`.

**Lo que no se pudo deshacer:**
- **Un equipo de PCW huérfano**, que ya existía: lo borró el sistema y no fue a mano. Al publicar la PCW de prueba, `create_pcw_post` llama a `pcw_cleanup()`, que borra los bandos de PCW sin anuncio, oferta ni partida.
  - Por eso `teams` quedó en 224 (antes, 225) y `team_members` en 378 (antes, 379).
  - No hay forma de saber su id. Es la limpieza normal, que corre con cualquier PCW nueva.
- **Las sesiones de Auth** que abrió `sesion.sh`.

## Ideas (no son bugs)

- **El error del pool:** con un mapa de otro juego, "El mapa de_dust2_ob no está disponible" podría decir "no es de CS:GO".
- **El pool de un torneo sin 3.er puesto:** pide al menos 3 mapas aunque todo sea BO1, porque `bo_third` vale BO3 por defecto. Pasa igual en v34; no es de esta etapa.
- **"Recomendado: 2 (0 aptos ÷ 8)"** en el formulario de un draft de CS:GO: con 0 aptos, convendría decir que todavía no hay jugadores de CS:GO en el ranking.
- **Administración › Mapas de CS:GO:** muestra "En el select de Mixes 0". Si los mixes de CS:GO salen de los modos del matchmaking, convendría explicarlo ahí.
- **El manual de crear torneo** dice "Con equipos inscritos, no se puede cambiar por un modo de otro juego". Sugiere que sin inscritos sí se puede, pero al editar el formulario solo ofrece modos del juego del torneo. Habría que alinear las dos cosas.
- **Las reglas por defecto** de un torneo 2v2 dicen "jugar con 4 o dar W.O.". Pasa igual en v34.
- **Cuentas de QA:** la ficha de `csgo_prueba` (`00000000-0000-0000-0000-0000000c5601`) no es un UUID válido para zod. Por eso `GET /cosmetics?players=…` responde 400 en Mi equipo y PCW, y no se la puede inscribir en un torneo. Es un problema de la cuenta de QA y no del código.
