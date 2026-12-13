# Plan: todo separado por juego, etapa 3b (ELO del staff, clips, tierlists, nivel y el resto de Administración)

> Planeación original. Estado: **aprobado por Daniel** (2026-12-12). Sigue a la etapa 3a ([`2026-12-12-todo-por-juego-etapa-3a`](../2026-12-12-todo-por-juego-etapa-3a/)) y cierra el pedido de tener lo de CS:S v34 y lo de CS:GO aparte, con las mismas opciones.

Después de la 3a, lo que sigue sin juego o mezclado es:

- **Ajustes manuales del ELO** (Administración › Servidores › Ajustes manuales): siempre tocan el ELO de v34. El recálculo de un jugador solo los aplica en v34, aunque la tabla de la temporada (`season_rank`) ya los espera con la clave del juego (`csgo:7656…`).
- **Ajuste de balance del matchmaking** (`mm_balance_overrides`) y el rating que usa el balance (`player_recent_rating` sin juego): mezclan los dos juegos al armar una sala.
- **Nivel junto al nombre** en las visitas del perfil, los comentarios, Quiénes somos y el autor de una tierlist: siempre el de v34 (`mm_player_elo`).
- **Tierlists:** sin juego. Al crear una, el banco trae los 30 mejores de v34 o los 10 primeros equipos de v34.
- **Clips:** el plugin de CS:GO ya anota las jugadas, pero el renderizador usa el cliente de CS:S v34: tomaría una partida de CS:GO y fallaría tres veces. El perfil y Administración › Clips los listan sin juego.
- **Administración › Servidores:** la lista de servidores, Demos y Mixes por revisar muestran los de los dos juegos.
- **Administración › Matchmaking:** Salas, Servidores, Métricas y Aceptaciones muestran los de los dos juegos.
- **Aviso "ya estás en la tabla de la temporada":** solo sale en v34 (`tg_notify_player_elo`), aunque desde la etapa 2 cada juego tiene su tabla.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Tierlists (Daniel) | **Por juego.** Cada una es del juego elegido al crearla; el perfil muestra las de ese juego, con una destacada y hasta 10 por juego. Las de equipos solo aceptan equipos de ese juego; una copia es del juego de la original. Las 34 de hoy quedan de v34 |
| Clips de CS:GO (Daniel) | **Se guardan sin video.** El renderizador toma solo partidas de v34. En CS:GO, los clips del perfil y de Administración dicen que todavía no se generan videos. Cuando haya un renderizador de CS:GO, se activa sin perder las jugadas |
| Nivel junto al nombre (Daniel) | **El del juego elegido.** Sin ELO en ese juego, sin nivel. En una tierlist, el del juego de la tierlist |
| Reglas del ELO (Daniel, etapa 3) | Las mismas en los dos juegos (`elo_config`) |
| Ajustes manuales del ELO | Por juego: el del selector. Se guardan con la clave del juego, como `player_elo` (`csgo:7656…`); los 71 de hoy quedan de v34 |
| Ajuste de balance | Por juego (`mm_balance_overrides.game`). El rating del balance, del juego del modo |
| Configuración común | La del matchmaking (General: tiempos, ventana de ELO, sanciones, reemplazos), los sonidos, la imagen del MVP, los puntos del ranking de equipos y la de los clips: una sola, como las reglas del ELO |
| Comentarios y visitas | Siguen comunes (etapa 1): solo cambia el nivel que se muestra |
| Anticheat | Común a propósito (etapa 1), sin cambios |
| Sin `game` en la API | Las listas traen todo; lo que crea algo (tierlist, ajuste), v34; el nivel, el de v34 |

## 1. El flujo completo

```mermaid
flowchart TD
  S[Selector de arriba: v34 o CS:GO] --> A[Ajustes manuales del ELO del juego]
  A --> E[ELO, temporada y aviso del juego]
  S --> B[Ajuste de balance y rating del juego del modo]
  B --> M[Salas del matchmaking]
  S --> T[Tierlists del juego: banco, equipos y nivel del autor]
  S --> N[Nivel en visitas, comentarios y Quiénes somos]
  S --> C[Clips del juego]
  C -->|v34| R[Renderizador]
  C -->|CS:GO| X[Jugadas guardadas, sin video]
  S --> D[Administración: servidores, demos, mixes por revisar, salas, métricas y aceptaciones del juego]
```

## 2. La base (replanteo 186)

### 2.1 ELO del staff

- `elo_adjust_players(..., p_game)` y `elo_add_adjustment(..., p_game)` (`'v34'` por defecto): guardan el ajuste con `elo_key_game(steam, juego)` y lo aplican a esa fila de `player_elo`.
- `elo_recompute_player_base`: aplica los ajustes de la clave que recalcula (hoy solo los de v34).
- `tg_notify_elo_adjustments`: avisa a la ficha (sin el prefijo) y suma `game` al aviso.
- `tg_notify_player_elo`: el aviso de "ya estás en la tabla de la temporada" también en CS:GO, contando los mixes de ese juego.
- La lista de ajustes de Administración y la del perfil (`/players/{id}/elo-adjustments`) filtran por juego.

### 2.2 Balance del matchmaking

- `mm_balance_overrides.game` (`'v34'` por defecto); la clave pasa a `(player_id, game)`.
- `mm_balance_override_set` y `_clear` con `p_game`; `mm_balance_elos(..., p_game)` usa el ajuste y `player_recent_rating` del juego; `mm_try_build` le pasa `mm_mode_game(p_mode)`.

### 2.3 Nivel

- `my_profile_visits(p_game)`, `profile_wall(..., p_game)`, `staff_public(p_game)` y `tierlist_author_json(p, p_game)` usan `mm_player_elo_game`; sin ELO en un juego que no es v34, `level` va en `null` (hoy `mm_player_elo_game` devuelve el ELO inicial).

### 2.4 Tierlists

- `tierlists.game` (`'v34'` por defecto, referencia a `games`).
- `tierlist_create(p_name, p_kind, p_game)`: tope de 10 por juego; el banco trae los mejores del ranking de ese juego o sus 10 primeros equipos.
- `tierlist_insert_items`: un equipo tiene que ser del juego de la tierlist.
- `tierlist_feature`: una destacada por juego. `tierlist_copy`: del juego de la original, con el tope de ese juego.
- `tierlists_of(p_player, p_game)` y `tierlist_get` (con `game` y el nivel del autor de ese juego).

### 2.5 Clips

- `match_clip_list` suma `game` (el de la partida).
- `clip_render_claim` y `clip_discord_pending` toman solo partidas de v34.
- Las listas de Administración › Clips y las del perfil filtran por juego.

### 2.6 Administración

- `mm_admin_lists`: `lobbies`, `servers` y `stats` filtran con `p_game` (el de la sala por su modo; el del servidor).
- `mm_admin_accept_times(p_days, p_game)`: las aceptaciones de las salas de ese juego.
- La lista de demos de Administración y su resumen, por juego.

## 3. La API

- `GET /admin/elo/adjustments?game=`, `POST /admin/elo/adjustments` con `game`, `GET /players/{id}/elo-adjustments?game=`.
- `GET /me/profile-visits?game=`, `/players/{id}/wall?game=`, `/staff?game=`.
- `GET /players/{id}/tierlists?game=`, `POST /tierlists` con `game`; `GET /tierlists/{id}` trae `game`.
- `GET /me/clips?game=`, `/players/{id}/clips/featured?game=`, `/admin/clips?game=`, `/admin/clips/review?game=`.
- `GET /admin/servers?game=` (ya lo acepta), `/admin/demos?game=` y `/admin/demos/summary?game=`.
- `GET /mm/admin/lobbies`, `/servers`, `/stats` y `/admin/mm/accept-times` con `?game=`.

## 4. La web

- **Administración › Servidores:** Servidores, Demos, Ajustes manuales y Mixes por revisar del juego elegido. Reglas del ELO, igual (dice que son las mismas para los dos juegos).
- **Administración › Matchmaking:** Salas, Servidores, Métricas y Aceptaciones del juego elegido. General, Mapas (ya por modo) y Sonidos, igual.
- **Administración › Clips:** los del juego; en CS:GO, un aviso de que todavía no se generan videos.
- **Perfil:** el nivel en visitas y comentarios, del juego elegido; Tierlists y Clips del juego (en CS:GO, el mismo aviso de los clips). Ajustes de ELO del perfil, del juego.
- **Tierlists:** crear en el juego elegido (lo dice arriba); el detalle muestra el juego.
- **Quiénes somos:** el nivel del juego elegido.

## 5. Manual, términos y privacidad

- Manual: `admin/` (ajustes de ELO, servidores, matchmaking, clips), `jugador/` (tierlists, clips, jugar en CS:GO).
- Términos y privacidad: revisar lo de clips (no se generan videos de CS:GO todavía) y tierlists; probablemente "Sin cambios", porque no hay datos nuevos.

## 6. Requisitos antes de empezar

- Los replanteos `178` a `185` aplicados (en la copia local ya están).
- La copia local tiene 71 ajustes de ELO, 34 tierlists (3 destacadas) y ningún clip ni ajuste de balance de CS:GO: todo queda de v34 y se compara antes y después.

## 7. Orden de implementación

1. Replanteo `186` con su inversa y sus pruebas (`pruebas/prueba_todo_por_juego_3b.sql`, con `begin` y `rollback`), en una copia de la base: ajuste de CS:GO (y recálculo), balance de CS:GO, nivel por juego, tierlist de CS:GO, un clip de CS:GO que el renderizador no toma, listas de Administración por juego y v34 sin cambios (md5 antes y después).
2. API con sus pruebas y los tipos de la web.
3. Web con sus pruebas.
4. Manual y términos.
5. Recorrido en el navegador con datos de prueba (que se borran al final).
6. QA con el agente `qa-csgo` y sus arreglos.
7. Documentación, guía, parche `web/186_todo_por_juego_3b.patch` y fila de la bitácora. Sin commit.
