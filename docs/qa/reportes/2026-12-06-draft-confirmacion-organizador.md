# QA organizador: confirmación del torneo con draft (2026-12-06)

Cuenta: `nedvěd` (organizer, `c349c55d-…`), con `daniloev` (admin) para crear el draft de prueba. Recorrido: crear un draft por la API (siete variantes) y el formulario, cambiar `team_source` por la API y por la base, todas las acciones del draft y del torneo contra un draft ajeno y contra un id que no existe, anotarse para jugar, el organizador anotado como gestor (simulado con `begin`/`rollback`), un torneo normal propio (crear, editar, sorteo, siembra y fixture sin equipos), la página de un equipo de draft, "Flujo automático" y "Torneo RELAMAPAGO" mirados como organizador ajeno, el formulario de crear en celular (390 px) y tema oscuro, y `organizador/crear-torneo.md`.

Torneos usados (borrados al terminar):
- **QA org draft conf** (`995ee7e1-9243-405c-a9b5-fcb54fee8afa`): lo creó el admin. Draft en vivo, eliminación directa, máximo 2. El organizador se anotó y después se bajó.
- **QA org normal conf** (`5a523458-da5b-43a9-98f8-6a5598dd30b4`): lo creó el organizador. Eliminación directa, cupo 8, pendiente de aprobación.

**Lo que no se pudo probar:**
- **Un draft completo con equipos** (capitanes, elecciones, suplentes, historial): pide 10 o más anotados con sesiones de jugadores, y la tanda era de confirmación. Los hallazgos 5, 8, 9 y 10 se confirmaron leyendo la API, la base y la web; el 11, mirando el tablero de "Torneo RELAMAPAGO" (sin tocarlo).
- **Inscripción y siembra con equipos:** el torneo normal propio queda pendiente de aprobación y para inscribir equipos habría que usar equipos reales. Se probó con 0 equipos (los rechazos son claros).

## Confirmación de la tanda anterior

| # | Hallazgo (2026-12-05) | Estado | Cómo se comprobó |
|---|---|---|---|
| 1 | Un admin podía pasar a draft el torneo de un organizador y el organizador quedaba como gestor | **Arreglado** | `PATCH {"team_source":"draft"}` da 400 "No hay nada para actualizar" (como admin y como organizador); `PUT /draft` sobre un torneo normal da 409 "Este torneo no arma los equipos con draft"; un `update events set team_source='draft'` directo en la base (con `rollback`) da "Cómo se arman los equipos se elige al crear el torneo: después no se cambia". Ver el hallazgo nuevo 3 |
| 2 | El organizador anotado en su propio draft seguía gestionando el torneo | **Arreglado** | Con `begin`/`rollback`, el QA draft con `organizer_id` = el organizador y él anotado: `can_manage_event = f` y `draft_manager = f`; con la inscripción en `declined`, los dos dan `t`. Por la web ya no se llega a este caso (no crea drafts ni convierte torneos) |
| 3 | El plantel de un equipo de draft salía vacío, con cupo "0/10" y `kind: official` | **Arreglado a medias** | `GET /teams/{id}` dice `kind: "draft"` y `/members` trae los 6 jugadores ("Equipo juanma^.^" de Flujo automático); la página muestra activos y suplente. Sigue el cupo "6/10" y `members: 0` en `GET /teams/{id}`: hallazgo nuevo 1 (`c06-equipo-draft.png`) |
| 4 | Borrar un draft dejaba equipos de draft huérfanos | **Arreglado** | `select count(*) from teams where kind='draft' and draft_event_id is null` → 0 (los 16 de la tanda anterior ya no están), también después de borrar el QA draft |
| 5 | El turno vencido decía "se eligió al azar" sin elegir | **Arreglado** (por código) | `POST /draft/picks` corre `draft_tick` antes y solo responde el 409 si eligió (`events-draft.ts:310`) |
| 6 | "6 equipos de 8" en un draft convertido | **Arreglado** (ya no se llega) | No se puede convertir un torneo a draft (1). El Resumen de un draft creado por el admin dice "Draft: 1 anotado" y no muestra un cupo (`c03-draft-publico.png`) |
| 7 | Endpoints del draft sobre un torneo normal con mensajes que no lo decían | **Arreglado** | `GET /draft`, `preview`, `signup`, `close-signup`, `extend` y `PUT /draft` responden 409 "Este torneo no arma los equipos con draft" |
| 8 | "Equipo X eligió a Y (lo sumó la organización)" | **Arreglado** (por código) | `DraftTab.tsx:1701` dice "La organización sumó a…" |
| 9 | `match_start` con un servidor que no existe decía "ya no está libre" | **Arreglado** (por código) | `match_start` en la base tiene `'No existe ese servidor'` (`175_arreglos_qa.sql:261`) |
| 10 | "1 suplentes" | **Arreglado** (por código) | `175_arreglos_qa.sql:617`: "1 suplente" en singular |
| 11 | Tarjetas del bombo con el puntaje en 5 o 6 renglones | **Arreglado** | En el tablero de "Torneo RELAMAPAGO", el elegido muestra el puntaje en una línea y "En Equipo X" debajo (`c30-relampago-tablero.png`) |
| 12 | Números de sufijo sin orden visible en los nombres por defecto | **No se cambió (decisión)** | "No se cambió" de la documentación: es para no repetir nombres y lo explica el manual del jugador. Sigue viéndose "Equipo bant1 8", "Equipo musul 2" |
| 13 | El manual del organizador casi no nombraba el draft | **Arreglado** | `crear-torneo.md`: lo crea solo un admin, la forma de armar los equipos no se cambia después, anotado no gestiona y después del draft todo es como siempre. Coincide con lo que hace la web y la API |

## Reglas del organizador con el draft (todas bien)

- **No crea un draft:** el formulario no muestra "Cómo se arman los equipos" ni dice "draft" (`c01-crear.png`). La API: `POST` con draft, repetido, con `testing` y con `swiss` → 403 "Por ahora solo un admin crea torneos con draft de capitanes"; `draft` sin `team_source` o al revés → 400; histórico con draft → 400 "Un torneo histórico no se arma con draft".
- **No gestiona un draft ajeno:** Administración dice "No gestionas este torneo." (`c02-draft-ajeno-admin.png`). 403 "Solo quien gestiona el torneo" en `preview`, `PUT /draft`, `extend`, `close-signup`, `captains`, `start`, `pause`, `resume`, `close`, `subs` y `placements`; 403 en `PATCH`, `DELETE`, `draw`, `generate` y `cancel`. `GET /draft` le da `manager: false` e `invitees: null`.
- **Se anota para jugar:** `POST /draft/signup {"play":true}` → `accepted` (dos veces, idempotente); la pestaña Draft dice "Estás anotado" con "Me bajo" y lo lista en Anotados. Bajarse (`play:false`) → `declined`.
- **Torneo normal propio:** se crea pendiente de aprobación, el aviso es claro, edita (`PATCH` 204), y sorteo y fixture con 0 equipos responden "Hacen falta al menos 2 equipos inscritos". El resumen de pasos dice "Hacen falta al menos 2 equipos y hay 0: faltan 2" (`c05-normal-propio.png`).
- **Celular y tema oscuro:** el formulario no desborda (ancho 390 de 390), se lee bien en oscuro y cada campo tiene su "i" (25 InfoTips de campo, de Tipo de torneo a Por puesto) (`c20`…`c27-cel-oscuro.png`, `c11-crear-oscuro.png`).
- Sin errores de consola ni 4xx/5xx de la API en las tres corridas.

## Hallazgos nuevos

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|
| 1 | bajo | Página de un equipo de draft (`/teams/{id}`) y `GET /teams/{id}` | El plantel ya sale, pero el encabezado del Roster dice **"6/10"**, el cupo de un equipo oficial que el draft no tiene, y `GET /teams/{id}` responde `members: 0` (sale de `teams.members`, que no cuenta a los elegidos). En la misma página, "Torneos jugados 0" con "Flujo automático" en "Torneos en los que participó" | Abrir `/teams/<equipo de Flujo automático>` | "6" sin cupo y `members: 6` | `c06-equipo-draft.png`; `GET /teams/{id}` → `members: 0, max_members: null` y `/members` → `total: 6` (dos veces) |
| 2 | bajo | Endpoints del draft con un id que no existe | Responden 403 "Solo quien gestiona el torneo" en vez de 404 | `GET /events/00000000-0000-0000-0000-000000000000/draft/preview` y `POST …/draft/close-signup` como organizador | 404 "No existe ese torneo", como el resto de las rutas del torneo | Respuestas de la API (dos veces) |
| 3 | bajo | `PATCH /events/{id}` con `team_source` | La API lo ignora sin decirlo: solo, responde 400 "No hay nada para actualizar"; con otro campo (`rules`), 204 y `team_source` queda igual. Quien lo intenta no se entera de que no se cambia | `PATCH {"team_source":"draft","rules":"QA reglas"}` sobre un torneo propio | 400 "Cómo se arman los equipos se elige al crear el torneo", como dice la base | Respuesta 204 y `GET` con `team_source: signup` (dos veces) |
| 4 | bajo | OpenAPI de `EventCreate.team_source` | Dice "No se cambia con la inscripción abierta (replanteo 173)", pero desde la 175 no se cambia nunca | Leer la OpenAPI | "No se cambia después de crear el torneo" | `web/backend/src/schemas/events.ts:250` |
| 5 | bajo | Crear torneo, texto de arriba | "Formato primero: a la derecha, el resumen de cómo se va a jugar", pero el Formato está después del tipo y de los datos, y en el celular el resumen va debajo. El manual dice lo mismo ("Elige el **formato** primero. A la derecha ves el resumen") | Abrir `/admin/events/new` en escritorio y en 390 px | Un texto que siga el orden real ("Al elegir el formato ves el resumen de cómo se va a jugar") | `c01-crear.png`, `c20-cel-oscuro.png`; `docs/manual/organizador/crear-torneo.md` |

Sin hallazgos altos ni medios.

## Lo que quedó creado

- **Nada.** Los dos torneos QA se borraron (`select … where name ilike 'QA org%'` → 0) y no quedaron equipos de draft huérfanos. El organizador se bajó del draft antes de borrarlo.
- Las pruebas temporales, sus resultados y las sesiones se borraron. Quedan las capturas `web/frontend/e2e/qa/capturas/organizer/c*.png` (git las ignora).

## Ideas (no son bugs)

- En Administración, "No gestionas este torneo." podría decir por qué en un draft ("Los torneos con draft los gestiona un admin").
