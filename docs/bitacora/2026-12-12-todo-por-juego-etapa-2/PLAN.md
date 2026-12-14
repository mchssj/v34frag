# Plan: todo separado por juego, etapa 2 (partidas, ranking, perfil, temporadas y medallas)

> Planeación original. Estado: **aprobado por Daniel** (2026-12-12). Sigue a la etapa 1 ([`2026-12-11-todo-por-juego`](../2026-12-11-todo-por-juego/)); la etapa 3 (torneos, PCW y el resto de Administración) se planea al empezarla.

En la etapa 1 quedaron separados por juego los baneos, las sanciones y los equipos. Lo demás que es del jugador sigue mezclado o es solo de v34:
- **Partidas, Resultados y Mixes** listan las de los dos juegos. Daniel lo encontró probando.
- **Ranking de jugadores:** tiene una pestaña de CS:GO aparte, más pobre, sin filtros, temporadas ni histórico.
- **Perfil:** estadísticas, historial, mapas, ELO y medallas.
- **Temporadas y medallas:** solo de v34.
- **Inicio y Jugar:** "Tu nivel", los mejores, en vivo, las últimas partidas y el medidor de ELO.
- **Cola:** los grupos y los reemplazos usan el ELO de v34.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Quién manda | El selector de juego de arriba, como en la etapa 1 |
| Temporadas (Daniel) | Una sola temporada, con las mismas fechas para los dos juegos. Al cerrarla, cada juego reinicia su ELO y tiene su propia tabla, su top y sus medallas de temporada. Administración › Temporadas sigue siendo una sola: el cierre y la configuración valen para los dos |
| Medallas (Daniel) | Por juego. Las de logros se ganan con las partidas de un juego. Las de temporada salen de la tabla de cada juego. El perfil muestra las del juego elegido. Las de torneos quedan de v34 |
| Medallas de temporada | Usan los mismos tramos y diseños en los dos juegos: la medalla guarda de qué juego es |
| Lo que ya existe | Todo queda como de v34 |
| Compatibilidad | Las vistas y funciones de hoy siguen dando lo de v34, con el mismo formato. Lo nuevo va en vistas y parámetros nuevos (`*_by_game`, `p_game`), para que la API y la web que están en producción no se rompan entre el replanteo y el despliegue |
| Ranking de CS:GO | Se deja la pestaña aparte: el ranking de siempre, con todos sus filtros, sigue al juego |
| Sin `game` en la API | Las listas de partidas y mixes traen todo, como en la etapa 1. Lo de un jugador (estadísticas, ELO, medallas, temporadas) trae v34 |
| Partidas de torneo y PCW | Siguen solo en v34 hasta la etapa 3: en CS:GO, Partidas muestra mixes y matchmaking |
| Ajustes de ELO del staff | Etapa 3 (Administración › Servidores y ELO). En la tabla de la temporada, los de CS:GO cuentan como actividad en CS:GO |

## 1. El flujo completo

```mermaid
flowchart TD
  S[Selector de arriba: v34 o CS:GO] --> W[La web pide con ese juego]
  W --> P[Partidas, mixes y en vivo del juego]
  W --> R[Ranking y perfil con el ELO y las estadísticas del juego]
  W --> M[Medallas del juego]
  C[Cierre de la temporada] --> T1[Tabla, medallas y reinicio de v34]
  C --> T2[Tabla, medallas y reinicio de CS:GO]
```

## 2. La base (replanteo 184)

**Partidas y mixes**
- `match_list` suma la columna `game`. `mix_list`, `live_match_list`, `player_matches` y `player_elo_history` ya la tienen.
- `match_search` (la búsqueda avanzada de Partidas) filtra por juego.
- `mix_stats_by_game`: las cifras de Mixes por juego.

**Estadísticas y ranking**
- Vistas nuevas con la columna `game`:
  - `player_stats_by_game`, `player_map_stats_by_game` y `player_clutches_by_game`;
  - `player_overview_by_game`: el ELO del juego (clave `csgo:<SteamID>`) y los equipos del juego;
  - `player_ranking_by_game`: la posición, dentro del juego;
  - `player_filters_by_game` y `player_ranking_search_by_game`.
- Las de hoy (`player_stats`, `player_overview`…) pasan a leer de las nuevas con `game = 'v34'`, con las mismas columnas.
- `players_together` (el comparador) recibe el juego.
- Las fichas sin cuenta (`steam_profile_*`) quedan como están: muestran lo de v34.

**ELO de la cola**
- Los grupos y los reemplazos muestran y comparan el ELO del juego de la cola o de la sala, no el de v34.
  - Ejemplos: la tarjeta del jugador en la sala, la invitación a un grupo y el reemplazo.
  - Funciones: `mm_party_invite`, `mm_replace_take`, `mm_my_live`, `mm_my_profile`, `mm_player_card` y `mm_after_claim`.
- Si algo no tiene juego (un grupo antes de entrar a la cola), se usa el ELO del juego elegido arriba, que la web manda.

**Temporadas**
- `season_standings`, `season_recaps` y `season_summaries` suman `game`, que entra en su clave. Lo de hoy queda como `v34`.
- `season_rank`, `season_mix_rows`, `season_player_stats`, `season_player_totals`, `season_final_rows`, `season_recap_compute`, `season_summary_compute`, `season_preview` y `season_preview_summary` reciben `p_game` (por defecto `v34`).
- **`season_close_run`, para cada juego:**
  - arma la tabla con sus mixes y su ELO;
  - da las medallas de los tramos;
  - reinicia el ELO;
  - arma los resúmenes.
- `elo_season_event` deja de saltear las claves de CS:GO.
- `season_live_standings`, `season_standings_list` y `player_season_list` suman `game`. `season_list` sigue dando el campeón de v34, y `season_list_by_game` da el de cada juego.

**Medallas**
- **`medal_definitions.game`:**
  - las de logros, de un juego;
  - las de temporada, sin juego (las usan los dos);
  - las manuales y las de torneos, de v34.
  - Lo de hoy queda en `v34`.
- **`player_medals.game`:** el de la medalla de logros, el de la tabla en las de temporada y v34 en las de torneos. Lo de hoy queda en `v34`.
- `medal_metric_values`, `medal_preview`, `medal_progress` y `medals_award` cuentan solo las partidas del juego de la medalla.
- `medal_holders` y `season_list` cuentan por juego donde corresponde.

**Widget de OBS**
- `widget_player` recibe el juego (por defecto v34).

La inversa vuelve todo como estaba, y se niega si ya hay medallas, temporadas cerradas o definiciones de otro juego.

## 3. La API

- **`game` como filtro en:**
  - `matches`, `mixes`, `mixes/stats` y `live`;
  - `ranking/players` y `players/compare`;
  - `players/{id}`, con estadísticas, ELO y equipos del juego;
  - `players/{id}/matches`, `/map-stats`, `/elo-history`, `/medals`, `/medals/summary`, `/medals/progress`, `/seasons` y `/seasons/{number}/recap`;
  - `me/matches`;
  - `seasons/{id}/standings`, `seasons/{number}/summary` y `seasons`, con el campeón del juego;
  - `medals/definitions`, la vista previa y el cierre de temporada en Administración;
  - el widget.
- Lo que hoy es de v34 sin decirlo sigue igual sin `game`.
- `mm/ranking/{game}` queda por compatibilidad, pero la web deja de usarlo.

## 4. La web

- **Partidas** (en vivo, Resultados, Mixes y la búsqueda), **Ranking de jugadores** (con temporadas e histórico), el **comparador** y el **perfil** siguen el selector. El perfil incluye estadísticas, historial, mapas, gráfico de ELO, temporadas, resumen de temporada y medallas.
- **Inicio:** "Tu nivel", "Top jugadores" y "En vivo ahora".
- **Jugar:** el medidor de ELO, "En vivo", "Tus últimas partidas", "Los mejores de la temporada" y el cierre de temporada.
- **Barra "EN VIVO" de arriba:** solo las partidas del juego elegido.
- **Administración › Medallas:** muestra las del juego elegido. Una nueva de logros se crea en ese juego, y una de temporada vale para los dos.
- **Administración › Temporadas:**
  - la vista previa del cierre muestra la tabla del juego elegido;
  - el aviso de cierre dice que cierra los dos juegos.
- **Una partida abierta por link estando en el otro juego** se ve igual, con la etiqueta de su juego, como los equipos en la etapa 1.
- **Listas vacías:** un mensaje del juego (por ejemplo, "Todavía no hay mixes de CS:GO").

## 5. Manual, términos y privacidad

- **Manual:** ranking, perfil, temporadas, medallas, partidas, Jugar y, en Administración, temporadas y medallas.
- **Términos:** se revisa lo que dicen de temporadas y medallas (si son por juego). Privacidad no debería cambiar: no se guarda ni se publica ningún dato nuevo.

## 6. Requisitos antes de empezar

- La etapa 1 (replanteo `183`) aplicada en la copia local. Ya lo está.
- No hay partidas de CS:GO en la copia: para probar, se cargan unas de prueba por SQL y se borran al terminar.

## 7. Orden de implementación

1. Replanteo `184` con su inversa y sus pruebas (con `begin` y `rollback`), en una copia de la base.
2. API con sus pruebas y los tipos de la web.
3. Web con sus pruebas.
4. Manual, términos y privacidad.
5. Aplicar el `184` a la Supabase local, con respaldo, y probar en el navegador con partidas de CS:GO de prueba.
6. Parche `web/184_todo_por_juego_2.patch`, documentación, guía y una fila en el índice de la bitácora.
7. QA con el agente `qa-csgo`, y Daniel prueba la etapa 2. Nada va a producción ni se hace commit hasta que lo pida.
