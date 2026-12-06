# Plan: torneo con draft de capitanes

> Planeación original. Estado: **propuesta**, pendiente de aprobación.

Pedido de Kyan y Daniel para un torneo minirelámpago: los equipos no se inscriben armados. Los jugadores del ranking reciben una invitación y se anotan, y los capitanes arman los equipos eligiendo uno por uno entre los anotados, con límites para que ningún equipo quede demasiado fuerte.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Dónde y quién lo crea | En el mismo lugar que los demás torneos: Administración › Torneos › **Crear torneo**, con los mismos permisos y la misma aprobación (organizador o moderador: pendiente; admin: aprobado al instante). No es un sistema aparte: es un torneo normal con un campo nuevo, **Cómo se arman los equipos**: *Inscripción de equipos* (como hoy) o *Draft de capitanes* | Se reusa todo lo que ya funciona: formato, BO, pool de mapas, veto, fixture, resultados, pines y aprobación. El draft reemplaza solo la etapa de inscripción |
| Plantilla "Relámpago" | Al elegir *Draft de capitanes*, el formulario propone valores de minirelámpago (eliminación directa, hasta 8 equipos, BO1 y final BO3). Se pueden cambiar | Que crear uno sea rápido, sin limitar otros formatos |
| Quiénes pueden jugar | Los que están en el ranking de la temporada activa (`season_live_standings.eligible`: hoy 15 mixes, el `min_matches` de la temporada), con cuenta en la web y sin baneo vigente, **y que aceptan la invitación antes del cierre** | Lo pidió Daniel: el ranking dice quién puede, la invitación dice quién quiere |
| Invitación | Cuando el torneo queda aprobado, a cada jugador del ranking le llega el aviso "Te invitamos a *torneo*", con **Juego** y **No juego**. También puede anotarse o bajarse desde la página del torneo, y cambiar de opinión, hasta el cierre | Lo pidió Daniel |
| Cierre de la inscripción | El organizador configura la fecha y hora (`signup_closes_at`, obligatoria, antes del draft). Quien no aceptó para entonces no juega | Lo pidió Daniel |
| Jugadores que entran al ranking después | Mientras la inscripción está abierta, un timer cada 5 minutos invita a los que pasaron a estar en el ranking y todavía no tienen invitación. Además, el botón **Juego** de la página del torneo aparece para cualquiera que esté en el ranking, aunque el aviso todavía no le haya llegado | Lo pidió Daniel. El botón cubre los minutos entre que entra al ranking y que pasa el timer |
| Salir del ranking durante la inscripción | Si un anotado deja de estar en el ranking (por ejemplo, un baneo), queda afuera y se le avisa | Que la regla sea la misma hasta el cierre |
| Cuántos equipos | El organizador pone un **máximo** (por ejemplo 8). Al cierre: equipos = anotados ÷ 5, redondeado hacia abajo y sin pasar el máximo. En eliminación directa o doble se baja a 2, 4, 8 o 16, para que no haya byes. Si hay menos de 10 anotados, el draft no sigue: el organizador alarga el cierre o cancela el torneo | Lo eligió Daniel |
| Puntaje de torneo | 50 % percentil del ELO + 50 % percentil del rating ajustado, entre los anotados. Rating ajustado: el de sus últimos 30 mixes, acercado a 1.0 con 10 mixes neutros: `(rating × n + 10) / (n + 10)` | El ELO premia ganar (y al que juega mucho). El rating mide el rendimiento individual, pero con pocos mixes es ruido |
| Foto del puntaje | Se calcula una vez, al cerrar la inscripción, y queda guardada en el torneo | Que no cambie a mitad del draft si alguien juega un mix |
| Capitanes | Los N primeros del puntaje **entre los anotados**, al cierre. Cada uno tiene que aceptar ser capitán (plazo configurable, 2 h por defecto). Si rechaza o no responde, sube el siguiente y él sigue anotado como jugador | Lo eligió Daniel. Cada equipo arranca con uno de los mejores |
| Vista previa y cambio a mano | Durante la inscripción, el organizador ve la vista previa con los anotados hasta ese momento: **capitanes, intermedios (bombo 1), malos (bombo 2) y libres**, cada uno con su puesto, puntaje, ELO, rating y mixes; se actualiza a medida que se anota gente. Al cierre queda fija, y antes de mandar las invitaciones de capitán el organizador puede **mover a cualquier anotado de categoría**: a capitanes, intermedios, malos o libres. Cada categoría mantiene su tamaño (N capitanes y lo que le toca a cada bombo): los movidos a mano quedan fijos y el resto se reacomoda por puntaje. Si entra uno a una categoría llena, el de menor puntaje que no está fijo baja a la siguiente; si sale uno, sube el mejor de la siguiente. Para sacar a uno en particular, se lo mueve también. Una categoría no puede tener más fijados a mano que lugares. Los cambios quedan registrados (quién movió a quién, de dónde y a dónde) | Lo pidió Daniel: el puntaje no siempre acierta y el organizador conoce a los jugadores |
| Orden de los capitanes cambiados a mano | El orden de elección sigue saliendo del puntaje: un capitán puesto a mano con menos puntaje elige antes. Un jugador movido a un bombo queda en ese bombo con su puntaje de siempre | La regla es la misma para todos, sin excepciones que discutir |
| Quién ve los cambios a mano | En público, un capitán puesto a mano lleva la marca "Elegido a mano" en la pestaña Draft. Los movimientos entre bombos y libres solo los ven el organizador, los moderadores y los admins, como los nombres "intermedios" y "malos" | Mover a alguien al bombo 2 dice algo de su nivel; no hace falta exponerlo |
| Estructura del equipo | Capitán + 2 del bombo 1 + 2 del bombo 2 + hasta `subs_max` suplentes **fijos** (el campo "Suplentes por equipo" de hoy, de 0 a 4; 1 por defecto en el draft) | Es la propuesta de Kyan ("1 capitán + 2 intermedios + 2 malos, o más suplentes"). Daniel: los suplentes tienen que ser fijos para saber a quién darle el premio |
| Bombos | Por puesto en el puntaje entre los anotados: bombo 1, los siguientes a los capitanes; bombo 2, los siguientes. Tamaño de cada bombo: **hasta** `pot_size` jugadores por equipo (3 por defecto), pero nunca menos de 2 por equipo: si no alcanzan los anotados, los dos bombos se reparten a los que hay. El resto queda **libre**. En la web pública se llaman **bombo 1** y **bombo 2**; solo el organizador, moderadores y admins ven "intermedios" y "malos" | Cada capitán elige quién va, pero no puede juntar a los mejores. El nombre neutro evita exponer a nadie en público |
| Libres | Los que no quedaron en ningún equipo después de las 4 rondas: los que sobraron de los bombos y los del puesto siguiente en adelante. Son los que pueden ser suplentes | Lo pidió Daniel |
| Fase de suplentes | Cuando los N equipos tienen 5, empieza la **fase de suplentes**: sin turnos ni orden. Cualquier capitán elige entre los libres y **el primero que elige a un jugador se lo queda**. Cada equipo puede sumar hasta `subs_max`. Termina cuando todos los equipos completaron sus suplentes, cuando no quedan libres o cuando vence su plazo (`subs_seconds`: 5 min en vivo, 12 h por turnos), lo que pase primero. Un equipo que no eligió a tiempo se queda con menos suplentes. El que elige recibe el aviso "Te eligió *capitán* como suplente" | Lo pidió Daniel. Al final quedan los jugadores de menor puntaje, así que no hace falta un orden |
| Cuántos suplentes caben | Si los libres no alcanzan para `subs_max` × N, igual se elige por orden de llegada: algunos equipos pueden quedar con menos. La vista previa del organizador muestra cuántos libres va a haber | Que el número fijo no prometa suplentes que no existen |
| Orden de elección | Por turnos y en serpiente, empezando por el capitán de **menor** puntaje. Bombo 1, vuelta 1: del más flojo al más fuerte. Bombo 1, vuelta 2: al revés. Bombo 2: igual | El capitán más flojo se lleva el mejor de cada bombo; la serpiente evita que la ventaja sea grande |
| Modo del draft | Dos modos, con el mismo orden. **En vivo** (el que viene marcado): a una hora fijada, **80 s por turno**. **Por turnos**: sin hora, cada capitán tiene un plazo por turno (configurable, 4 h por defecto); cuando le toca le llega el aviso "Te toca elegir", y el turno pasa al siguiente apenas elige. En los dos, el organizador puede pausar y reanudar | Lo pidió Daniel: en vivo para el stream; por turnos cuando los capitanes no pueden coincidir |
| Turno vencido | Se asigna un jugador **al azar** entre los libres del bombo de la ronda, en los dos modos | Lo pidió Daniel para el modo por turnos; la misma regla en vivo para que no haya dos |
| Al ser elegido | Al jugador le llega el aviso "Te eligió *capitán* para su equipo en *torneo*". **No tiene que confirmar**: ya se comprometió al aceptar la invitación | Lo eligió Daniel. Sin rechazos no hacen falta reposiciones durante el draft |
| Bajarse después del cierre | Desde el cierre, el jugador ya no se puede bajar solo desde la web: le avisa al organizador | Que nadie desarme un equipo ya elegido sin que el organizador se entere |
| Si falta alguien el día del torneo | Juega el suplente fijo del equipo, como en cualquier torneo. Si el equipo no tiene suplente, el organizador puede sumarle uno de los libres que quedaron, y ese jugador pasa a ser parte fija del plantel | El premio y el pin van al plantel inscrito, que siempre es fijo |
| Equipos que se crean | Al cerrar el draft se crea un equipo `kind = 'draft'` por capitán (con `captain_id` el del capitán, sin página ni ranking de equipos, como los históricos) y se inscribe con sus jugadores | Desde ahí el torneo sigue como cualquier otro: fixture, partidas, resultados y pines |
| Nombre del equipo | Empieza como "Equipo *nick del capitán*". El capitán lo cambia por un nombre libre (y la sigla) desde la pestaña Draft o la de su equipo en el torneo, con las mismas reglas que un equipo normal: palabras bloqueadas, largo y **sin repetir** el nombre de otro equipo activo, oficial o de draft (hoy la regla de nombre único mira solo los oficiales). Sin la espera de `team_config.rename_days` hasta que arranca el torneo | Lo pidió Daniel |
| Nombre ofensivo | Un moderador o admin lo cambia desde Moderar equipos, igual que hoy: con motivo obligatorio, aviso al capitán y registro en el historial. Los equipos de draft aparecen ahí con un filtro propio | Lo pidió Daniel ("al igual que los otros nombres") |
| Reportar el nombre | **Nuevo:** botón **Reportar nombre** en el equipo (en la página del torneo), con motivo (ofensivo, suplanta a otro equipo o persona, otro) y una nota. Los reportes los ven moderadores y admins en Moderar equipos, con **Cambiar nombre** o **Descartar**. Hoy no existe reportar el nombre de ningún equipo: se hace para todos (oficiales y de draft), con el mismo mecanismo que los reportes de comentarios e imágenes del perfil | Lo pidió Daniel. Hacerlo solo para los de draft sería raro |
| Actualización en vivo | La pantalla del draft consulta el estado cada 2 s con ETag (respuesta `304` si no cambió). Cada consulta aplica lo vencido (`draft_tick()`), y un timer cada minuto hace lo mismo como respaldo | No hace falta un socket nuevo; el de la API es del matchmaking |
| Ramas | Solo `main` | No es matchmaking (regla del 2026-11-02) |

## 1. El flujo completo

```mermaid
flowchart TD
  A[Admin › Torneos › Crear torneo<br/>draft, máximo de equipos,<br/>cierre de la inscripción] --> AP[Aprobación, como<br/>cualquier torneo]
  AP --> I[Invitación a todos<br/>los del ranking]
  I --> J{¿Acepta antes<br/>del cierre?}
  J -- No --> X[No juega]
  J -- Sí --> K[Anotado]
  NR[Entra al ranking<br/>con la inscripción abierta] --> I
  K --> C1[Cierre: N = anotados ÷ 5,<br/>hasta el máximo]
  C1 --> P[Vista previa fija:<br/>capitanes y bombos]
  P --> Q{¿Cambiar un<br/>capitán?}
  Q -- Sí --> R[Cambio a mano] --> P
  Q -- No --> B[Aviso a los capitanes]
  B --> D{¿Acepta?}
  D -- No --> E[Sube el siguiente] --> B
  D -- Sí --> H[Draft en serpiente<br/>en vivo: 80 s por turno<br/>por turnos: 4 h por turno]
  H --> M[Aviso al elegido:<br/>te eligió X]
  M --> S[Fase de suplentes:<br/>sin orden, el primero<br/>que elige se lo queda]
  S --> N[Cerrar draft: se crean<br/>e inscriben los equipos]
  N --> O[Fixture y torneo normal]
```

## 2. Estados del draft

```mermaid
stateDiagram-v2
  [*] --> preparando: torneo creado
  preparando --> inscripcion: torneo aprobado
  inscripcion --> sin_cupo: cierre con menos de 10
  sin_cupo --> inscripcion: alargar el cierre
  inscripcion --> armado: cierre con 10 o más
  armado --> capitanes: invitar capitanes
  capitanes --> listo: N capitanes aceptaron
  listo --> eligiendo: el organizador lo inicia
  eligiendo --> pausado: pausa
  pausado --> eligiendo: reanudar
  eligiendo --> suplentes: los N equipos con 5
  suplentes --> cerrado: completos, sin libres o plazo vencido
  cerrado --> [*]
```

- **preparando:** el organizador configura el máximo de equipos, el cierre de la inscripción, el modo (en vivo o por turnos), el reloj del turno (80 s en vivo, 4 h por turnos), el plazo de los capitanes, `pot_size`, los suplentes por equipo (`subs_max`) y el plazo de la fase de suplentes. Mientras el torneo espera aprobación, se queda acá.
- **inscripcion:** las invitaciones están enviadas. La página del torneo muestra cuántos se anotaron y quiénes. El organizador ve la vista previa, que cambia con cada anotado.
- **sin_cupo:** cerró con menos de 10 anotados. El organizador alarga el cierre (vuelve a `inscripcion`) o cancela el torneo.
- **armado:** la foto del puntaje está tomada, N está calculado y los bombos, armados. El organizador puede mover jugadores de categoría a mano y después invita a los capitanes.
- **capitanes:** los avisos de capitán están enviados. Si uno rechaza, sube el siguiente del puntaje (o el organizador elige el reemplazo a mano).
- **listo:** los bombos son públicos. En vivo, el organizador fija la hora y lo inicia; por turnos, lo inicia y le llega el aviso al primer capitán.
- **eligiendo:** corren los turnos.
- **suplentes:** la fase de suplentes, sin orden: cualquier capitán elige entre los libres hasta completar `subs_max`; el primero que elige a un jugador se lo queda. El organizador la puede cerrar antes.
- **cerrado:** los equipos están creados e inscritos. El draft queda como historia en la página del torneo.

## 3. Inscripción y elección

```mermaid
sequenceDiagram
  participant T as Timer (5 min)
  participant DB as Base
  participant J as Jugador
  participant Cap as Capitán
  DB->>J: notify(draft_invite) al aprobarse el torneo
  T->>DB: draft_invite_new(): los que entraron al ranking
  DB->>J: notify(draft_invite)
  J->>DB: draft_signup(evento, sí/no) antes del cierre
  T->>DB: al cierre: foto, N, capitanes y bombos
  DB->>Cap: notify(draft_captain)
  Cap->>DB: draft_captain_answer(sí)
  Cap->>DB: draft_pick(evento, J) en su turno
  DB->>J: notify(draft_picked, "Te eligió Cap")
```

## 4. Base de datos (replanteo `173`)

**Tablas nuevas:**

| Tabla | Para qué | Columnas principales |
|---|---|---|
| `event_drafts` | Un draft por torneo | `event_id` (PK), `status`, `mode` (`live` o `turns`), `max_teams`, `teams` (N, al cierre), `signup_closes_at`, `turn_seconds` (80 en vivo, 14400 por turnos), `captain_hours` (2), `pot_size` (3), `subs_seconds` (300 en vivo, 43200 por turnos; los suplentes por equipo son el `subs_max` del torneo), `scheduled_at`, `turn` (turno actual), `turn_ends_at`, `paused_at`, `snapshot_at` |
| `event_draft_entries` | La invitación y la respuesta de cada jugador | `event_id`, `player_id`, `status` (`invited`, `accepted`, `declined`, `dropped`: salió del ranking), `invited_at`, `answered_at`. Una fila por jugador y torneo |
| `event_draft_overrides` | Las categorías fijadas a mano | `event_id`, `player_id`, `category` (`captain`, `pot1`, `pot2`, `free`), `changed_by`, `changed_at`. Una fila por jugador y torneo; si el jugador se baja, la fila se borra |
| `event_draft_override_log` | El registro de los cambios a mano | `event_id`, `player_id`, `from_category`, `to_category` (`null` al volver a la del puntaje), `changed_by`, `changed_at` |
| `event_draft_pool` | La foto del puntaje: un renglón por anotado | `event_id`, `player_id`, `elo`, `rating`, `rating_adj`, `mixes`, `score`, `place` (puesto), `pot` (`captain`, `pot1`, `pot2`, `sub`) |
| `event_draft_captains` | Los capitanes y su respuesta | `event_id`, `player_id`, `place`, `manual` (si lo puso el organizador), `status` (`invited`, `accepted`, `declined`, `expired`), `expires_at`, `pick_order` |
| `event_draft_picks` | Cada elección | `event_id`, `turn`, `round`, `captain_id`, `player_id`, `pot`, `auto` (si se asignó al azar por el reloj), `sub` (si es suplente), `added_by_organizer` (si lo sumó el organizador el día del torneo), `created_at`. Único por (`event_id`, `player_id`): en la fase de suplentes, si dos capitanes eligen al mismo a la vez, gana el primero que llega y al otro le sale "Ya lo eligió *capitán*" |
| `team_name_reports` | Reportes del nombre de un equipo (cualquiera, no solo de draft) | `id`, `team_id`, `name` (el nombre reportado: si cambia, el reporte queda sobre el viejo), `reporter`, `reason` (`offensive`, `impersonation`, `other`), `note` (hasta 300), `status` (`open`, `dismissed`, `renamed`), `resolved_by`, `resolved_at`. Uno por persona y nombre. Como `profile_media_reports` (replanteo `119`) |

**Funciones** (`security definer`, con los permisos del `118` para `anon` y `authenticated`):

- `draft_scores(p_event)`: el puntaje de los anotados, sin guardar nada. Usa `season_live_standings` de la temporada activa y el rating de los últimos 30 mixes de `match_player_stats`.
- `draft_invite_all(p_event)`: al aprobarse el torneo, invita a todos los del ranking.
- `draft_invite_new()`: para los drafts en `inscripcion`, invita a los que entraron al ranking y marca `dropped` a los que salieron. La corre el timer cada 5 minutos.
- `draft_signup(p_event, p_accept)`: el jugador acepta o rechaza. Solo con la inscripción abierta y si está en el ranking.
- `draft_preview(p_event)`: la vista previa: N con los anotados de ahora, capitanes, bombos y libres, con los cambios a mano aplicados.
- `draft_close_signup(p_event)`: al cierre (la llama `draft_tick`): calcula N, toma la foto en `event_draft_pool` y pasa a `armado` (o a `sin_cupo`). El organizador puede adelantarlo.
- `draft_extend_signup(p_event, p_until)`: alargar el cierre, desde `inscripcion` o `sin_cupo`.
- `draft_set_category(p_event, p_player, p_category)` y `draft_reset_category(p_event, p_player)`: mover a un anotado de categoría o devolverlo a la del puntaje; rearma las categorías y lo anota en el registro. Rechaza si la categoría ya tiene todos sus lugares fijados a mano. En `armado`, o en `capitanes` para poner a mano el reemplazo de uno que rechazó (ahí solo se puede mover a capitanes).
- `draft_invite_captains(p_event)` y `draft_captain_answer(p_event, p_accept)`.
- `draft_start(p_event)`, `draft_pause(p_event)`, `draft_resume(p_event)`. En el modo por turnos, cada turno nuevo le avisa al capitán (`draft_your_turn`).
- `draft_pick(p_event, p_player)`: en las 4 rondas, valida que sea el turno del capitán, que el jugador esté en el bombo de la ronda y que esté libre, avisa al elegido y avanza el turno. Al completar los N equipos abre la fase de suplentes.
- `draft_pick_sub(p_event, p_player)`: en la fase de suplentes, cualquier capitán con lugar (menos de `subs_max`) elige a un libre. Avisa al elegido (`draft_sub_picked`). Si los equipos se completan o no quedan libres, cierra la fase.
- `draft_tick(p_event)`: con `pg_advisory_xact_lock`, cierra la inscripción si llegó la hora, vence los plazos de los capitanes aplica los turnos vencidos (uno al azar entre los libres del bombo) y cierra la fase de suplentes cuando vence su plazo. La llaman el `GET` del estado y el timer cada minuto.
- `draft_close(p_event)`: crea los equipos `kind = 'draft'`, los inscribe (`tournament_registrations` y `tournament_registration_players`) y pasa el draft a `cerrado`.
- `draft_add_sub(p_event, p_team, p_player)`: el día del torneo, si a un equipo le falta gente y no tiene suplente, el organizador le suma uno de los libres, que queda fijo en el plantel. Le avisa al que entra y al capitán.
- `team_name_report(p_team, p_reason, p_note)`, `team_name_reports_list(...)` (paginada, con filtros y orden) y `team_name_report_resolve(p_id, p_action)`: reportar el nombre, y que moderadores y admins lo descarten o lo marquen como cambiado (el cambio en sí es el de Moderar equipos, que ya existe).

**Cambios a lo que existe:**

- `teams.kind` suma `'draft'` en `teams_kind_check`. Hay que revisar dónde se filtran los `historic` (Buscar equipo, ranking de equipos, página de equipo) para que los `draft` queden igual de afuera.
- `events` suma `team_source` (`'registration'` por defecto, o `'draft'`). Con `draft`, se cierran la inscripción de equipos y los cambios de plantel del capitán.
- La aprobación del torneo (`event_review` o la que corresponda) llama a `draft_invite_all` cuando el torneo es de draft.
- Nombre único: la regla que hoy mira solo `kind = 'official'` (en el cambio de nombre del capitán, en Moderar equipos y al crear un equipo) pasa a mirar `official` y `draft` activos. Un equipo de draft deja de contar cuando su torneo termina, para no gastar nombres para siempre.
- El cambio de nombre del capitán acepta los equipos `draft` sin la espera de `rename_days` mientras su torneo no arrancó.
- Moderar equipos suma el filtro **De draft** y el filtro **Nombre reportado**.
- `notification_category()` y las preferencias suman los tipos `draft_invite` y `draft_captain` (accionables, como `team_invite`), `draft_dropped`, `draft_your_turn`, `draft_picked`, `draft_subs_open` (a los capitanes, cuando empieza la fase de suplentes), `draft_sub_picked` y `draft_sub_added`. A moderadores y admins, `admin_team_name_report` cuando llega un reporte.
- Un timer nuevo en el VPS (`cmleague-draft.timer`, cada minuto) que corre `draft_tick` de los drafts activos y, cada 5 minutos, `draft_invite_new()`.
- Su inversa, `173_..._inversa.sql`, y su prueba en `pruebas/`.

## 5. API

Rutas en `web/backend/src/routes/events-draft.ts`, con esquemas en `schemas/events-draft.ts` y pruebas:

| Ruta | Quién | Qué hace |
|---|---|---|
| `GET /api/v1/events/{id}/draft` | Todos | Estado completo: configuración, cierre, cuántos anotados, turno, reloj, capitanes, bombos y elecciones. Con sesión, también la invitación propia. Con ETag. Corre `draft_tick()` |
| `GET /api/v1/events/{id}/draft/entries` | Todos | Los anotados (y, para el organizador, los invitados que no respondieron), con paginación, filtros y orden (regla de los listados) |
| `POST /api/v1/events/{id}/draft/signup` | Jugador del ranking | Anotarse o bajarse, hasta el cierre |
| `PUT /api/v1/events/{id}/draft` | Organizador o admin | Configurar (en `preparando`; el cierre también en `inscripcion` y `sin_cupo`) |
| `GET /api/v1/events/{id}/draft/preview` | Organizador, moderador o admin | Vista previa de N, capitanes y bombos |
| `POST /api/v1/events/{id}/draft/close-signup` | Organizador o admin | Cerrar la inscripción antes de hora |
| `PUT /api/v1/events/{id}/draft/placements/{player_id}` y `DELETE` | Organizador o admin | Mover a un anotado a otra categoría (`captain`, `pot1`, `pot2` o `free`), o devolverlo a la del puntaje. `409` si la categoría está llena de fijados a mano |
| `POST /api/v1/events/{id}/draft/captains` | Organizador o admin | Invitar a los capitanes |
| `POST /api/v1/events/{id}/draft/captain-answer` | Capitán invitado | Aceptar o rechazar |
| `POST /api/v1/events/{id}/draft/start`, `/pause`, `/resume`, `/close` | Organizador o admin | Manejar el draft |
| `POST /api/v1/events/{id}/draft/picks` | Capitán en su turno | Elegir |
| `POST /api/v1/events/{id}/draft/sub-picks` | Capitán con lugar, en la fase de suplentes | Elegir un suplente (el primero que llega se lo queda; `409` si ya lo eligió otro) |
| `POST /api/v1/events/{id}/draft/subs` | Organizador o admin | Sumar un libre a un equipo sin suplente |
| `POST /api/v1/teams/{id}/name-reports` | Cualquiera con sesión | Reportar el nombre de un equipo |
| `GET /api/v1/admin/team-name-reports` y `POST .../{id}/resolve` | Moderador o admin | Lista (paginada, con filtros y orden) y resolver |

El cambio de nombre del capitán usa la ruta de hoy (`PATCH` del equipo) con la regla nueva.

## 6. Web

- **Crear torneo** (Administración › Torneos, el formulario de hoy): campo **Cómo se arman los equipos**. Con *Draft de capitanes* aparecen el **cierre de la inscripción**, el máximo de equipos, el modo (**En vivo**, marcado, o **Por turnos**), el reloj del turno, el plazo de los capitanes, `pot_size` y suplentes por equipo, con los valores de relámpago propuestos. El resumen de la derecha explica cómo va a ser.
- **Pestaña Inscripción** en la página del torneo, mientras está abierta:
  - Para todos: cuánto falta para el cierre, cuántos se anotaron, cuántos equipos salen hoy y la lista de anotados.
  - Para un jugador del ranking: **Juego** o **No juego** (y **Me bajo**, si ya se anotó).
  - Para alguien que no está en el ranking: cuántos mixes le faltan.
  - Para el organizador: la vista previa de capitanes y bombos, **Cerrar ahora** y **Alargar**.
- **Vista previa** (en la pestaña Inscripción mientras está abierta, y en Configuración en `armado`): cuatro listas con puesto, puntaje, ELO, rating y mixes: **capitanes** (en el orden en que van a elegir), **intermedios** (bombo 1), **malos** (bombo 2) y **libres** (los que pueden ser suplentes), con cuántos suplentes alcanzan por equipo. Cada jugador tiene **Mover a** (capitán, intermedios, malos o libres), y cada lista, **Agregar** (un buscador entre los anotados). Los movidos a mano llevan "A mano", de qué categoría venían y **Volver al del puntaje**. Antes de confirmar, se ve quién baja o sube por el cambio.
- **Pestaña Draft:**
  - Arriba: el turno actual, el capitán que elige y el reloj (segundos en vivo, horas y minutos por turnos).
  - Las N columnas de los equipos, con el capitán y los lugares por llenar.
  - Los bombos con los jugadores libres, su puntaje, ELO, rating y nivel. Al capitán en su turno solo le deja elegir del bombo de la ronda.
  - El orden de los turnos que faltan.
  - En la fase de suplentes: la lista de libres con **Elegir** para cada capitán que tiene lugar, el plazo y qué equipos ya completaron. Sin turnos.
  - Para el organizador: iniciar, pausar, reanudar, cerrar la fase de suplentes, cerrar el draft y sumar un libre a un equipo.
  - Una vista sin controles para el stream (OBS).
  - Para el capitán: **Cambiar nombre** de su equipo.
- **Equipos del torneo:** cada equipo con su nombre, capitán e integrantes, y **Reportar nombre** (en los equipos oficiales, también en su página).
- **Administración › Equipos › Moderar equipos:** filtros **De draft** y **Nombre reportado**, y en el detalle, los reportes con **Descartar** o **Cambiar nombre**.
- **Campana:** la invitación y el aviso de capitán con sus botones; los de "te toca elegir", "te eligió" y "entras de suplente" llevan a la página del torneo.

## 7. Manual, términos y changelog

- **Manual:**
  - `organizador/torneo-con-draft.md` (nueva): crear, el cierre de la inscripción y el máximo de equipos, la vista previa y los cambios de categoría a mano, los dos modos, manejar el draft, la fase de suplentes, cerrarlo y sumar un libre el día del torneo. `organizador/crear-torneo.md` la nombra.
  - `capitan/elegir-en-el-draft.md` (nueva): aceptar ser capitán, los turnos en vivo y por turnos, la fase de suplentes (el primero que elige se lo queda) y el nombre del equipo.
  - `jugador/torneos-con-draft.md` (nueva): la invitación, anotarse o bajarse hasta el cierre, cómo se eligen los capitanes y los bombos, el aviso al ser elegido y la fase de suplentes.
  - `jugador/equipo.md`: reportar el nombre de un equipo.
  - `moderador/moderar-equipos.md`: los equipos de draft y los reportes de nombre.
- **Términos y privacidad:** se revisan al implementar. Lo que se espera:
  - **Términos:** estar en el ranking te da la invitación; anotarte es un compromiso de jugar. Hasta el cierre te puedes bajar; después, se lo avisas al organizador. Reportar el nombre de un equipo y qué pasa con un nombre ofensivo.
  - **Privacidad:** la lista de anotados, el puntaje de cada uno y su bombo son públicos en la página del torneo. Se calculan con datos que ya son públicos (ELO y rating). Quién no aceptó no se publica. Los reportes de nombre guardan quién reportó; el equipo reportado no lo ve.
- **Changelog:** `CHANGELOG_DISCORD.txt` con la próxima versión de CMLeague.

## 8. Requisitos antes de empezar

- Que Daniel y Kyan aprueben este plan.
- La copia local de producción al día, para probar el `173` con datos reales del ranking.
- Ver cuántos jugadores hay hoy en el ranking de la temporada activa, para elegir valores por defecto razonables del máximo de equipos y de `pot_size`.

## 9. Orden de implementación

1. Replanteo `173` (tablas, funciones, `teams.kind`, `events.team_source`, nombre único, reportes de nombre y notificaciones), su inversa y su prueba. Probarlos sobre la copia local con `rollback`.
2. Timer del VPS (`deploy/vps/`) para `draft_tick` e invitar a los nuevos del ranking.
3. API: rutas, esquemas y pruebas, también las del cierre (con y sin cupo), los nuevos del ranking y los turnos vencidos (en vivo y por turnos).
4. Web: crear torneo con draft, pestaña Inscripción, vista previa y cambios de categoría a mano, pestaña Draft, vista para el stream, cambiar y reportar el nombre, Moderar equipos, avisos en la campana, y sus pruebas.
5. Prueba de punta a punta en local con cuentas de prueba, en los dos modos: invitación, un jugador que entra al ranking con la inscripción abierta, uno que se baja, el cierre, un capitán cambiado a mano, un jugador movido del bombo 2 al 1 (y el que baja), una categoría llena de fijados (rechazada), un capitán que rechaza, un turno vencido, dos capitanes que eligen al mismo suplente a la vez, una fase de suplentes que vence, un libre sumado por el organizador, un cambio de nombre repetido (rechazado), un reporte de nombre y el cierre con el fixture.
6. Manual, términos y privacidad, y changelog.
7. `DOCUMENTACION.md`, `GUIA_IMPLEMENTACION.md`, la fila del README y `docs/PENDIENTES.md`.
8. Commit en `main` cuando lo pida Daniel. Desplegar base, API, web y timer juntos, probando antes el `173` contra producción con `rollback`.
