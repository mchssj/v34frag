# Todo separado por juego, etapa 3b: documentación

> Última etapa del pedido de Daniel de tener lo de CS:S v34 y lo de CS:GO aparte, con las mismas opciones. Sigue a la [etapa 3a](../2026-12-12-todo-por-juego-etapa-3a/). Las decisiones de Daniel están en el [plan](PLAN.md): tierlists por juego, clips de CS:GO guardados sin video y nivel del juego elegido junto a los nombres.

## Qué hace

Con el juego elegido arriba (CS:S v34 o CS:GO), lo que quedaba compartido pasa a ser de ese juego:

- **Ajustes manuales del ELO:** el ajuste es del juego elegido. Uno de CS:GO mueve el ELO de CS:GO (la clave `csgo:<SteamID>`) y no toca el de v34. El historial de Administración y la tarjeta **Ajustes del ELO** del perfil muestran los del juego elegido, que ahora se ve también en CS:GO. El aviso de la campana dice "en CS:GO" y, al tocarlo, abre la web en CS:GO.
- **Reglas del ELO:** son las mismas para los dos juegos (decisión de Daniel). La pestaña lo dice.
- **Ajuste del armado del matchmaking** (`mm_balance_overrides`): es de un juego. El de v34 no cambia cómo se arma una sala de CS:GO.
- **Avisos de nivel y de temporada:** `level_changed` y `season_ranked` salen también en CS:GO, con el ELO de ese juego, y dicen "en CS:GO".
- **Nivel junto a los nombres:** en el muro de comentarios, las visitas al perfil, los comentarios de una tierlist, el autor de una tierlist y Quiénes somos, el nivel es el del juego elegido. Quien no tiene ELO en CS:GO no muestra nivel.
- **Tierlists:** cada una es de un juego, que se elige al crearla y no cambia. El tope es de 10 por juego y se destaca una en cada juego. La de CS:GO arranca con el ranking de CS:GO y solo acepta equipos de CS:GO. La copia es del juego de la original. La pestaña **Tierlists** del perfil muestra las del juego elegido, y la página de la tierlist muestra su juego.
- **Clips:** los de CS:GO se guardan, pero no se graba su video (el que graba usa el cliente de v34). No los toma el grabador, no se pueden reprocesar (la API responde "Todavía no se generan videos de los clips de CS:GO") y figuran como **Sin video**. Administración › Clips filtra por juego y lo avisa en CS:GO: ahí el estado solo se filtra por **Sin video** y **Rechazados**, no hay **Reprocesar** y el admin puede rechazar; **Mi perfil › Clips**, también. La pestaña **Clips** del perfil público no sale en CS:GO.
- **Al cambiar de juego**, las listas con páginas de Administración (ajustes, demos, clips y aceptaciones) vuelven a la primera página y sin filtros, y el formulario de ajustes se vacía. Lo de Administración del matchmaking no se vuelve a pedir con el juego anterior.
- **Avisos de mix interrumpido:** dicen el juego ("Mix interrumpido en de_mirage en CS:GO") y, al tocarlos, cambian el juego de arriba.
- **Administración › Servidores y ELO:** el resumen de arriba, la lista, las demos (con su resumen), los ajustes y los mixes por revisar son del juego elegido. El estado del worker de demos sigue siendo uno solo.
- **Administración › Matchmaking:** **Servidores**, **Salas**, **Métricas** y **Aceptaciones** son del juego elegido. **General**, **Mapas** y **Sonidos** siguen siendo comunes.

Lo común entre los dos juegos, por decisión de Daniel: la configuración del matchmaking, los sonidos, la imagen del MVP, los puntos del ranking, la configuración de los clips y el anticheat.

```mermaid
flowchart TD
  G[Juego elegido arriba] --> A[Ajustes del ELO del juego]
  A --> K[ELO de la clave del juego]
  A --> N[Aviso con el juego]
  G --> B[Ajuste del armado del juego]
  G --> L[Nivel del juego junto a los nombres]
  G --> T[Tierlists del juego]
  T --> R[Banco con el ranking del juego]
  T --> E[Solo equipos del juego]
  G --> C[Clips del juego]
  C -->|CS:GO| X[Sin video: no los graba ni reprocesa]
  G --> S[Servidores y ELO del juego]
  G --> M[Matchmaking: servidores, salas, métricas y aceptaciones del juego]
```

## Datos

| Tabla o función | Cambio |
|---|---|
| `elo_adjustments` | El `steam_id` acepta el prefijo del juego (`csgo:7656…`); el check `elo_adjustments_steam_id_check` se amplía |
| `elo_adjust_players(..., p_game)`, `elo_add_adjustment(..., p_game)` | Ajustan la clave del juego (`elo_key_game`); un juego que no existe da error |
| `elo_remove_adjustment` | Deshacer el último ajuste de otro juego de alguien sin partidas en ese juego borra su ELO de ese juego (no queda con 1000, ni con nivel ni en el ranking) |
| `tg_notify_match_crashes` | Los avisos de un mix interrumpido (`admin_mix_review` y `mix_review_resolved`) llevan el juego |
| `elo_recompute_player_base`, `admin_delete_mix` | Leen los ajustes con la clave del juego del mix |
| `admin_elo_adjustment_list`, `player_elo_adjustment_list` | Columna `game`; el jugador se busca por el SteamID sin prefijo |
| `tg_notify_elo_adjustments`, `tg_notify_player_elo` | Los avisos llevan `game`; `level_changed` y `season_ranked` salen en todos los juegos |
| `mm_balance_overrides`, `mm_balance_override_log` | Columna `game`; la clave pasa a `(player_id, game)` |
| `mm_balance_override_set/_clear(..., p_game)`, `mm_balance_elos(..., p_game)` | Por juego; `mm_try_build` pasa el juego del modo |
| `player_level_game(p_player, p_game)` | Nueva: el nivel de un jugador en un juego (en CS:GO, `null` sin ELO) |
| `my_profile_visits(p_game)`, `profile_wall(..., p_game)`, `staff_public(p_game)`, `tierlist_author_json(..., p_game)` | El nivel del juego |
| `tierlists` | Columna `game`; el índice de la destacada pasa a `(player_id, game)` |
| `tierlist_create(..., p_game)`, `tierlist_copy`, `tierlist_feature`, `tierlist_insert_items`, `tierlists_of(..., p_game)`, `tierlist_get`, `tierlist_comment_json` | Por juego; un equipo de otro juego da "Uno de los equipos es de otro juego: esta tierlist es de CS:GO" |
| `match_clip_ranked`, `match_clip_list` | Columna `game` |
| `clip_render_claim` | Toma solo clips de v34 |
| `admin_demo_list` | Columna `game` |
| `admin_demo_summary_by_game` | Nueva: el resumen de las demos por juego, con los mismos permisos que `admin_demo_summary` |
| `mm_admin_lists`, `mm_admin_accept_times(..., p_game)` | Salas, servidores, métricas y aceptaciones del juego |

`replanteo186_respaldo` guarda las 33 definiciones de antes. La inversa se niega si ya hay tierlists, ajustes del armado o ajustes del ELO de CS:GO.

## API

- `game` al ajustar el ELO (`POST /admin/elo/adjustments`) y en cada ajuste; `GET /admin/elo/adjustments?game=` y `GET /players/{nick}/elo-adjustments?game=`.
- `?game=` en el muro (`GET /players/{id}/wall`, votar, comentar), en las visitas (`GET /me/profile-visits`, incógnito) y en `GET /staff`. El `level` puede venir `null`.
- `game` al crear una tierlist y en cada tierlist; `GET /players/{id}/tierlists?game=`.
- `GET /admin/clips?game=` y `game` en cada clip. Reprocesar un clip de CS:GO da 400 con "Todavía no se generan videos de los clips de CS:GO"; reprocesar varios los marca con ese error.
- `GET /admin/demos/summary?game=` y `GET /admin/demos?game=`.
- `GET /admin/mm/lobbies`, `/servers`, `/stats` y `/accept-times` con `?game=`.
- Sin `game`: las listas traen todo y lo que crea algo es de v34.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Tierlists, nivel junto a los nombres, ajustes del ELO del perfil y avisos del juego elegido; los clips de CS:GO no tienen video | `jugador/jugar-en-csgo.md`, `jugador/tierlists.md`, `jugador/clips-y-demos.md`, `jugador/visitas-al-perfil.md`, `jugador/comentarios-en-el-perfil.md` |
| Soporte y moderador | Administración › Clips del juego elegido; en CS:GO no se reprocesa | `admin/clips.md` |
| Admin | Lo anterior; Servidores y ELO y Matchmaking del juego elegido; los ajustes del ELO y del armado son por juego | `admin/elo-y-mixes.md`, `admin/matchmaking.md`, `admin/servidores.md`, `admin/clips.md` |
| Capitán, organizador, streamer y dueño de un servidor externo | Nada más que lo del jugador | — |

No cambian los comandos del servidor.

## Términos y privacidad

Sin cambios. No se guardan datos nuevos de nadie: las tierlists, los ajustes y los clips ya estaban en la privacidad, y ahora solo llevan el juego. Los clips de CS:GO no generan video, así que no se publica nada nuevo.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Base y su inversa | `csgo_port/supabase/186_todo_por_juego_3b.sql` y `csgo_port/supabase/reversas/186_todo_por_juego_3b.sql` |
| API, web y manual | `csgo_port/web/186_todo_por_juego_3b.patch` |
| Ajustes del ELO por juego | `web/backend/src/routes/elo.ts` y `web/frontend/src/features/admin/servers/components/AdjustmentsTab.tsx` |
| Clips sin video en CS:GO | `web/backend/src/routes/clips.ts` (`NO_RENDER`, `renderable`) |
| Tierlists por juego | `web/backend/src/routes/tierlists.ts` y `web/frontend/src/features/player/components/tabs/TierlistsTab.tsx` |
| Nivel del juego | `web/backend/src/routes/community.ts` |
| Administración por juego | `web/frontend/src/features/admin/servers/api/queries.ts` y `web/frontend/src/features/matchmaking/queries.ts` |
| El juego en los avisos | `web/frontend/src/features/shell/notifications/lib/model.ts` (`inGame`) |
| Pruebas de la base | `pruebas/prueba_todo_por_juego_3b.sql` |
