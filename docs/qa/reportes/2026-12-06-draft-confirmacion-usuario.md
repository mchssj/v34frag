# QA usuario: confirmación del torneo con draft (2026-12-06)

Cuentas (todas `user`, por uuid con `sesion.sh`): s!ck y musul (capitanes; musul tiene equipo oficial y s!ck no), lephyxzx (capitán que rechazó), tetr1c (elegido, sin equipo oficial), instt, romanxz, LigeroDeSpiritu, Sobala, MATEO JURADO, saiko y w1do (anotados), Slave To The Rythm (el baneado), before (No juego), z1q (sin ranking y sin draft) y sin sesión. El admin (daniloev) creó el torneo, cerró la inscripción, movió a dos jugadores de bombo, invitó a los capitanes, empezó, pausó y reanudó, baneó y levantó los baneos, y borró el torneo.

Recorrido: creé **"QA draft usuario confirmación"** (`acd936df-0e3b-4fae-bf32-ffab2e197d3b`, en vivo, 20 s por turno, máximo 2 equipos, 1 suplente) y lo llevé por todas las fases: inscripción (Juego, No juego, Me bajo y volver, sin ranking, baneado anotado, baneado que se baja e intenta volver), cierre, capitanes (rechazar desde la campana, rechazar desde la pestaña con su diálogo, aceptar desde la pestaña y desde la campana), elección (en pausa, doble clic, turno vencido, intentar elegir al baneado, el bombo sin nadie elegible), suplentes (carrera, tope, no capitán) y cerrado. Después: renombrar, reportar el nombre propio y el del otro equipo, `PATCH looking_for`, la página del equipo de draft, Mi equipo con cuatro casos, `GET /api/v1/me/draft-teams`, la campana, Pendientes, la lista de torneos, la ayuda y la gestión con token de jugador. Pantallas en 1280 y 390 px, claro y oscuro. Capturas en `web/frontend/e2e/qa/capturas/usuario-draftconf/` (ignorada por git).

No probé:
- **El vencimiento del plazo de capitán:** el mínimo es 1 h.
- **El modo por turnos:** solo en vivo.
- **El aviso al capitán cuando un moderador le cambia el nombre:** hace falta un moderador.
- **Sin sesión, la pestaña Draft:** `/events/{id}?tab=draft` sigue mandando a iniciar sesión (`/login?redirect=…`). No se rompe, pero tampoco se ve. La API pública (`GET /draft` y `/draft/entries` sin token) sí la probé.

Otros agentes de QA usaban las mismas cuentas a la vez: la campana y Mi equipo de musul, s!ck y tetr1c mezclan sus drafts con el mío.

## Confirmación de los hallazgos del 2026-12-05

| # | Hallazgo anterior | Estado | Cómo lo comprobé |
|---|---|---|---|
| 1 | Borrar el torneo dejaba huérfanos sus equipos de draft y los reportes | **Arreglado** | `DELETE /events/{id}` borró los 2 equipos, el reporte de nombre y los avisos `admin_team_name_report` (0 filas en las tres tablas) |
| 2 | `GET /teams/{id}` decía `official` y traía el próximo cambio de nombre a 30 días | **Arreglado** | `"kind":"draft"`, `"next_name_change_at":null`; renombré dos veces seguidas (204 y 204) |
| 3 | Página del equipo de draft: plantel vacío, "Líder", miga "Ranking", "Inscripto", "Roles de equipo" vacío | **Arreglado a medias** | El plantel ya sale (5 activos y 1 suplente), "Roles de equipo" se llena y dice "Inscrito". Siguen "Líder s!ck", la miga **Ranking** y **Roster 6/10** (el cupo, que la DOCUMENTACION dice que no va). Además, `GET /teams/{id}` responde `"members":0` con 6 en el plantel (`h5-equipo-draft*.png`) |
| 4 | Mi equipo no llevaba al equipo de draft | **Arreglado** | Ver novedad (a) |
| 5 | "Draft en vivo" también en un draft por turnos | **Arreglado** | RELAMAPAGO (por turnos) sale como "Eligiendo equipos" en `/events` (`j1-lista.png`) |
| 6 | El baneado leía "tienes que estar en el ranking" | **Arreglado** | Anotado y baneado: "Tienes un baneo vigente. Sigues anotado, pero si el baneo sigue al cierre… quedas fuera". Tras Me bajo: "Mientras dure el baneo no te puedes anotar", y la API da 403 "Estás baneado: no te puedes anotar mientras dure el baneo" (`b1-…`, `b2-…`) |
| 7 | La inscripción del draft decía "Lo hizo el organizador" | **Arreglado** | "Equipo s!ck 2 quedó inscrito en… Lo inscribió el draft: el equipo quedó armado." Ver hallazgo nuevo 7: el capitán que cierra el draft no recibe este aviso |
| 8 | `manual` público en el pool | **Arreglado** | `pool` ya no trae `manual` (solo `captains[].manual`, como decidió Daniel); PostgREST con la clave anónima da 42501 en `event_draft_pool`, `event_draft_overrides` y `team_name_reports`. Ver hallazgo nuevo 9 |
| 9 | Tras "No juego" se veía el cartel del invitado | **Arreglado** | "Dijiste que no juegas. Si cambias de idea, puedes anotarte hasta…" (`a2-before-nojuego.png`) |
| 10 | Al anotado se le decía "Anótate antes del…" | **Arreglado** | "Hasta entonces te puedes bajar cuando quieras…" (`a1-…`) |
| 11 | Rechazar ser capitán sin confirmación | **Arreglado a medias** | En la pestaña Draft pide confirmación ("¿Rechazar ser capitán? … no se puede deshacer"). **En la campana y en Pendientes no:** un toque rechaza al instante. Ver hallazgo nuevo 2 |
| 12 | Doble clic en Elegir mandaba dos POST | **Arreglado** | Doble clic a 390 px: un solo `POST …/picks` y nada en la consola |
| 13 | "El draft no está corriendo" en pausa | **Arreglado** | 409 "El draft está en pausa" |
| 14 | `looking_for` respondía "Solo el capitán o un admin…" | **Arreglado** | 409 "Un equipo de draft no busca jugadores: lo arma el draft" |
| 15 | El capitán reportaba el nombre de su propio equipo | **Arreglado** | El capitán y un elegido: 409 "Es tu equipo: si el nombre no te gusta, pídele al capitán que lo cambie". El del otro equipo: 201, y repetirlo da 409 "Ya reportaste este nombre" |
| 16 | "No juego" sin ranking guardaba una fila `declined` | **Arreglado** | z1q: 200 `declined`, pero 0 filas en `event_draft_entries` |
| 17 | Números en los nombres por defecto | **No se cambió (a propósito)** | Lo explica el manual del jugador ("Equipo *nick* 2"). Salieron "Equipo s!ck 2" y "Equipo musul 4" |
| 18 | En 1280 px, la tarjeta del elegido partía los números en 4 o 5 renglones | **Arreglado** | El equipo va en un renglón aparte ("En *equipo*") y los números en uno solo |
| 19 | La OpenAPI pública decía "intermedios" y "malos" | **Arreglado** | `curl /api/openapi.json \| grep` no encuentra ninguna de las dos |
| 20 | El manual citaba "Te eligió *capitán*" | **Arreglado** | El manual dice "Juegas en *equipo*", como el aviso |

## Novedades

- **(a) Mi equipo:**
  - s!ck (capitán, sin equipo oficial) y tetr1c (elegido, sin equipo oficial) ven **Tus equipos de draft** dentro de "Aún no tienes equipo", con **Ver equipo** y **Ver el draft**, "Eres el capitán" o "Juegas" y el torneo.
  - musul (con equipo oficial) la ve arriba de su equipo.
  - z1q (sin draft) no la ve.
  - `GET /api/v1/me/draft-teams` pagina (`per=1&page=2` da 1 de 5), rechaza `per>50` y `sort` desconocido con 400, una página pasada del final responde vacía con el total, y sin sesión da 401.
  - En el celular se corta: ver hallazgo nuevo 4.
- **(b) Baneado en el tablero:** Slave To The Rythm, baneado después del cierre, sale en el bombo 2 como **"Baneado: no se elige"**, en gris y sin botón, en 1280 y 390 px y en oscuro (`e1-sick-pausa-390-osc.png`). `POST …/picks` con él da 409 "Ese jugador está baneado: elige a otro". **Pero el turno vencido lo eligió igual:** ver hallazgo nuevo 1.

## Hallazgos nuevos

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|
| 1 | alto | Turno vencido con un baneado (`draft_tick`) | Si en el bombo de la ronda solo queda el baneado, el reloj lo elige igual y queda **inscrito y como titular** ("Turno 8 · QA Sick Draft Dos eligió a Slave To The Rythm (al azar, por el reloj)"). Le llega "Juegas en Equipo s!ck 2". Mientras tanto, el capitán lee "Te toca elegir del bombo 2" sin nadie a quien elegir, y la API le responde "Ese jugador está baneado: **elige a otro**" cuando no hay otro. El manual del capitán dice "Tampoco sale al azar" y la DOCUMENTACION, "el turno vencido elige al azar entre los no baneados". La base lo hace a propósito (`order by draft_banned(p.player_id), random()`, comentario "a un baneado, solo si no queda otro" en la `175`) | 2 equipos, 4 en el bombo 2 y uno de ellos baneado después del cierre. Se eligen los otros 3 y se deja vencer el último turno | Que no elija al baneado: saltar el turno, tomar de los libres o avisarle al organizador. Que el tablero le explique al capitán qué pasa. Y que el manual y la base digan lo mismo | `h6-draft-cerrado` (historial); `supabase/replanteo/175_arreglos_qa.sql:554`; `docs/manual/capitan/elegir-en-el-draft.md` ("Tampoco sale al azar"). Visto una vez: para repetirlo hace falta otro draft con otro baneo |
| 2 | medio | Campana y Pendientes, aviso "Eres capitán en…" | **Rechazar** no pide confirmación (solo la pestaña Draft la pide) y no tiene vuelta atrás. En Pendientes, Rechazar va a la izquierda y con el mismo estilo que Aceptar. En el celular, el título se corta ("Eres capitán en Q…") y con varios drafts abiertos no se sabe de cuál es cada botón. Así perdió lephyxzx la capitanía en esta prueba, con un solo toque | lephyxzx → campana → Rechazar en "Eres capitán en QA draft usuario…" → queda `declined` y sube s!ck | El mismo `ConfirmDialog` que en la pestaña, en los tres lugares, y el nombre del torneo visible en el celular | `c1-musul-campana.png`; `NotificationsMenu.tsx:390-397`, `home/components/PendingCard.tsx:300-312` |
| 3 | medio | Lista de torneos (`GET /events`, orden `starts_on desc`) | Los torneos sin fecha (todo draft relámpago creado con "Fechas por definir") van al final, **después de los terminados e históricos**. "QA draft usuario confirmación", con la inscripción abierta, salía en el puesto 37 de 52, debajo de "Torneo LocalStrike 2019". Un jugador que no llega por el aviso no lo encuentra | `/events` con la pestaña "Todos" y el orden "Más recientes" | Los que tienen la inscripción abierta o están en curso primero, o los que no tienen fecha antes de los terminados | Respuesta de `GET /api/v1/events?per=50` (posición 36, contando desde 0) |
| 4 | medio | Mi equipo a 390 px, **Tus equipos de draft** | Con **Ver equipo** y **Ver el draft** al costado, el nombre del equipo y el del torneo quedan en 1 o 2 letras ("Q", "E.", "Equip… Eres el …"). Con varios drafts no se sabe cuál es cuál | s!ck o musul en `/myteam` a 390 px (claro u oscuro) | Los botones debajo del nombre en el celular, o el nombre en su propia línea | `h1-sick-miequipo-390-osc.png`, `h3-musul-miequipo-390-osc.png` |
| 5 | medio | Pendientes del inicio | "Fase de suplentes en *torneo*: Elige tu suplente antes del …, 16:43" sigue con **Ver** después de vencer el plazo y de cerrarse el draft, incluso para musul, que ya había elegido a su suplente. La DOCUMENTACION dice que Pendientes ya no muestra lo vencido ni lo respondido | Terminar la fase de suplentes y abrir `/home` como cualquiera de los capitanes, 6 minutos después | Que salga de Pendientes cuando vence `ends_at` o cuando se cierra el draft | Visto dos veces (s!ck y musul), a las 21:49 UTC con `ends_at` a las 21:43 |
| 6 | bajo | Página del equipo de draft | Lo que quedó de #3: "Líder s!ck" (en el draft y en Mi equipo es "Capitán"), la miga **Ranking**, **Roster 6/10** (el cupo de un equipo oficial) y las tarjetas Ranking "—" y Puntos 0. `GET /teams/{id}` dice `"members":0` con 6 en el plantel. A 390 px, el nombre queda en 4 renglones ("QA / Sick / Draft / Dos") por el link **Torneo** al costado | `/teams/{equipo de draft}` | "Capitán", la miga **Torneos** (o la del torneo), sin cupo y `members` igual al plantel | `h5-equipo-draft.png`, `h5-equipo-draft-390-osc-tetr1c.png` |
| 7 | bajo | Aviso `event_registration` al cerrar el draft | El capitán cuya acción cierra el draft (musul, al elegir el último suplente) no recibe "*Equipo* quedó inscrito"; el otro capitán, sí. Parece que el aviso excluye a quien hizo la acción | Que el último suplente lo elija un capitán: con eso se cierra el draft | Que les llegue a los dos capitanes | `notifications` del torneo: un solo `event_registration` (s!ck). Visto una vez |
| 8 | bajo | Manual y Mi equipo | Los dos manuales dicen **Tu equipo de draft** y la web, **Tus equipos de draft** | Comparar `/myteam` con los manuales | El mismo nombre | `docs/manual/jugador/torneos-con-draft.md`, `docs/manual/capitan/elegir-en-el-draft.md` |
| 9 | bajo | Datos públicos del pool | Sin el campo `manual`, igual se deduce un cambio a mano o un rechazo: el pool público trae `place` y `pot`, y se veía saiko (puesto 10) **libre** con Slave (puesto 11) en el **bombo 2**, y lephyxzx (puesto 2) en el bombo 1 con s!ck (puesto 3) de capitán. La privacidad dice que los cambios entre bombos los ve solo el staff | `GET /api/v1/events/{id}/draft` sin token después de mover a dos jugadores y de un rechazo | Aceptarlo y decirlo, o no publicar `place` | Respuesta JSON en fase `ready` |
| 10 | bajo | `GET /draft` en `built` | Antes de empezar, `turn` vale 8 (igual a `total_turns`) | `GET /draft` justo después del cierre | `turn: null` hasta que empieza | Respuesta JSON |

### Lo que anduvo bien (sin hallazgo)

- **Gestión con token de jugador:** vista previa, `admin/team-name-reports`, `admin/draft-eligible`, `admin/teams?filter=draft`, pausar y sumar un libre dan 403. Sin sesión, `entries?status=declined` da una lista vacía y `GET /draft` no trae `invitees`.
- **Suplentes:** en la carrera, el segundo recibe "Ya lo eligió s!ck". Con el tope lleno, "Tu equipo ya tiene todos sus suplentes". Uno que no es capitán, "Solo los capitanes eligen suplentes". El draft se cierra solo al completarse.
- **Renombrar:** un elegido recibe 403 ("Solo el capitán o un admin puede cambiar el nombre").
- **Turno vencido normal:** el turno 1 se eligió solo al llegar a 0 ("lephyxzx (al azar, por el reloj)") y el reloj sigue después de reanudar.
- **Avisos:** cada aviso del draft tiene texto y lleva a la pestaña Draft de su torneo (`draftLink`).
- **Ayuda:** `/help/moderador/torneos-con-draft` le dice al jugador "Esa página es de otro rol" (con un 404 en la consola, que es lo esperado).
- **Vista:** a 390 px, ninguna pantalla se desborda a lo ancho (`scrollWidth` 390), en claro y en oscuro. Sin errores de consola ni 4xx o 5xx inesperados en el recorrido.

## Lo que quedó creado

- **"QA draft usuario confirmación"** (`acd936df-0e3b-4fae-bf32-ffab2e197d3b`): borrado con `DELETE /api/v1/events/{id}`, que se llevó sus equipos de draft (`28a4048b-7746-455b-b61d-f8985b59543b` "QA Sick Draft Dos" y `b6064636-4567-4c94-b3f1-47295a76cb4b` "Equipo musul 4") y el reporte de nombre `f860cb08-…`.
- **Dos baneos "QA prueba" a Slave To The Rythm**, los dos levantados ("QA prueba terminada"): `4d469887-187a-41d1-8e16-3bb86d4e87e5` y `9f1dc2c5-9991-4cdd-b6eb-07d471f8d562`. Quedan en su historial. Ningún jugador del ranking estaba fuera de "Torneo RELAMAPAGO", así que elegí uno que ya estaba elegido ahí (bombo 1): el baneo no cambió sus elecciones. Mientras duró, su tarjeta en RELAMAPAGO pudo mostrar "Baneado".
- **Avisos que quedan** (no hay API para borrarlos): los del draft a los 13 jugadores (invitaciones, capitán, elegido, suplentes, inscripción). El borrado del torneo debería haber retirado los suyos, salvo el `event_cancelled`.
- No toqué los drafts "Torneo RELAMAPAGO", "Flujo automático", "Flujo 2", "Relámpago de prueba", "Prueba 173" ni "Prueba 175". No corrí `draft_tick(null)` ni `draft:tick`: el turno vencido lo disparó el `GET /draft` de mi torneo.
- Borré las pruebas `_qa-usuario-*.tmp.spec.ts` y `test-results/qa-usuario`. Las capturas quedan en `web/frontend/e2e/qa/capturas/usuario-draftconf/` (ignorada por git).

## Ideas (no son bugs)

- Mostrar el torneo y su pestaña Draft sin sesión, en solo lectura: la portada ya muestra la tarjeta "Anotados", pero el link manda a iniciar sesión.
- Poner el nombre del torneo en los botones de las invitaciones del draft en la campana ("Aceptar QA draft…") o abrir el detalle antes de responder.
