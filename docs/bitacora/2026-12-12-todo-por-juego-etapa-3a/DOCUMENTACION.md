# Todo separado por juego, etapa 3a: documentación

> Etapa 3a del pedido de Daniel de tener lo de CS:S v34 y lo de CS:GO aparte, con las mismas opciones. Sigue a la [etapa 2](../2026-12-12-todo-por-juego-etapa-2/). La 3b (reglas y ajustes del ELO, clips, tierlists, nivel en visitas, comentarios, Quiénes somos y lo que quede de Administración) va aparte.

## Qué hace

Los torneos, el draft de capitanes, las PCW, Resultados y el catálogo de mapas pasan a ser **de un juego**. Con el juego elegido arriba (CS:S v34 o CS:GO), cada página muestra lo de ese juego, y lo que se crea es de ese juego:

- **Torneos:** el juego del torneo sale de su modo (`5v5` es de v34; `csgo_5v5` y `csgo_2v2`, de CS:GO). Solo se inscriben equipos de ese juego, sus partidas son de ese juego, se juegan con sus mapas y en uno de sus servidores, y la siembra usa el ELO de ese juego. Con equipos inscritos, el torneo no cambia de juego.
- **Servidor de la partida:** "Horario y servidor" (Administración › Torneos) e "Iniciar la partida" (la sala) ofrecen solo los servidores del juego del torneo, y la base no acepta uno de otro juego ("Ese servidor es de CS:S v34: la partida es de CS:GO"). La partida de un torneo o de una PCW es siempre del juego del torneo o de sus equipos, aunque se le quite el servidor.
- **La sala de la serie:** el rating de las alineaciones y el ELO de las estadísticas son los del juego de la partida. Lo mismo el ELO de las PCW (el de cada jugador, "Parejo" y "Mi nivel") y el de un mix en vivo o terminado.
- **Torneo histórico:** el buscador de equipos existentes sugiere solo los del juego del torneo.
- **Inicio › Próximas partidas** y **Mi equipo** (el jugador estrella y "Apto para 2v2"): del juego elegido o del equipo.
- **Draft de capitanes:** el pozo sale del ranking de la temporada del juego del torneo, con el ELO, los mixes y los baneos de ese juego, y los equipos que arma son de ese juego.
- **PCW:** cada publicación es del juego del equipo que la publica (o del elegido arriba, si es un mix). Solo ofertan equipos de ese juego, la partida es de ese juego y la reserva busca un servidor libre de ese juego. Se puede tener un solo anuncio abierto entre los dos juegos: con uno abierto en CS:GO, la página de PCW de v34 lo avisa ("Tienes una PCW abierta en CS:GO") y no deja publicar otro.
- **Resultados y Partidas:** con CS:GO elegido, los filtros PCW y Torneo muestran los de CS:GO. Se quitó el aviso "los PCW y los torneos son de CS:S v34 por ahora".
- **Mapas:** cada juego tiene su catálogo, con sus fotos, sus marcas de Mixes y su pool por defecto del veto. Un mapa con el mismo nombre en los dos juegos es una entrada en cada uno. CS:GO arranca con de_ancient, de_anubis, de_inferno, de_mirage, de_nuke, de_overpass y de_vertigo, todos en su pool por defecto. de_overpass y de_vertigo salen del catálogo de v34, donde estaban de prueba y no los usaba nada.
- **`!match` en el servidor:** vincula solo una partida del juego del servidor. Si no, responde "Esa partida es de CS:GO: vincúlala en un servidor de ese juego".

Las **reglas del ELO** son las mismas en los dos juegos (decisión de Daniel); sus ajustes a mano, por juego, van en la 3b.

```mermaid
flowchart TD
  G[Juego elegido arriba] --> E[Torneos y Administración › Torneos]
  G --> C[Crear torneo: modos y pool del juego]
  C --> T[Torneo del juego de su modo]
  T --> I[Inscripción: solo equipos del juego]
  T --> D[Draft: ranking, ELO y baneos del juego]
  T --> P[Partidas del juego]
  P --> V[Veto con los mapas del juego]
  P --> S[Servidor del juego y !match del mismo juego]
  G --> W[PCW del juego]
  W --> P
  G --> M[Administración › Mapas del juego]
  G --> R[Partidas y Resultados del juego]
```

## Datos

| Tabla o función | Cambio |
|---|---|
| `map_pool` | Columna `game` (por defecto v34); la clave pasa de `(name)` a `(game, name)` |
| `mm_mode_maps`, `mm_prevetos` | Columna `game`, que pone un trigger con el juego del modo; la FK a `map_pool` es por `(game, map)` |
| `events` | Columna `game` (índice `events_game`), que pone `events_guard` con el juego del modo |
| `event_list`, `pcw_post_list`, `game_servers_public` | Columna `game` al final (`game_servers` solo lo lee el admin, y quien inicia una partida puede ser el organizador) |
| `event_game(uuid)` | Nueva: el juego de un torneo |
| `map_pool_check(..., p_game)`, `match_map_pool` | Revisan y dan los mapas del juego. Un mapa de otro juego da "El mapa de_dust2_ob no es de CS:GO" |
| `events_guard`, `events_map_pool` | Al cambiar el modo a otro juego, el pool se vacía; si llega uno nuevo en el mismo cambio, se valida contra el juego nuevo y se guarda |
| `tournament_registrations_game` | El equipo tiene que ser del juego del torneo |
| `event_seed_ranking`, `event_create_historic_team`, `team_eligible_modes` | ELO, equipos y modos del juego del torneo |
| `tg_matches_game` | La partida de un torneo es del juego del torneo y la de una PCW, del de sus equipos; no acepta un servidor de otro juego. Las demás (mixes, matchmaking) siguen tomando el juego del servidor |
| `player_recent_rating(..., p_game)` | El rating de la sala, del juego de la serie. Sin juego, de todos (lo usa el balance del matchmaking, que es de la 3b) |
| `historic_team_similar(p_name, p_game)` | Equipos parecidos del juego del torneo |
| `event_register` | El error de cantidad de jugadores dice el nombre del modo ("2 vs 2"), no su código |
| `draft_banned(p, p_game)`, `draft_eligible(p_game)`, `draft_eligible_count(p_game)` | Por juego; las 12 funciones del draft pasan el del torneo |
| `draft_state`, `draft_sync_invites`, `draft_scores` | Leen la tabla en vivo del juego del torneo |
| `create_pcw_post(..., p_game)`, `pcw_make_side(..., p_game)`, `pcw_offer_send`, `pcw_my_context(p_game)` | PCW del juego |
| `booking_assign` | Busca un servidor libre del juego de la partida |
| `csstv_match_lookup` | Se niega con una partida de otro juego |

El draft, desde la etapa 2, leía la tabla en vivo de **todos** los juegos: con mixes de CS:GO habría repetido jugadores en el pozo. El 185 lo corrige.

## API

- `GET /events?game=` y `game` en cada torneo. `GET /game-modes?game=` y `game` en cada modo. `game_mode` acepta hasta 16 caracteres.
- `GET /admin/draft-eligible?game=`.
- `GET /pcw/posts?game=`, `GET /me/pcw/context?game=`, `GET /me/pcw/matches?game=`, `GET /servers?game=`, `GET /servers/free?game=`, y `game` al publicar (`POST /pcw/posts`) y en cada publicación.
- El ELO de los bandos de una PCW, de las estadísticas de una partida y de un mix en vivo es el del juego (`eloBySteam(..., game)`). `GET /events/{id}/similar-teams` trae equipos del juego del torneo.
- `PATCH /matches/{id}` con un servidor de otro juego: 409 con el mensaje de la base.
- `GET /maps?game=` y `game` en cada mapa; `PUT /admin/maps` con `game`; `POST` y `DELETE /admin/maps/{name}/image?game=`. Las fotos de otro juego van a `maps/{juego}/{mapa}/`.
- Sin `game`: las listas traen todo; lo que crea algo y el catálogo de mapas, v34.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Torneos, PCW, Partidas y Resultados del juego elegido; el draft de un torneo de CS:GO usa su ranking | `jugador/jugar-en-csgo.md`, `jugador/torneos-con-draft.md` |
| Capitán | Inscribe solo equipos del juego del torneo; publica y oferta PCW del juego elegido | `capitan/inscribir-torneo.md`, `capitan/publicar-y-ofertar-pcw.md` |
| Organizador | Crea el torneo del juego elegido, con sus modos y su pool de mapas | `organizador/crear-torneo.md` |
| Moderador | Administración › Torneos y Equipos del juego elegido (los filtros "En un torneo" y "De draft" también en CS:GO) | `organizador/crear-torneo.md` |
| Admin | Lo anterior, el catálogo de mapas por juego y el draft del juego del torneo | `admin/mapas-y-ranking-equipos.md`, `admin/torneos-con-draft.md` |
| Soporte, streamer y dueño de un servidor externo | Nada más que lo del jugador | — |

No cambian los comandos del servidor: `!match` sigue igual, y solo responde distinto con una partida de otro juego.

## Términos y privacidad

Sin cambios. Los torneos y las PCW no guardan datos nuevos, y la privacidad ya dice que se registra el juego de cada partida.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Base y su inversa | `csgo_port/supabase/185_todo_por_juego_3a.sql` y `csgo_port/supabase/reversas/185_todo_por_juego_3a.sql` |
| API, web y manual | `csgo_port/web/185_todo_por_juego_3a.patch` |
| El juego del torneo en el formulario | `web/frontend/src/features/admin/events/components/EventForm.tsx` |
| El nombre del modo sin el prefijo del juego | `web/frontend/src/features/events/lib/model.ts` (`modeLabel`), también en `teams/lib/model.ts` (`eligibility`) |
| Servidores del juego de la partida | `web/frontend/src/features/admin/events/api/queries.ts` (`serversOptions(game)`) y `series/api/booking.ts` (`freeServersOptions(kind, game)`) |
| El ELO por juego | `web/backend/src/services/live.ts` (`eloBySteam`) |
| El juego de una cosa para pedir lo suyo | `web/frontend/src/features/shell/lib/game.ts` (`asGame`) |
| Catálogo de mapas por juego | `web/frontend/src/features/maps/api/queries.ts` (`mapsOptions(game)`) y `web/backend/src/routes/pcw-play.ts` |
| Pruebas de la base | `pruebas/prueba_todo_por_juego_3a.sql` |
