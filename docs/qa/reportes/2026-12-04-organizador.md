# QA organizador (2026-12-04)

Cuenta: `nedvěd` (la primera con rol `organizer`). Para el "organizador ajeno" usé `Venom`, el otro organizador, solo sobre torneos `QA` que creé con su cuenta.

Recorrido:
- Administración: secciones, por URL y por la API.
- Crear torneo: normal, histórico y con draft (este último rechazado como corresponde), con las combinaciones de formato y cupo.
- Un histórico de punta a punta: equipos históricos, sorteo, fixture, W.O., resultado a mano, final, terminado y "Premios para elegir".
- Torneos ajenos (`QA` de Venom, un id que no existe, "Flujo automático"), en la web y en la API.
- La ayuda del rol, en celular (390 px) y con tema oscuro.

Lo que no se pudo probar y por qué:
- **Iniciar partida, la espera, jugar con 4 y el W.O. desde la página de la partida en un torneo normal.** Hacen falta equipos oficiales inscritos y un servidor libre. Inscribir equipos reales en un torneo QA toca datos de otros jugadores y les manda avisos, y reservar un servidor ocupa uno de verdad: el protocolo no lo permite. En la copia local, `GET /servers/free?kind=official` devuelve 0. Solo probé que la API rechaza iniciar en un histórico, en una partida que no existe y en una de un torneo ajeno.
- **Aprobación y rechazo, y "Volver a enviar".** Los hace un moderador o un admin: quedan para esos QA.
- **Vincular un mix.** No hay mixes candidatos para equipos históricos QA.

Las API en `:8787` y la web en `:5173` respondieron todo el tiempo.

Incidente del recorrido: el scratchpad lo comparten los QA en paralelo, y el token que guardé en `scratchpad/tok` lo pisó el de `qa-admin` (`daniloev`). Por eso cuatro históricos QA se crearon como admin (nacieron aprobados y con otro organizador). Al principio parecía un bug, pero no lo es. Los borré con la sesión de admin; el resto del recorrido lo hice con un archivo propio. Para la próxima, conviene que cada QA use una subcarpeta propia del scratchpad.

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|
| 1 | medio | Crear torneo (web y API): cupo del suizo y de grupos | La web y la API aceptan un cupo con el que el formato no se puede armar. Un suizo de 8 con cupo 5 se crea, se llena con 5 y recién al generar dice "Este suizo necesita 8 equipos… hay 5". También se acepta grupos con 4 grupos y cupo 3, y grupos con 16 grupos que clasifican 8 (128 a playoffs). El formulario solo pone de pista "El suizo elegido necesita 24" y deja escribir otro número | `POST /events` `{"template":"swiss","config":{"size":8,"stages":1},"max_teams":5}` → 201. Inscribir 5 y `POST /generate` → 400. Dos veces (`QA c1` y `QA org hist suizo`) | Rechazar al crear (y en el formulario) un cupo que no calza con el formato | `EventForm.tsx` l. 215-233 (`problem` no mira el cupo); respuesta del `generate` |
| 2 | medio | Hoja de la partida (Partidas › Gestionar) | Después de **W.O. para…**, la hoja sigue diciendo "QO2 0 – 0 QO3", "Sin mapas cargados" y "Sin definir: la serie queda en curso". El W.O. sí se guardó: la llave avanzó y la fila salió de Pendientes. Parece que no pasó nada, y es fácil tocar de nuevo o tocar el otro W.O. | Histórico con fixture › Partidas › Gestionar › Fecha del W.O. › W.O. para QO2. Dos veces (cuartos y semifinal) | Que la hoja muestre "Se definió por W.O." y el estado terminado, o que se cierre | `e2e/qa/capturas/organizador/41-wo.png`, `50-wo2.png` |
| 3 | medio | Hoja de la partida: **W.O. para…** y **Anular resultado** | Se aplican con un solo toque, sin confirmar. El W.O. define la serie y avanza la llave, y Anular borra el resultado. Está al lado de botones de uso común | Leído en el código y visto en las pruebas del #2 | `ConfirmDialog`, como **Volver a la siembra** y **Quitar** | `MatchSheet.tsx` l. 720-765 |
| 4 | medio | `POST /events` con `team_source: "draft"` como organizador | Rechaza bien (403), pero dice "Solo un organizador o un admin crea torneos (un moderador, solo históricos)." a alguien que **es** organizador, y además contradice al manual (un moderador sí crea normales). La base da el motivo correcto ("Por ahora solo un admin crea torneos con draft de capitanes"); la ruta lo pisa con un texto fijo. El `PATCH` sí deja pasar el texto bueno | `POST /events` con draft como organizador. Dos veces | Mostrar el mensaje de la base. Corregir también la descripción de la ruta ("un moderador, solo históricos") | `web/backend/src/routes/events.ts`, handler de `create` (`r.error?.code === '42501'`) y `description` de `create` |
| 5 | medio | Página pública del torneo: reglas y textos por defecto | Un torneo sin reglamento muestra unas reglas del prototipo que contradicen el flujo actual: "Se juega en el servidor con `!match` y el código de la partida", "15 minutos de tolerancia… el admin puede dar la partida por perdida", "sin stand-ins". El manual dice que nadie escribe `!match`, que la espera es de 5 a 20 min, que el W.O. lo da el organizador y que se puede jugar con 4. Además, "Los grupos se sortean al cerrar las inscripciones" contradice "Generar el fixture" del manual | Crear un torneo sin reglamento y abrir su página pública | Reglas por defecto acordes al manual, o ninguna | `web/frontend/src/features/events/lib/model.ts` l. 390-405 (`DEFAULT_RULES`); captura `22-publica.png` |
| 6 | medio | Torneo recién creado (Administración) | Al crearlo, la página abre en **Siembra** con solo "Todavía no hay equipos inscritos.". Los pasos (Inscripciones › Siembra › Fixture…) y "Hacen falta al menos 2 equipos" están en **Resumen**, que no se ve. Quien no sabe nada no sabe qué sigue ni cómo llegan los equipos. Lo mismo en el celular | Crear torneo › Crear y enviar a aprobación | Abrir en Resumen mientras no haya inscritos, o que el vacío de Siembra explique cómo se inscriben | `AdminEventPages.tsx` l. ~148-158; `12-creado.png`, `26-movil.png` |
| 7 | medio (visto en el código, sin reproducir) | Iniciar partida en un torneo pendiente | `match_start` no mira `approval`: el organizador puede iniciar una partida de un torneo **sin aprobar** y ocupar un servidor real. Además, `event_register` deja que quien gestiona inscriba **cualquier** equipo oficial sin el capitán. Juntas, permiten reservar servidores para un torneo que nadie aprobó | No se reprodujo: tocaría equipos reales y un servidor | Que no se pueda iniciar (ni quizás inscribir equipos ajenos) mientras está pendiente | Funciones `match_start` y `event_register` en la base local |
| 8 | bajo | Resumen › **Volver a la siembra** | Sigue habilitado con partidas jugadas (el texto dice "Solo mientras no haya empezado ninguna partida"). La API responde 400 "Ya se jugaron partidas: el fixture no se puede reiniciar" | Histórico con 3 de 4 partidas › Resumen. `POST /reset` → 400. Dos veces | Deshabilitarlo cuando hay partidas jugadas | `ManageTabs.tsx` l. 177-186; `53-resumen.png` |
| 9 | bajo | Página pública › Información › **Cupo** | Sin cupo, muestra la cantidad de inscritos: "Cupo 0 equipos" en uno nuevo y "Cupo 5 equipos" en el histórico. Parece que el cupo es 0 | Torneo sin cupo › página pública | "Sin cupo" (o "5 inscritos") | `22-publica.png`, `71-terminado-publico.png` |
| 10 | bajo | Crear torneo: **Cierran las inscripciones** | Acepta una fecha pasada (web sin `min`, API 201): el torneo nace con las inscripciones cerradas | `POST /events` con `registration_closes_at` en 2020 → 201. Visto una vez | Rechazar o avisar | `QA c10` (borrado) |
| 11 | bajo | Manual `pines-y-premios.md` | Dice "en Torneo › **Resumen** aparece Premios para elegir". En Administración › Resumen no aparece: está en la página pública del torneo | Terminar un histórico y mirar las dos | Aclarar en el manual que es la página pública (o mostrarlo también en Administración) | `70-terminado.png`, `71-terminado-publico.png` |
| 12 | bajo | API: torneos ajenos pendientes | Responde distinto que con un id inexistente, y deja saber que existe. `POST /historic-teams` da 400 "solo en un torneo histórico" (frente a 404), `POST /resubmit` da 403 (frente a 404) y `GET /matches/{id}/booking` de una partida de un torneo oculto da 200 con datos, mientras `GET /matches/{id}` da 404 | Contra `QA Ajeno (Venom)` y su partida | 404 en todos | Respuestas de la API (sección 2 del recorrido) |
| 13 | bajo | Mensajes de la API | En voseo, con la web en tuteo: "No existe ese torneo o no lo gestionás.", "elegí otro o esperá", "Para rechazarlo escribí el motivo" | `PUT /events/{ajeno}/veto-turn`; `match_start`; `ReviewBody` | Tuteo | `schemas/events.ts` (`ReviewBody`), funciones de la base |
| 14 | bajo | InfoTip | En `EventForm` (formulario nuevo), **Preset** del formato no tiene la "i". La hoja de la partida (Horario, Servidor, Fecha del W.O., Mapa, Jugado el) tampoco. `PinsFields` ya figura como deuda en `PENDIENTES.md` | Abrir Crear torneo y una partida | "i" en cada campo | `10-nuevo.png`, `40-sheet-cuartos.png` |
| 15 | bajo | Torneo histórico | En Siembra, cada equipo dice "0/5" aunque un histórico no pide jugadores y tiene un nombre sin ficha cargado. En Partidas y en la hoja aparecen "Las partidas sin horario…" y **Horario y servidor**, cuando el manual dice que un histórico no tiene horarios | Histórico con fixture | Sin contador ni horarios en un histórico | Recorrido de Siembra y Partidas del histórico |
| 16 | bajo | `/help/admin/…` por URL como organizador | La página muestra solo "Ayuda", vacía (la API da 404), sin decir que no es de su rol | Ir a `/help/admin/anticheat` | Un vacío con explicación o volver a `/help` | Consola: `404 GET /api/v1/manual/admin/anticheat` |
| 17 | bajo | Encabezado en celular (390 px) | El buscador tapa la miga de pan ("Ad…") | Cualquier página de Administración a 390 px | Ocultar la miga o achicar el buscador | `26-movil.png`, `27-lista-movil.png` |
| 18 | bajo | Textos | El mismo estado se llama "Terminado" en Administración y "Finalizado" en la página pública. En la pública dice "Equipos inscriptos" y en el resto "inscritos". Los dos grupos de filtros de la lista empiezan con "Todos" y "Todas", sin rótulo | Torneo terminado; lista de torneos | Un solo nombre | `70-terminado.png`, `71-terminado-publico.png`, `03-events.png` |
| 19 | bajo | Consola | En cada carga de `/`: "Each child in a list should have a unique key prop… `HowItWorks`" | Entrar a la web | Sin errores de consola | Salida de `vigilar` en todas las corridas |
| 20 | bajo | `POST /matches/{id}/start` con un id que no existe | 400 `BUSINESS_RULE` "No existe esa partida" en vez de 404 | `POST /matches/0000…/start` | 404 `NOT_FOUND` | Respuesta de la API |

Lo que anda bien:
- **Administración:** el organizador solo ve Torneos y entra ahí. Las otras 13 secciones por URL lo devuelven a `/admin/events`.
- **Crear:** el torneo queda pendiente, y lo dicen el botón ("Crear y enviar a aprobación"), el aviso del formulario, el toast, el cartel de la página y la columna **Qué falta** ("Espera aprobación").
- **Draft y testing:** el formulario no ofrece el draft. La API lo rechaza al crear y al cambiar con `PATCH`, y `PUT /draft` también. Testing se rechaza al crear y al editar.
- **Torneos ajenos e inexistentes:** la web dice "No existe ese torneo." o "No gestionas este torneo.". La API rechaza editar, cancelar, borrar, sortear, sembrar, generar, reiniciar, el banner, los equipos históricos, el turno del veto, el draft, los resultados, los mapas, los candidatos, el veto y las acciones de la reserva. "Flujo automático" se ve como página pública, con "Ver el draft", y la vista previa del draft da 403.
- **El histórico de punta a punta:** el sorteo, la llave con libres, el W.O. con fecha, el resultado a mano y la final dejan el torneo terminado, con su campeón y "Premios para elegir". La API valida bien el pool corto, el premio sin divisa, los grupos de doble eliminación de más de 8 y el modo inexistente.

## Lo que quedó creado

Todos los torneos `QA` que creé están borrados:
- míos: `QA c1`…`QA c10`, `QA Organizador normal` y `QA org hist llave` (anulé sus resultados y volví a la siembra para poder borrarlo);
- con la cuenta de Venom: `QA Ajeno (Venom)` y `QA Ajeno historico (Venom)`;
- los cuatro que se crearon como admin por el token pisado (`QA hist llave`, `QA organizador hist (no tocar)`, `QA organizador hist 3` y `QA organizador hist 4`).

Quedaron **10 equipos históricos**, porque no hay endpoint para borrarlos:

| Equipos | Ids |
|---|---|
| `QA Org Eq 1`…`5` (míos) | `6a703226-ba62-4bae-979d-0568daebc855`, `52efc798-6fc2-47c6-83fd-a1e38c665f01`, `0449ca28-7fca-44ed-8df6-cbc5fc10c77c`, `24fb937d-84ba-468e-a6d5-ac16732f2bce`, `81624c40-18f5-45de-86da-651033f4814a` |
| `QA Hist Eq 1`…`5` (creados con el token de admin) | `95f23d30-8b16-45c2-85bb-60c2d191caf3`, `21a50597-52f0-4c8c-9a71-cccd288d493f`, `7eaa7bcf-6acd-45f0-9ba6-7cbeded96941`, `4da86668-7545-4bc2-8efb-e1912336232e`, `76c958ae-dfaf-4633-ab85-dfcaff9af697` |

Las capturas quedaron en `web/frontend/e2e/qa/capturas/organizador/`, que git ignora. Mis specs y `test-results/qa-organizador` están borrados.

## Ideas (no son bugs)

- La API acepta cualquier espera de 1 a 20 minutos, y la web y el manual ofrecen 5, 10, 15 o 20. Conviene alinearlos.
- El formulario propone 1 suplente por equipo y la API, 0, si no viene el dato. Conviene un solo valor por defecto.
- En la hoja de la partida, después de guardar un resultado o un W.O., la fila desaparece de **Pendientes** mientras la hoja sigue abierta. Cerrarla sola, con el toast, sería más claro.
- Manual `crear-torneo.md`: "Las inscripciones quedan abiertas en ese momento" no vale para el organizador. Mientras está pendiente, ningún capitán ve el torneo.
