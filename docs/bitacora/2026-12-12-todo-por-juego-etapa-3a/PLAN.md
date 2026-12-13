# Plan: todo separado por juego, etapa 3a (torneos, draft, PCW, Resultados y mapas)

> Planeación original. Estado: **aprobado por Daniel** (2026-12-12). Sigue a la etapa 2 ([`2026-12-12-todo-por-juego-etapa-2`](../2026-12-12-todo-por-juego-etapa-2/)). La etapa 3b (reglas y ajustes del ELO, clips, tierlists, nivel en visitas, comentarios y Quiénes somos, y lo que quede de Administración) se planea al terminar esta.

Después de las etapas 1 y 2, lo competitivo por equipos sigue siendo solo de v34:

- **Torneos y draft de capitanes:** no tienen juego. Un equipo de CS:GO no se puede inscribir (la etapa 1 lo bloqueó a propósito), el draft arma equipos de v34 con el ELO de v34 y los servidores salen siempre de los de v34.
- **PCW:** `pcw_my_context` solo ve equipos de v34, y la reserva de servidor pide uno de v34.
- **Resultados:** lista los partidos de torneo y PCW de todos (que hoy son todos de v34).
- **Mapas:** un solo catálogo (`map_pool`, con el nombre como clave). Los de CS:GO están mezclados: `de_overpass` y `de_vertigo` los agregó el `178`, y los modos de CS:GO usan además las entradas de v34 de `de_ancient`, `de_anubis`, `de_inferno`, `de_mirage` y `de_nuke`, que en v34 están retiradas o son otra versión del mapa.

El plugin de CS:GO ya trae `!match` (vincular una partida de torneo o PCW con su código): lo que falta es la base y la web.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Torneos, draft y PCW (Daniel) | **Por juego.** Cada torneo es de un juego, el elegido arriba al crearlo. Solo se inscriben equipos de ese juego; usa servidores, mapas y ELO (para el draft y la siembra) de ese juego. Las PCW van por el juego del equipo |
| Mapas (Daniel) | **Catálogo por juego.** Administración › Mapas muestra los del juego elegido, cada uno con su foto, si sale en Mixes y si está en el pool por defecto del veto. Un mapa con el mismo nombre en los dos juegos es una entrada en cada uno |
| Tandas (Daniel) | Dos: esta (3a) y la 3b |
| Quién manda | El selector de juego de arriba, como en las etapas 1 y 2 |
| Lo que ya existe | Torneos, PCW, partidas y mapas de hoy quedan de v34. Los siete mapas que usan los modos de CS:GO pasan a tener su entrada de CS:GO (sin foto: la sube el admin) |
| El modo de juego de un torneo | Ya existe (`events.game_mode`). El juego del torneo tiene que ser el de su modo: un torneo de CS:GO solo ofrece los modos de CS:GO |
| Configuración de PCW y de torneos | Compartida (el BO de las PCW, los formatos y las plantillas) |
| Pines de torneo | Siguen saliendo del torneo; en el perfil se ven en los dos juegos, con el juego del torneo |
| Compatibilidad | Las funciones de hoy siguen dando lo de v34 si no se les pasa el juego (`p_game` con `'v34'` por defecto), para que la API de producción no se rompa entre el replanteo y el despliegue |
| Sin `game` en la API | Las listas (torneos, PCW, Resultados) traen todo, como las de partidas; el contexto de PCW de un capitán, los mapas y lo que crea algo, v34 |

## 1. El flujo completo

```mermaid
flowchart TD
  S[Selector de arriba: v34 o CS:GO] --> C[Crear torneo: juego elegido]
  C --> M[Modos, mapas y plantillas de ese juego]
  C --> I[Inscripción: solo equipos de ese juego]
  C --> D[Draft: equipos nuevos del juego, ELO y estadísticas del juego]
  I --> P[Partidas del torneo con el juego]
  D --> P
  P --> R[Reserva: servidor libre de ese juego]
  P --> L[!match en el servidor: solo si el juego coincide]
  S --> W[PCW: equipos, publicaciones y ofertas del juego]
  W --> P
  S --> A[Administración › Mapas, Torneos y Resultados del juego]
```

## 2. La base (replanteo 185)

### 2.1 Mapas

- `map_pool.game` (`'v34'` por defecto, referencia a `games`). La clave pasa a ser `(game, name)`.
- `mm_mode_maps` y `mm_prevetos` suman `game` (lo da el modo) y su referencia pasa a `(game, map)`.
- Se crean las entradas de CS:GO de los siete mapas de sus modos (`de_ancient`, `de_anubis`, `de_inferno`, `de_mirage`, `de_nuke`, `de_overpass` y `de_vertigo`), activas y sin foto, y los modos de CS:GO pasan a apuntarlas.
- `de_overpass` y `de_vertigo` (los agregó el `178`, posiciones 301 y 302) pasan de v34 a CS:GO, salvo que haya partidas de v34 con ese mapa: en ese caso quedan en los dos.
- `map_pool_check`, `events_map_pool`, `pcw_posts_map_pool`, `match_map_pool` y el veto miran el catálogo del juego del torneo, de la PCW o de la partida.
- `mm_set_mode_maps` y las listas del matchmaking (`mm_admin_lists`) usan el catálogo del juego del modo.

### 2.2 Torneos

- `events.game` (`'v34'` por defecto). `events_guard` exige que el modo sea de ese juego y que no cambie después de inscribir equipos.
- `event_register`: el equipo tiene que ser del juego del torneo. Las fichas inscritas, sin baneo en ese juego.
- `event_build_*`, `event_swiss_*` y las demás que crean partidas: la partida nace con el juego del torneo (hoy lo da el servidor al asignarse).
- `event_seed_ranking`: el ELO del juego del torneo (`elo_key_game`).
- `event_create_historic_team`: el equipo histórico, del juego del torneo.
- Lista y detalle de torneos con la columna `game`.

### 2.3 Draft de capitanes

- Los equipos que arma el draft son del juego del torneo.
- `draft_scores` y el pozo (ELO, rating y mixes) cuentan solo los mixes y el ELO de ese juego.
- `draft_eligible`, `draft_banned` y las invitaciones: fichas con baneo en ese juego quedan afuera.

### 2.4 PCW

- `pcw_my_context(p_game)`: los equipos del capitán en ese juego (hoy, solo v34).
- `create_pcw_post` y `pcw_offer_send`: la publicación es del juego del equipo; solo ofrece un equipo del mismo juego.
- La partida nace con el juego de los equipos. `pcw_post_list` suma `game`.
- Los baneos de PCW (`pcw_bans`) ya son del equipo, así que quedan del juego.

### 2.5 Servidores

- `booking_assign`: `server_free('pcw', '{}', <juego de la partida>)`.
- `csstv_match_lookup`: si la partida es de otro juego que el servidor, responde "Esa partida es de CS:GO: vincúlala en un servidor de CS:GO" (y al revés).

## 3. La API

- `GET /events`, `/events/{id}`, `/pcw/posts`, `/matches` (Resultados ya filtra por `game` desde la etapa 2): `game` en la respuesta y como filtro.
- `POST /events` (y su edición): `game`, por defecto v34. Las plantillas y los modos que ofrece la web salen del juego.
- `GET /pcw/context?game=` y crear publicaciones y ofertas con el juego del equipo.
- `GET /maps` y `/admin/maps`: `?game=`; crear, editar y retirar un mapa, con el juego.
- Los textos de error nuevos de la base pasan tal cual.

## 4. La web

- **Torneos** (`/events`) y **Administración › Torneos:** los del juego elegido. En CS:GO, sin torneos, su mensaje vacío.
- **Crear torneo:** del juego elegido (lo dice arriba), con los modos y el pool de mapas de ese juego.
- **Página del torneo:** el juego junto al nombre. **Inscribirse** ofrece solo los equipos de ese juego.
- **Draft:** sin cambios visibles más allá del juego del torneo; el pozo muestra el ELO de ese juego.
- **PCW** (`/pcw`): las publicaciones y tus equipos del juego elegido.
- **Resultados** (`/matches/results`): los del juego elegido; se quita el aviso "los PCW y los torneos son de CS:S v34 por ahora" de Partidas.
- **Administración › Mapas:** el catálogo del juego elegido.
- **Mi equipo:** en CS:GO vuelve **Torneos oficiales** (la etapa 1 lo había quitado).

## 5. Manual, términos y privacidad

- Manual: `jugador/jugar-en-csgo.md` (torneos y PCW en CS:GO), las páginas de torneos, inscripción y PCW del jugador y el capitán, `organizador/` (crear un torneo de CS:GO, el draft) y `admin/mapas.md`.
- Términos: revisar si las reglas de torneos y PCW nombran a v34; probablemente "Sin cambios". Privacidad: sin datos nuevos.

## 6. Requisitos antes de empezar

- Los replanteos `178` a `184` aplicados (en la copia local ya están).
- La copia local tiene 49 torneos y 1 PCW abierta: todos quedan de v34 y se comparan antes y después.

## 7. Orden de implementación

1. Replanteo `185` con su inversa y sus pruebas (`pruebas/prueba_todo_por_juego_3a.sql`, con `begin` y `rollback`), en una copia de la base: torneo de CS:GO completo (inscripción, partidas, siembra, servidor, `!match`), draft de CS:GO, PCW de CS:GO, mapas por juego, y v34 sin cambios (md5 de las vistas de torneos, PCW y mapas antes y después).
2. API con sus pruebas y los tipos de la web.
3. Web con sus pruebas.
4. Manual y términos.
5. Recorrido en el navegador con un torneo, un draft y una PCW de CS:GO de prueba (que se borran al final).
6. `!match` en el servidor local de CS:GO con el agente `qa-csgo-servidor`, si Daniel quiere.
7. QA con el agente `qa-csgo` y sus arreglos.
8. Documentación, guía, parche `web/185_todo_por_juego_3a.patch` y fila de la bitácora. Sin commit.
