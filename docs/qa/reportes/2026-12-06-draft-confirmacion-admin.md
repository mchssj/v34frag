# QA admin: confirmación del torneo con draft (2026-12-06)

Cuenta: `daniloev` (admin). Para los demás: sesiones de `bant1`, `musul`, `tetr1c`, `nachyz` (capitanes), `Venom` (capitán baneado), `Lukas`, `tam`, `Lukzz` y `simular.sh` (anotar y aceptar en bloque, solo sobre mis torneos).

Recorrido:

- **A "QA draft confirmación"** (en vivo, 4 equipos, creado en la web con doble clic): 23 anotados (2 con su sesión, 21 con `simular.sh`), **Cerrar ahora** con confirmación, mover a `nachyz` a Capitanes (dos veces), **Enviar invitaciones** con confirmación, capitán baneado, aceptar, **Empezar** con doble clic, elegir, baneado en el tablero, turnos vencidos (`turn_ends_at` de A y `draft_tick('<A>')`), fase de suplentes, **Cerrar la fase de suplentes** con confirmación, **Sumar un libre**, renombrar con tildes, siembra, Mi equipo, borrar desde la web.
- **B "QA draft B turnos"** (por turnos, 2 equipos, creado por la API en testing): hora del draft, **Publicar**, cierre sin cupo, alargar, empezar, **Elegir** con doble clic en celular y tema oscuro, cancelar con el draft eligiendo, borrar.
- Baneos con motivo "QA prueba" a `Venom` y a `nachinn`, anotados en A. Los dos están levantados.

Lo que no se pudo probar y por qué:

- Todos los jugadores del ranking están anotados también en "Torneo RELAMAPAGO" (eligiendo). `Venom` ya estaba elegido ahí, así que su baneo no le cambiaba nada. `nachinn` no: estuvo baneado unos 5 minutos (21:46 a 21:51 UTC) y en ese rato habría salido como baneado en ese tablero. No toqué ese torneo ni corrí `draft_tick(null)`.
- La página del torneo sin sesión: `/events/{id}` manda al login. La marca "A mano" la miré como jugador (`Lukas`) y en `GET /draft` sin sesión.
- Siembra con nombres largos: con 4 equipos los nombres entran enteros, así que no pude comprobar el nombre completo al pasar el mouse.

## Confirmación de mis hallazgos del 2026-12-05

| # | Antes | Estado | Qué vi |
|---|---|---|---|
| 1 | Administración › Equipos da 403 | **Arreglado** | `GET /admin/teams`, `?filter=reported` y `?filter=draft`: 200 como admin y como moderador |
| 2 | Borrar deja equipos de draft huérfanos | **Arreglado** | Al borrar A (desde la web) y B (por la API) se fueron sus 6 equipos. Quedan 0 equipos de draft sin torneo en la base |
| 3 | Doble clic en Crear torneo crea dos | **Arreglado** | Un solo `POST /events` |
| 4 | El tope de los números se aplica en cada tecla | **Arreglado** | Escribir "10" deja 10 y "45" deja 45 |
| 5 | Cancelar con el draft en curso no avisa ni lo cierra | **Arreglado** | B cancelado eligiendo: el draft pasa a `closed`, llegan 12 `event_cancelled` (los 12 anotados), no queda ningún aviso abierto, y pausar, reanudar y elegir dan 409. Pero el texto de la pestaña es falso (ver N3) |
| 6 | El capitán fijado a mano no lleva "A mano" en público | **Sigue** | `captains[].manual` llega `true` (nachyz), pero el tablero solo pinta "A mano" en la vista previa (`DraftTab.tsx:1099`). Como `Lukas` (jugador): 0 "A mano", en escritorio y en celular. El manual (`admin/torneos-con-draft.md:42`) y la privacidad dicen que sí se ve |
| 7 | "Draft en vivo" en un draft por turnos | **Arreglado** | B por turnos: "Eligiendo equipos" (`c35`) |
| 8 | `team_source` se cambia con PATCH | **Arreglado** | Solo `{"team_source":"signup"}` da 400 "No hay nada para actualizar". Con otro campo da 204 y lo ignora sin avisar. El torneo sigue `draft` |
| 9 | Acciones sin confirmación | **Arreglado a medias** | Cerrar ahora, Enviar invitaciones y Cerrar la fase de suplentes piden confirmación y dicen qué pasa. **Publicar** confirma, pero no dice que en un draft manda la invitación a todo el ranking (61 avisos en B): "Lo empiezan a ver todos… y se anuncia como torneo nuevo" |
| 10 | El doble clic da un error falso | **Arreglado** | Doble clic en Cerrar ahora, Enviar, Empezar y Elegir: una sola petición, sin 409 ni toasts de error |
| 11 | El diálogo de borrar no nombra el draft | **Arreglado** | "Se borra con su draft (anotados, capitanes y elecciones), sus equipos de draft…"; cancelar: "Si el draft está en curso, se cierra y les avisamos a los anotados" |
| 12 | "Cerró" con la fecha futura y "salen ningún equipos" | **Arreglado** | Sin cupo: "Cerró: Sin cupo" y "Cerró con 7 anotados: hacen falta al menos 10…". Cerrar ahora: "Cerró dom, 6 dic, 16:37" (la hora real) |
| 13 | `short` con dos nombres | **Arreglado** | "Faltan anotados" en Administración y en público |
| 14 | Nombres cortados en la siembra | **No lo pude comprobar del todo** | Con 4 equipos los nombres entran enteros (`c25`) |
| 15 | Renombrar quita las tildes | **No era un bug** | Con UTF-8, "Equipo nedvěd QA" se guarda tal cual. Lo de antes era la consola de Git Bash: este turno me volvió a pasar con "confirmación" y lo corregí |
| 16 | La hora del draft acepta el pasado y no se quita | **Arreglado** (API) | 2020 → 409 "tiene que ser en el futuro"; `null` la quita |
| 17 | BO1 en el manual y BO3 en el formulario | **Arreglado** | El manual dice "BO3 en todas las rondas" |
| 18 | Manual: "lo gestiona quien lo creó" y "Sumar" | **Arreglado** | El manual dice "Sumar un libre" y ya no dice "quien lo creó" |
| 19 | Mixes cortado en el celular y Mover cortado a 1280 | **Arreglado a medias** | Las tablas se desplazan de costado. A 1280, en Capitanes se ve **Mover**, pero en Intermedios, Malos y Libres quedan fuera de la vista Mover, Rating y parte de Punt. (hay que desplazar cada tabla) (`c05`, `c32`) |
| 20 | "0 equipos inscritos" con anotados | **Arreglado** | "23 anotados al draft" |
| 21 | Configuración no sigue al estado | **Arreglado a medias** | Los campos que ya no se cambian quedan grises, pero "Cierre de la inscripción" muestra el 20/12 configurado aunque cerró el 06/12 (`c05`, `c11`) |
| 22 | "1 suplentes", "de Capitanes a Capitanes", DELETE 204 | **Arreglado** (lo que se decidió) | "El equipo ya tiene 1 suplente"; fijar dos veces deja una sola fila en el registro. Lo del DELETE se dejó a propósito |
| 23 | Después de borrar se vuelve a pedir el torneo | **Arreglado a medias** (visto una vez) | Ya no pide `/events/{id}` ni `/draft`, pero sí `GET /events/{id}/veto-turn` → 404 en la consola, en `/admin/events` |
| 24 | `turn` 37 de 36 | **Arreglado** | `GET /draft`: 16 de 16 en `subs` y en `closed` |
| 25 | Invitaciones vencidas de "Prueba 175" en la campana | **No se cambió** (decisión) | Siguen sin `resolution` y con botones (torneos de prueba en `preparing`) |

## Novedades

- **Mi equipo / `GET /me/draft-teams`:** funciona. Pagina (`per`, `page`), filtra (`current`) y ordena (`created_at`), y valida `per=0` y `sort=foo` con 400. `my_role` es `leader`, `player` o `sub` según corresponda (nachyz, Lukas y tam). Mi equipo muestra **Tu equipo de draft** con **Ver equipo** y **Ver el draft**: arriba del equipo oficial o adentro de "Aún no tienes equipo". El equipo de draft muestra su plantel ("Roster 5/10") y el torneo.
- **Baneados en el tablero:** "Baneado: no se elige" sin botón en el bombo (`c16`) y en Libres (`c20`); "Baneado: no se suma" sin botón en **Sumar un libre** (`c22`). La API rechaza `picks`, `sub-picks` y `subs` con 409 "Ese jugador está baneado: elige a otro" (dos veces cada una). Un capitán baneado no acepta (403). La vista previa lo marca: "Baneado: no acepta ser capitán ni se elige".

## Hallazgos nuevos

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|
| N1 | medio | Turno vencido (`draft_tick`) | **El reloj elige al baneado** si es el único que queda en el bombo. A `nachyz` le tocó el turno 8 (bombo 1) con solo `Venom` (baneado) sin elegir: no tenía a quién elegir (sin botones; la API rechaza al baneado y a los del bombo 2) y, al vencer, el reloj eligió a `Venom` (`auto`). El baneado quedó en el equipo, sin marca en la tarjeta, y se inscribió al cerrar | Banear a un jugador del bombo y dejar que se elijan todos los demás de ese bombo; vencer el turno | Lo que decida Daniel: saltear el turno, dejarlo libre o elegir de otro bombo. Hoy contradice "un baneado no puede… ser elegido" (manual del admin, línea 25) y "el turno vencido elige al azar entre los no baneados" (DOCUMENTACION) | `175_arreglos_qa.sql:556` (`order by draft_banned(p.player_id), random()`: prefiere a los no baneados pero cae en el baneado); historial "Turno 8 · Equipo nachyz eligió a Venom (al azar, por el reloj)" (`c17-subs-admin.png`) |
| N2 | medio | Pestaña Draft del capitán baneado | Un capitán invitado con un baneo vigente ve **"Eres capitán"** con **Aceptar**. Al tocarlo, la API responde 403 "Estás baneado: no puedes aceptar ser capitán mientras dure el baneo. Si no llegas, recházalo". El estado ya trae `me.banned: true` | Banear a un capitán invitado y entrar como él | Explicar el baneo y no mostrar Aceptar (o mostrarlo apagado). "Si no llegas, recházalo" tampoco se entiende | `c08-venom-capitan-baneado.png`, `c10-venom-acepta.png`; dos veces (API y web) |
| N3 | medio | Pestaña Draft de un torneo cancelado | Con el torneo cancelado mientras se elegía, dice **"Draft cerrado. Los equipos quedaron inscritos y el torneo sigue como cualquier otro."** Es falso: el torneo está cancelado y tiene 0 equipos inscritos | Cancelar un torneo con el draft eligiendo y abrir la pestaña Draft | "Torneo cancelado: el draft se cerró sin terminar" | `c39-B-cancelado.png`; `DraftTab.tsx:1434-1437` no mira si el torneo está cancelado |
| N4 | bajo | Vista previa | El admin puede **fijar como capitán a un baneado**. La API lo acepta (204), lo invita y le llega el aviso de capitán, aunque después no puede aceptar | `PUT /draft/placements/{baneado}` `{"category":"captain"}` con los capitanes ya invitados | Rechazarlo, o al menos avisar en el menú Mover | Respuesta 204 y `event_draft_captains` con Venom `invited` |
| N5 | bajo | Mover a Capitanes | Con 3 capitanes aceptados y 1 fijado a mano, el error dice "Esa categoría ya tiene sus 4 lugares **fijados a mano**". Tres de esos cuatro no los fijó nadie a mano: aceptaron | Fijar a un quinto como capitán | "Los 4 lugares de capitán están ocupados (aceptados o fijados a mano)" | 409 de `PUT /placements` |
| N6 | medio | Vista previa en el celular (390 px) | El texto de **Vista previa** queda en una columna de una palabra por renglón ("Foto / del / cierre: / 23 / anotados…"), porque el botón **Enviar invitaciones a los capitanes** no baja de renglón | Pestaña Draft de Administración en `built`, a 390 px | Que el botón baje debajo del texto | `c06-built-movil-oscuro.png`; `DraftTab.tsx:917-919` (`flex-wrap` con `min-w-0 flex-1`: el texto se achica en vez de saltar) |
| N7 | bajo | Mi equipo en el celular | En **Tu equipo de draft**, a 390 px el nombre del equipo y del torneo quedan en "E…" o "Equip…" porque los dos botones ocupan la fila. No se distingue cuál es cuál. Con 10 equipos (`bant1`), la tarjeta llena la pantalla antes que el equipo oficial | `/myteam` como `nachyz` y como `bant1`, a 390 px | Los botones debajo del nombre en el celular | `c13-myteam-movil-oscuro-nachyz.png`, `c13-myteam-movil-oscuro-bant1.png` |
| N8 | bajo | Encabezado de Administración | Durante todo el draft (`built`, capitanes, eligiendo, suplentes) la etiqueta dice **"Inscripciones"**, mientras la página pública dice "Esperando a los capitanes", "Eligiendo equipos" o "Eligiendo suplentes" | Mirar el encabezado de Administración en cada estado | El mismo estado que en público | `c05`, `c11`, `c17b`, `c25` |
| N9 | bajo | Encabezado público (visto una vez) | A los 3,5 s de reanudar, el encabezado seguía en "Draft en pausa" mientras el cartel mostraba "Te toca elegir" con el reloj corriendo | Pausar, abrir la página como capitán y reanudar | Que el encabezado siga al estado del draft | `c16-tablero-nachyz.png` |
| N10 | bajo | `GET /admin/teams` y `GET /teams/{id}` | Un equipo de draft con el draft cerrado dice `members: 0` y `players: 0`, aunque `/teams/{id}/members` trae a los 5 (o 10) | "Los Pibes del Draft" y todos los de `?filter=draft` | Contar el plantel de draft como la página del equipo | Respuestas de la API |
| N11 | bajo | Tablero sin cupo (público) | Con la inscripción cerrada sin cupo sigue la tarjeta "Equipos si cerrara ahora: —" | Draft en `short` | "Equipos: —" | `c33-B-short-publico.png` |
| N12 | bajo | Tarjeta del equipo | El elegido baneado (`Venom`, por N1) no lleva ninguna marca en la tarjeta del equipo, ni en Administración ni en público | — | Marcarlo como en el bombo | `c17-subs-admin.png`, `c20` |

## Lo que funcionó bien

Crear un draft desde la web; cerrar, mover y fijar (también fijar dos veces); invitar y retirar capitanes al mover (a `Sobala` le llegaron dos invitaciones, las dos canceladas a tiempo); aceptar; empezar; elegir con doble clic; el reloj por turnos; los turnos vencidos al azar; la fase de suplentes (con alargar `subs_ends_at`); "Tu equipo ya tiene todos sus suplentes"; cerrar e inscribir los 4 equipos; el plantel del equipo de draft; la siembra; el tema oscuro y el celular del tablero del capitán (`c20`, `c35`); borrar con la frase escrita.

## Lo que quedó creado

- Torneos `ba05511f-9815-4d2c-94b1-3809838e235a` (A) y `33c831e0-ff51-495a-845d-5a1431381279` (B): **borrados**, con sus 6 equipos de draft.
- Baneos `43f694be-292d-4d35-a00c-a3dd7458a163` (Venom) y `7f7f51f3-4bd8-4d10-9130-9798cdcd5d3e` (nachinn): **levantados** ("QA prueba terminada"). Quedan en el historial de baneos de los dos.
- **Quedan, porque el producto los guarda a propósito al borrar:** 33 avisos `event_cancelled` de "QA draft confirmación" y "QA draft B turnos" en las campanas de los anotados (cuentas de la copia local).
- El nombre de A quedó "QA draft confirmaci�n" unos minutos por un PATCH desde Git Bash. Lo corregí antes de borrarlo.
- Las capturas `c01` a `c40` están en `web/frontend/e2e/qa/capturas/admin/` (ignorada por git). Las pruebas temporales, `test-results/qa-admin` y los tokens están borrados.

## Ideas (no son bugs)

- N1 pide una regla: qué pasa con el turno cuando el bombo solo tiene baneados. Saltearlo sería lo más simple.
- Un PATCH con `team_source` podría responder 400 en vez de ignorarlo.
