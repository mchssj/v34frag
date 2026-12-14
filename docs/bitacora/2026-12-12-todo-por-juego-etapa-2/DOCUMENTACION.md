# Todo separado por juego, etapa 2: documentación

Partidas, ranking, perfil, temporadas y medallas separados por juego. Sigue a la [etapa 1](../2026-12-11-todo-por-juego/) (baneos, sanciones y equipos).

## Qué hace

El juego elegido arriba, junto al buscador (**CS:S v34** o **CS:GO**), ahora también decide lo que se ve en:

- **Partidas:** la lista, los números de arriba y los mixes en vivo. Daniel notó que antes no filtraba.
- **Ranking de jugadores:** la tabla de la temporada y el **Histórico**, con todos sus filtros. La pestaña aparte de CS:GO, que no tenía filtros, temporadas ni histórico, ya no está.
- **Comparador** y **perfil:** nivel, ELO, estadísticas, historial de ELO, partidas, mapas, temporadas, recap y medallas. Los ajustes de ELO del admin son de v34 por ahora y no se muestran en otro juego.
- **Desglose de tu ELO** (`/elo`): los mixes del juego elegido.
- **Inicio:** tu nivel, tus últimas partidas, el **Top jugadores** (solo los que tienen ELO en ese juego) y lo que está en vivo.
- **Jugar:** el ELO del grupo, de las invitaciones, de tu tarjeta y de tus amigos, y el resumen de la derecha.
- **Barra EN VIVO** y el contador del menú.
- **Widget de OBS** y **tarjeta para redes**.
- **Administración › Medallas**, y en Administración › Temporadas la **vista previa del cierre**, el **Historial** (campeón y medallas del juego) y cuántos están en el ranking del juego.

Lo que no tiene juego se sigue viendo igual. La sala de un mix de otro juego dice el juego junto al servidor ("CS:GO · …").

```mermaid
flowchart LR
  S[Juego elegido arriba] --> P[Partidas y en vivo]
  S --> R[Ranking: temporada e histórico]
  S --> F[Perfil, comparador, widget y tarjeta]
  S --> J[Jugar: grupo, amigos y tarjeta]
  S --> A[Admin: medallas y vista previa]
  T[Una temporada] --> V[Tabla de v34]
  T --> G[Tabla de CS:GO]
```

## Temporadas

Decisión de Daniel: **mismas fechas, tabla por juego**.

- Sigue habiendo una sola temporada, con las mismas reglas para todos los juegos. Administración › Temporadas sigue siendo una.
- Al cerrar, cada juego tiene su foto de la tabla, su campeón, su top con medalla, su reinicio del ELO, sus recaps y su resumen.
- La medalla de temporada de CS:GO se titula "Temporada N · CS:GO · #1".
- El cierre recorre v34 y cada juego que tiene servidores (`season_game_list()`).
- El aviso de fin de temporada sale una vez por juego.

## Medallas

Decisión de Daniel: **por juego**.

- Cada medalla de logros es de un juego y cuenta solo las partidas de ese juego.
- Las de temporada no tienen juego (en Administración llevan la marca "Todos los juegos"): las da el cierre de cada juego, con el juego en la medalla ganada.
- Las de torneos siguen siendo de v34.
- Las medallas de CS:GO no se copiaron solas. En Administración › Medallas, con CS:GO elegido, **Copiar de CS:S v34** copia las de logros como borradores con `_csgo` al final de la clave. El admin las revisa (armas y mapas cambian) y las activa.
- El juego de una medalla se elige al crearla (el de arriba) y no se cambia después de activarla.

## Datos

Replanteo `184` (`csgo_port/supabase/184_todo_por_juego_2.sql`). Las vistas y funciones de siempre siguen con las mismas columnas y pasan a ser las de v34. Lo nuevo:

| Qué | Cambio |
|---|---|
| Vistas `*_by_game` | `player_stats`, `player_map_stats`, `player_clutches`, `player_overview`, `player_ranking`, `player_filters`, `player_ranking_search` y `mix_stats`, con la columna `game`. Las viejas leen las nuevas con `game = 'v34'` |
| `match_list`, `mix_list`, `live_match_list`, `player_matches`, `player_elo_history` | Columna `game`. El historial de ELO numera por juego. El ELO del MVP de un mix es el de su juego |
| `match_search` y `players_together` | Filtro por juego (`p_game`, por defecto v34) |
| `season_standings`, `season_recaps` y `season_summaries` | `game` en la clave |
| Funciones de temporada | `p_game` en el cálculo, la vista previa, el recap y el resumen en vivo. `season_list_by_game` da el campeón y las medallas de cada juego |
| `medal_definitions` y `player_medals` | Columna `game`. Nueva `medal_copy_game` (solo admin) |
| Cola, tarjeta y widget | `p_game` en `mm_my_live`, `mm_my_profile`, `mm_party_invite`, `mm_player_card`, `player_card` y `widget_player` |
| Desglose de ELO | `p_game` en `my_elo_breakdown`: los mixes del juego y sus claves de ELO |

**No cambian** y siguen con el nivel de v34: el nivel social de las visitas al perfil, los comentarios, Quiénes somos, las tierlists y el perfil de Steam.

## API

- **Listas (sin `game`, las de todos):** `/matches`, `/mixes`, `/mixes/live`, `/players/{id}/matches` y `/me/matches` aceptan `game`. `MatchSummary`, `MixItem` y `LiveMixSummary` traen `game`.
- **Lo de un jugador o una tabla (sin `game`, v34):** `/ranking/players`, `/players`, `/players/{id}`, `/players/compare`, `/players/{id}/map-stats`, `/elo-history`, `/me/elo/breakdown`, `/medals`, `/medals/summary`, `/medals/progress`, `/seasons`, `/seasons/{number}/recap` y `/widget`. También `/seasons`, `/seasons/current`, `/seasons/{id}/standings`, `/seasons/{number}/summary`, `/mixes/stats`, `/me/card` y `/admin/seasons/preview`.
- **Medallas:** `/medals/definitions` y `/admin/medals/definitions` filtran por juego (las del juego y las de temporada); crear y "Calcular" llevan `game`. Nueva `POST /api/v1/admin/medals/copy` (`{ from, to }`).
- **Cola:** todas las rutas de `/mm` leen `?game=`. La web lo agrega sola. Sin esto, v34.
- `/mm/ranking/{game}` queda por compatibilidad; la web ya no lo usa.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Partidas, ranking, perfil, comparador, temporadas, medallas, widget y tarjeta del juego elegido | `jugador/jugar-en-csgo.md`, `jugador/elo-y-estadisticas.md`, `jugador/logros.md`, `jugador/comparar-jugadores.md`, `jugador/widget-para-stream.md`, `jugador/tarjeta-de-stats.md` |
| Admin | Medallas por juego y **Copiar de CS:S v34**; vista previa del cierre por juego | `admin/medallas.md`, `admin/temporadas.md` |
| Streamer | Una URL del widget por juego | `jugador/widget-para-stream.md` |
| Capitán, soporte, moderador, organizador y dueño de un servidor externo | Nada más que lo del jugador | — |

## Términos y privacidad

- **Privacidad:** el recap de la temporada se publica uno por cada juego en el que jugó la persona, y el resumen de la temporada, por juego. No se guarda un dato nuevo.
- **Términos:** las temporadas pueden reiniciar el ranking de cada juego, y cada juego cierra con su propia tabla.
- Fecha de los dos: 12 de diciembre de 2026, en la web y en los `.html` de `terms/`.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Base y su inversa | `csgo_port/supabase/184_todo_por_juego_2.sql` y `csgo_port/supabase/reversas/184_todo_por_juego_2.sql` |
| API, web, manual y términos | `csgo_port/web/184_todo_por_juego_2.patch` |
| El juego de la cola en cada pedido | `web/frontend/src/features/matchmaking/source.ts` (`withGame`) y `web/backend/src/routes/mm.ts` (`mmGame`) |
| Copiar medallas | `web/frontend/src/features/admin/medals/pages/AdminMedalsPage.tsx` (`CopyFromV34`) |
| Pruebas de la base | `pruebas/prueba_todo_por_juego_2.sql` |
