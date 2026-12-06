# Torneo con draft de capitanes: documentación

## Qué hace

Un torneo puede armar sus equipos con un **draft de capitanes** en vez de la inscripción de equipos. Los jugadores del ranking de la temporada reciben una invitación y se anotan. Al cierre, los mejores por puntaje son capitanes y eligen por turnos, en serpiente, entre dos bombos. Al final, cada capitán suma suplentes entre los que quedaron libres. Los equipos que salen (`teams.kind = 'draft'`) quedan inscritos y el torneo sigue como cualquiera: siembra, fixture, partidas, resultados y pines.

Lo crea un admin, en Administración › Torneos › **Crear torneo**, eligiendo **Draft de capitanes** en **Cómo se arman los equipos**. Eso se elige al crear y no se cambia después. Lo gestionan los admins y los moderadores; un moderador u organizador anotado para jugar no lo gestiona.

Toda la lógica está en la base (replanteos `173` y `175`). La API la expone en `/api/v1/events/{id}/draft…`, la web la muestra en la pestaña **Draft** del torneo, y un timer del VPS aplica cada minuto lo que vence sin nadie mirando.

```mermaid
flowchart TD
  A[Admin crea el torneo<br/>con draft] --> I[Invitación a los<br/>del ranking]
  I --> J{¿Se anota antes<br/>del cierre?}
  J -- No --> X[No juega]
  J -- Sí --> K[Anotado]
  K --> C[Cierre: equipos =<br/>anotados ÷ 5, hasta el máximo]
  C -->|menos de 10| S[Faltan anotados:<br/>alargar o cancelar]
  C --> P[Categorías: capitanes,<br/>bombo 1, bombo 2 y libres]
  P --> B[Invitación a los capitanes]
  B --> D{¿Acepta?}
  D -- No --> E[Sube el siguiente] --> B
  D -- Sí --> H[Elección en serpiente]
  H --> SU[Fase de suplentes]
  SU --> F[Equipos inscritos:<br/>torneo normal]
```

## Estados

```mermaid
stateDiagram-v2
  [*] --> preparing: torneo creado
  preparing --> signup: aprobado y fuera de testing
  signup --> short: cierre con menos de 10
  short --> signup: alargar
  signup --> built: cierre con 10 o más
  built --> captains: invitar capitanes
  captains --> ready: aceptaron todos
  ready --> picking: empezar
  picking --> paused: pausar
  paused --> picking: reanudar
  picking --> subs: todos con 5
  subs --> closed: completos, sin libres o plazo vencido
  closed --> [*]
```

| Estado | En la web | Qué pasa |
|---|---|---|
| `preparing` | Preparando el draft | Configuración. Un torneo pendiente de aprobación o en testing se queda acá: no se invita a nadie |
| `signup` | Anotándose | Invitaciones enviadas; los del ranking se anotan o se bajan hasta el cierre |
| `short` | Faltan anotados | Cerró con menos de 10: se alarga el cierre o se cancela el torneo |
| `built` | Armando equipos | Foto del puntaje tomada; el staff puede mover jugadores de categoría |
| `captains` | Esperando a los capitanes | Cada capitán tiene `captain_hours` (2 por defecto) para aceptar |
| `ready` | Draft por empezar | Lo empieza quien gestiona (en vivo, a la hora anunciada) |
| `picking` y `paused` | Eligiendo equipos / En pausa | Los turnos corren; la pausa guarda lo que le quedaba al turno |
| `subs` | Eligiendo suplentes | Sin turnos: el primero que elige a un libre se lo queda |
| `closed` | Equipos armados | Equipos inscritos; también es el estado de un draft de un torneo cancelado |

## Reglas

- **Quién juega:** los del ranking de la temporada activa (`season_live_standings.eligible`), con cuenta en la web, que se anotan antes del cierre. Con un baneo vigente no se anota; si ya estaba anotado sigue, pero si el baneo sigue al cierre queda fuera. Después del cierre, un baneado no acepta ser capitán ni se elige.
- **Invitación:** al abrirse el draft, a todos los del ranking. Cada 5 minutos, el timer invita a los que entraron al ranking (`draft_invite_new`) y saca a los que salieron (salvo por un baneo). El botón **Juego** aparece para cualquiera del ranking, aunque el aviso no le haya llegado.
- **Cuántos equipos:** anotados ÷ 5, hasta el máximo del torneo (de 2 a 32). Sin bajar a una potencia de 2: la llave completa con byes. Mínimo 10 anotados. El máximo se cambia hasta que aceptan todos los capitanes (`draft_resize`).
- **Puntaje:** 50 % percentil del ELO + 50 % percentil del rating ajustado de los últimos 30 mixes (`(rating × n + 10) / (n + 10)`), entre los anotados. Se toma una vez, al cierre (`event_draft_pool`).
- **Categorías:** los N primeros son capitanes; después, el bombo 1 y el bombo 2, de hasta `pot_size` por equipo (3 por defecto, nunca menos de 2); el resto, libres. Desde el cierre hasta que aceptan los capitanes, el staff puede mover a cualquiera de categoría: queda fijo y el resto se reacomoda por puntaje. En público, los bombos se llaman "bombo 1" y "bombo 2" y solo un capitán puesto a mano lleva la marca **A mano**.
- **Elección:** 4 rondas en serpiente, desde el capitán de menor puntaje: bombo 1 en las rondas 1 y 2, bombo 2 en las 3 y 4. En vivo, 80 s por turno; por turnos, 4 h y un aviso al capitán. Si el turno vence, se elige al azar del bombo de la ronda (entre los no baneados).
- **Suplentes:** hasta `subs_max` del torneo por equipo, entre los libres, durante `subs_seconds` (5 min en vivo, 12 h por turnos). El día del torneo, quien gestiona puede **Sumar un libre** a un equipo.
- **Equipos:** se crean cuando aceptan todos los capitanes (al pasar a `ready`, `draft_make_ready`), como "Equipo *nick*" (con un número si ese nombre ya existe), y se inscriben al cerrar el draft. El capitán cambia el nombre sin esperar `rename_days` hasta que empieza el torneo; el nombre no repite el de otro equipo oficial o de draft activo. Su plantel son el capitán y sus elegidos (`team_members_view`). Borrar el torneo borra sus equipos de draft; cancelarlo cierra el draft.
- **Nombres reportados:** cualquiera con sesión reporta el nombre de un equipo que no es el suyo (`team_name_reports`). Lo resuelven moderadores y admins en Administración › Equipos, con el filtro **Nombre reportado**.

## Base de datos

**Tablas:** `event_drafts` (un draft por torneo: estado, modo, máximo, N, cierre, relojes, turno), `event_draft_entries` (invitación y respuesta de cada jugador), `event_draft_pool` (la foto del puntaje; la columna `manual` es solo del staff), `event_draft_overrides` y `event_draft_override_log` (categorías fijadas a mano y su registro), `event_draft_captains`, `event_draft_picks` y `team_name_reports`. `events.team_source` (`signup` o `draft`) y `teams.kind = 'draft'` con `teams.draft_event_id`.

**Funciones principales:** `draft_configure`, `draft_open`, `draft_signup`, `draft_sync_invites`, `draft_invite_new`, `draft_close_signup` (y `draft_do_close`), `draft_extend_signup`, `draft_preview`, `draft_set_category`, `draft_resize`, `draft_invite_captains`, `draft_captain_answer`, `draft_start`, `draft_pause`, `draft_resume`, `draft_pick`, `draft_pick_sub`, `draft_add_sub`, `draft_close`, `draft_tick` y `draft_state`. Quién gestiona lo decide `draft_manager` (y `can_manage_event`, que deja afuera al staff anotado salvo un admin).

## Timer del VPS

`cmleague-draft.timer` corre cada minuto `draft-tick.mjs` (`web/backend/scripts/draft-tick.mts`), con la clave de servicio de `season.env`:

- `draft_tick(null)`: en todos los drafts activos, cierra la inscripción a la hora, vence a los capitanes que no respondieron (e invita a los siguientes), elige al azar en los turnos vencidos y cierra la fase de suplentes.
- En los minutos múltiplos de 5, `draft_invite_new()`.

Escribe una línea en el journal solo si hizo algo ("vencidos 2, invitados 3") y sale con 1 si la base falla. La pantalla del draft también corre `draft_tick` al pedir el estado, así que el timer es el respaldo para cuando nadie mira (sobre todo en el modo por turnos).

## API

| Ruta | Quién |
|---|---|
| `GET /api/v1/events/{id}/draft` | Todos (con ETag; corre `draft_tick`) |
| `GET /api/v1/events/{id}/draft/entries` | Todos (paginada) |
| `PUT /api/v1/events/{id}/draft` | Quien gestiona (`scheduled_at: null` quita la hora) |
| `POST …/draft/signup` | Jugador del ranking |
| `GET …/draft/preview`, `POST …/close-signup`, `…/extend`, `PUT`/`DELETE …/placements/{playerId}`, `POST …/captains`, `…/start`, `…/pause`, `…/resume`, `…/close`, `…/subs` | Quien gestiona |
| `POST …/draft/captain-answer` | Capitán invitado |
| `POST …/draft/picks` | Capitán en su turno (si el turno venció, `409` y se elige al azar) |
| `POST …/draft/sub-picks` | Capitán con lugar, en la fase de suplentes |
| `POST /api/v1/teams/{id}/name-reports` | Con sesión, salvo los del equipo |
| `GET /api/v1/me/draft-teams` | Con sesión: sus equipos de draft (paginada; por defecto, de torneos sin terminar) |
| `GET /api/v1/admin/team-name-reports`, `POST …/{id}/resolve`, `GET /api/v1/admin/draft-eligible` | Staff (el último, solo admin) |

Sobre un torneo que no es de draft, las rutas responden `409` "Este torneo no arma los equipos con draft".

## Web

- **Crear torneo:** **Cómo se arman los equipos** con **Draft de capitanes** (solo un admin), el modo, el máximo (con el recomendado: aptos ÷ 8), el cierre, el reloj, el plazo de los capitanes, el tamaño de los bombos y los suplentes. Formato: eliminación directa o doble.
- **Pestaña Draft** del torneo: la inscripción (Juego, No juego, Me bajo), los anotados, la vista previa con las categorías y **Mover** (staff), la configuración del draft, los capitanes, el tablero de la elección con el reloj, la fase de suplentes, **Sumar un libre**, el historial, y cambiar o reportar el nombre de un equipo.
- **Lista y portada:** la marca **Draft**, los anotados y la etapa del draft.
- **Administración › Equipos:** los de draft solo con los filtros **De draft** o **Nombre reportado**.
- **Mi equipo:** **Tu equipo de draft**, aparte de los oficiales, con **Ver equipo** y **Ver el draft**.
- **Campana:** invitación y capitanía con sus botones; "Te toca elegir", "Juegas en *equipo*", suplente, fuera del draft y cancelado.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Invitación a los torneos con draft, anotarse o bajarse hasta el cierre, el aviso al ser elegido, el plantel del equipo de draft, reportar el nombre de otro equipo | [Torneos con draft](/help/jugador/torneos-con-draft) |
| Capitán | Aceptar o rechazar la capitanía, elegir en su turno, elegir suplentes y cambiar el nombre del equipo | [Elegir en el draft](/help/capitan/elegir-en-el-draft) |
| Organizador | No crea drafts; anotado en uno, no lo gestiona; después del draft, el torneo es como cualquiera | [Crear un torneo](/help/organizador/crear-torneo) |
| Moderador | Gestiona los drafts (salvo si juega) y resuelve los nombres reportados | [Gestionar un torneo con draft](/help/moderador/torneos-con-draft), [Moderar equipos](/help/moderador/moderar-equipos) |
| Admin | Crea y gestiona los drafts, también si juega | [Organizar un torneo con draft](/help/admin/torneos-con-draft) |
| Soporte | Quita el logo de un equipo de draft, como el de uno oficial | [Quitar fotos y logos](/help/soporte/quitar-fotos-y-logos) |
| Streamer y dueño de un servidor externo | Nada | — |

## Términos y privacidad

- **Términos** (web y `terms/terminos.html`): qué hace un baneo en un torneo con draft.
- **Privacidad** (web y `terms/privacidad.html`): qué se publica de un torneo con draft (anotados, capitanes, puesto, puntaje, ELO, rating, mixes, bombo y elecciones), qué ve solo el staff (las categorías internas y los cambios entre bombos; en público, solo la marca "A mano" de los capitanes) y que el equipo no ve quién reportó su nombre.

Los cambios de los legales del draft se hicieron junto con los arreglos de QA: ver [`2026-12-05-arreglos-qa`](../2026-12-05-arreglos-qa/DOCUMENTACION.md).

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Base | `supabase/replanteo/173_torneo_con_draft.sql` (y los arreglos en `175_arreglos_qa.sql`); inversas en `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/` |
| Prueba de la base | `pruebas/prueba_173.sql` |
| API | `web/backend/src/routes/events-draft.ts`, `schemas/events-draft.ts`; los torneos en `routes/events.ts` |
| Timer | `web/backend/src/jobs/draft-tick.ts`, `scripts/draft-tick.mts`, `deploy/vps/cmleague-draft.service` y `.timer` |
| Pruebas de la API | `web/backend/test/integration/draft.test.ts`, `test/unit/draft-tick.test.ts` |
| Web | `web/frontend/src/features/events/components/DraftTab.tsx`, `features/events/api/draft.ts`, `features/admin/events/components/EventForm.tsx`; Mi equipo en `features/teams/components/DraftTeams.tsx` |
| Manual | `docs/manual/{jugador,capitan,moderador,admin}/…draft….md` |
