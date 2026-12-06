# Arreglos de la primera tanda de QA por rol: documentación

## Qué hace

Corrige lo que encontraron los cinco subagentes de QA el 2026-12-04 ([`docs/qa/reportes/`](../../qa/reportes/2026-12-04-resumen.md)): permisos que se escapaban, avisos sin texto o que llevaban a "no existe", el torneo con draft que se veía como uno por equipos, listas sin paginar, textos viejos y detalles de celular. Va sobre el replanteo `173` (draft de capitanes), que todavía no está desplegado.

```mermaid
flowchart LR
  QA[Reportes de QA<br/>2026-12-04] --> DB[Replanteo 175]
  QA --> API[API]
  QA --> WEB[Web]
  QA --> MAN[Manual, términos<br/>y privacidad]
  DB --> API --> WEB
```

## Baneos

- **Tope de un año:** quien no es admin banea como mucho hasta un año. La base lo rechaza (`42501`, "Un moderador banea hasta un año: para más, pídeselo a un admin") en `ban_create` y en `ban_update`, y la web pone el tope en la fecha (`max`) y avisa en rojo. Antes, con "Hasta una fecha", un moderador ponía el 9999: un permanente de hecho.
- **Minutos del soporte:** hasta los minutos exactos (con 30 s de margen por el reloj), sin el minuto de tolerancia que dejaba pasar 121 y lo recortaba a 120 sin avisar.
- **Textos:** el formulario y el detalle dicen que el servidor echa al baneado en 5 minutos como mucho (desde el 2026-11-27); al soporte, que le pase el caso a un moderador. Errores de minutos en rojo e InfoTips en Jugador, Motivo, Descripción y Duración.
- **Imágenes denunciadas:** las resuelve también el soporte, como comentarios y tierlists (`profile_media_reports_admin` y `…_resolve` con `is_support()`, y `requireSupport` en la API). **Quitar foto** saca también el avatar propio equipado, que es el que se ve.

## Torneos

- **Fechas y cupo** (trigger `events_zz_check`): no termina antes de empezar; el cierre de inscripciones es futuro y anterior al inicio; el suizo pide su cupo exacto y los grupos, al menos `grupos × máx(2, clasifican + 1)`. El formulario avisa lo mismo antes de enviar.
- **Iniciar una partida** solo con el torneo aprobado (`match_start`), y 404 si la partida no existe. Un torneo oculto responde 404 también al subir equipos históricos, al volver a enviar y en la reserva de la partida.
- **Pantallas:** el torneo pendiente o sin inscritos abre en **Resumen**; **W.O.** y **Anular resultado** piden confirmación y cierran la hoja; **Volver a la siembra** se apaga con partidas jugadas; el histórico no muestra "0/5" ni horarios; las reglas por defecto están al día (nadie escribe `!match`, la espera la decide el organizador); "Terminado" e "inscritos" en todos lados; "Sin cupo" cuando no hay; el diálogo de cancelar dice **Volver**. `?approval=pending` abre el filtro de pendientes.

## Torneo con draft

- **Quién lo gestiona** (`draft_manager`): quien gestiona el torneo, salvo que esté anotado para jugar. Un moderador u organizador anotado lo ve como jugador y no ve las categorías ni la vista previa. Un admin lo gestiona igual, aunque juegue (Daniel, 2026-12-05). Lo usan las 13 funciones del draft (también alargar la inscripción y bajar un equipo de draft) y las políticas de sus tablas.
- **La lista sabe que es de draft:** `event_list` suma `team_source`, el estado del draft, los anotados, los equipos y el máximo. La portada, la lista y el Resumen muestran la marca **Draft**, los anotados en vez de "0 equipos", la etapa del draft como estado y las reglas del draft. La columna **Qué falta** de Administración dice el paso del draft.
- **Máximo de equipos después del cierre** (Daniel, 2026-12-05): se cambia hasta que aceptan todos los capitanes (estados `built` y `captains`), no solo hasta el cierre. `draft_configure` llama a `draft_resize`, que recalcula los equipos con los anotados, rearma las categorías (`draft_assign`) y, con los capitanes invitados, invita a los nuevos o les retira la invitación (`draft_sync_captains`). Si la cantidad de equipos no cambia, o baja de los capitanes aceptados o fijados a mano, lo rechaza con el motivo. Los bombos siguen fijos desde el cierre.
- **Equipos sin bajar a la potencia de 2** (Daniel, 2026-12-05): `draft_team_count` ya no baja en eliminación a 2, 4, 8…: con 63 anotados y máximo 10 salen 10 equipos, y la llave (directa o doble) completa con byes, como en cualquier torneo.
- **Formato en Configuración:** el formulario de un torneo con draft ofrece solo eliminación directa o doble también al editarlo (antes mostraba los cinco y la base rechazaba el cambio al guardar). Tampoco muestra **Cupo de equipos** ni **Cierran las inscripciones**, que son del torneo por equipos: un aviso lleva a Configuración del draft, donde están el máximo de equipos y el cierre.
- **Equipo de draft:** su página no muestra **Pedir entrar** ni el cupo del plantel, y lleva al torneo (`draft_event` en `GET /teams/{id}`).
- **Textos:** el cupo real y que los que sobran quedan libres; la "i" de cada categoría de la vista previa (capitanes, intermedios, malos, libres) y el aviso de que para mover a alguien hay que cerrar la inscripción; el aviso al crear en testing; "La inscripción todavía no está abierta" al alargar un draft en preparación; por qué la lista de invitados saltea puestos.

## Segunda tanda de QA, solo del draft (2026-12-05)

Daniel pidió repetir la QA enfocada en el draft ([resumen](../../qa/reportes/2026-12-05-draft-resumen.md)) y que se resolviera primero lo alto y lo medio, con cinco decisiones suyas. Va en la sección 8 de la `175`.

```mermaid
flowchart TD
  B[Baneo vigente] --> I{¿Cuándo?}
  I -->|Inscripción abierta| S[Sigue anotado<br/>no se puede anotar de nuevo]
  I -->|Al cierre| F[Queda fuera<br/>aviso draft_dropped ban]
  I -->|Después del cierre| C[No acepta ser capitán<br/>ni se lo elige ni se suma<br/>la vista previa y el tablero lo marcan]
```

- **Administración › Equipos daba 403 a todos:** `admin_team_list` contaba `team_name_reports`, que nadie lee directo. El conteo pasa a `team_name_reports_open(team)` (security definer, solo staff). La lista muestra solo los equipos oficiales, salvo con **De draft** o **Nombre reportado** (el chip "Todos" pasa a "Oficiales"): los equipos de draft ya no la llenan. La lista pública de Equipos nunca los mostró.
- **Baneos** (Daniel: "acepto lo de los baneos"): el baneo no toca la inscripción (`draft_sync_invites` ya no saca al baneado, solo a quien salió del ranking); un baneado no se anota (`draft_signup`, "Estás baneado…"); al cierre, `draft_drop_banned` deja fuera a los anotados baneados con el aviso `draft_dropped` y `reason: ban`; después, un baneado no acepta ser capitán (`draft_captain_answer`) ni se elige (`draft_pick`, `draft_pick_sub`), y el turno vencido elige al azar entre los no baneados. `draft_preview` marca `banned` a cada jugador y `draft_state` le dice al jugador si está baneado (la web lo explica en vez de "tienes que estar en el ranking").
- **Staff anotado** (Daniel: "acepto la propuesta del staff"): `can_manage_event` da falso a quien está anotado en el draft del torneo, salvo un admin. Ya no gestiona nada del torneo: ni el draft ni la Configuración, la siembra, los resultados o los W.O.
- **Cómo se arman los equipos se elige al crear:** `tg_events_draft` rechaza todo cambio de `team_source`, y el PATCH de la API ya no lo acepta.
- **"A mano":** solo en los capitanes y en público; la columna `manual` de `event_draft_pool` deja de leerse directo (permiso por columna).
- **Borrar un torneo con draft** borra sus equipos de draft (trigger `events_gone_draft_teams`) y los avisos de sus reportes de nombre, con una limpieza única de los que ya habían quedado sueltos. **Cancelarlo** con el draft en curso lo cierra (`events_cancel_draft`): deja de correr el reloj, se retiran los avisos abiertos del draft y les llega `event_cancelled` a los anotados.
- **Equipo de draft:** `GET /teams/{id}` dice `kind: draft` y no anuncia el próximo cambio de nombre; el plantel sale de su capitán y sus elegidos (`team_members_view` suma esas filas, solo para equipos de draft); el soporte le quita el logo (`team_staff_remove_logo`).
- **Turno vencido:** `POST /draft/picks` corre primero `draft_tick`; si el turno ya venció, elige al azar y responde 409 "Se te pasó el tiempo: se eligió al azar".
- **Avisos:** la inscripción que hace el draft dice "Lo inscribió el draft" (`draft: true` en `event_registration`); el historial dice "La organización sumó a X a Equipo" en vez de "eligió… (lo sumó la organización)".
- **Web:** el doble clic ya no crea dos torneos ni manda dos veces una acción del draft (la segunda espera la misma); los números aplican el tope al salir del campo (`NumInput`), no en cada tecla; **Cerrar ahora**, **Enviar invitaciones a los capitanes**, **Cerrar la fase de suplentes** y **Rechazar** ser capitán piden confirmación; el diálogo de borrar y cancelar dice qué pasa con el draft; "Eligiendo equipos" en vez de "Draft en vivo"; a quien ya se anotó no le dice "Anótate antes del…".

### Lo bajo de la segunda tanda (2026-12-05)

- **Base** (8k y pares sumados en la `175`): "1 suplente" en singular; fijar a alguien donde ya estaba fijado no se anota en el registro (y la web dice "fijó a X en…" en vez de "de Capitanes a Capitanes"); "El draft está en pausa" al elegir en pausa; "No juego" sin invitación no guarda nada; la hora del draft es futura y se quita (la API manda `scheduled_at: null` como `-infinity`); `turn` no pasa del total; un equipo de draft "no busca jugadores" (antes, "Solo el capitán o un admin…"); nadie reporta el nombre del equipo en el que juega; `match_start` con un servidor que no existe dice "No existe ese servidor" (antes, "ya no está libre"); "Tienes" en `team_rename` y `team_update`.
- **API:** las rutas del draft sobre un torneo que no es de draft responden "Este torneo no arma los equipos con draft" en vez del motivo de cada función; la OpenAPI pública ya no dice "intermedios" ni "malos".
- **Web:** un solo nombre para `short` ("Faltan anotados") y su texto propio ("Cerró con N anotados…", sin "salen ningún equipos" ni "Cerrar ahora"); "solo quien gestiona" y quién gestiona en el aviso al staff anotado; el formulario de Configuración del draft sigue al estado (cambia de clave cuando cambia el draft); el encabezado de Administración cuenta los anotados mientras el draft no cerró; después de borrar no se vuelve a pedir el torneo; "Dijiste que no juegas" a quien respondió que no; "inscrito" en toda la web; la bandera de reportar no sale en el equipo propio; la tabla de la vista previa se desplaza en el celular; el equipo del elegido va debajo y no al costado; el nombre entero del equipo al pasar el mouse en la siembra; "Recomendado: 7 (63 aptos ÷ 8)." sin el espacio.
- **Mi equipo** (2026-12-06): `GET /api/v1/me/draft-teams` (paginada; por defecto, solo torneos en inscripción o en curso) lista los equipos de draft donde juega, con su rol y el torneo. **Mi equipo** los muestra aparte en **Tu equipo de draft**, con **Ver equipo** y **Ver el draft**: arriba del equipo oficial o, sin uno, en "Aún no tienes equipo". Mis equipos (`/me/teams`) sigue solo con los oficiales, porque es la lista para inscribirse en torneos.
- **Baneados en el tablero** (2026-12-06): `draft_state` marca `banned` a cada jugador del pool (los baneos ya son públicos en el perfil). El tablero de elegir y **Sumar un libre** lo muestran ("Baneado: no se elige") y no le ponen el botón. `draft_add_sub` también rechaza a un baneado, como `draft_pick` y `draft_pick_sub`.
- **No se cambió:** renombrar con tildes ("nedvěd") las conserva en la base: lo que vio la QA fue la consola del subagente. El número en los nombres por defecto ("Equipo bant1 10") es para no repetir el de otro equipo: lo explica el manual del jugador, y con la limpieza de los equipos huérfanos hay menos. `DELETE /placements` de alguien sin fijar sigue respondiendo 204. Los avisos vencidos de la campana eran de torneos de prueba que quedaron en `preparing`.

## Tercera tanda: confirmación del draft (2026-12-06)

La tanda de confirmación ([resumen](../../qa/reportes/2026-12-06-draft-confirmacion-resumen.md)) dio por arreglado casi todo lo de la segunda y encontró lo de abajo. Daniel decidió el turno con solo baneados y el moderador que juega en un equipo, y que se arregle solo lo medio; lo bajo queda como deuda en `PENDIENTES.md`.

```mermaid
flowchart TD
  T[Empieza un turno<br/>o vence el reloj] --> Q{¿Queda un no baneado<br/>en el bombo de la ronda?}
  Q -- Sí, y venció --> A[Al azar entre ellos]
  Q -- Sí, y empieza --> C[Elige el capitán]
  Q -- No --> O{¿Queda un no baneado<br/>en otra categoría?}
  O -- Sí --> B[En el acto, al azar<br/>del otro bombo o libres]
  O -- No --> V[Lugar vacío:<br/>pasa el turno]
```

- **Turno con solo baneados** (Daniel: "otro libre"): `draft_auto_pick(event, pot)` da un no baneado al azar, primero del bombo de la ronda y si no de las demás categorías; `null` si no queda nadie. La usan `draft_tick` (turno vencido) y `draft_next_turn`, que si el bombo de la ronda solo tiene baneados elige en el acto (o deja el lugar vacío y pasa el turno), sin esperar el reloj. Antes el reloj elegía al baneado.
- **Moderador que juega en un equipo** (Daniel: "lo excluyo"): `team_player_users(team)` da las cuentas del plantel. Un moderador (no un admin) no ve en `team_name_reports_list` los reportes del equipo en el que juega (ni quién reportó), no los resuelve (`team_name_report_resolve`, 403), no le llega el aviso `admin_team_name_report` y, si el equipo es de draft, `team_staff_begin` le rechaza las acciones de Moderar equipos: lo renombra como capitán.
- **Borrar un torneo con draft** avisa `event_cancelled` también a los anotados (`tg_notify_events`); uno ya cancelado o terminado no repite el aviso.
- **Pendientes:** `draft_apply_pick` resuelve el aviso "Te toca elegir" de ese turno y `draft_finish` el de la fase de suplentes y los turnos; la web, además, deja de mostrarlos cuando vence su `ends_at`.
- **Capitán baneado:** la pestaña no le ofrece **Aceptar** y le explica por qué; `draft_set_category` no fija como capitán a un baneado.
- **Rechazar ser capitán** pide confirmación también en la campana y en Pendientes (`RejectCaptainDialog`).
- **Torneo cancelado** con el draft en curso: la pestaña dice que terminó sin inscribir equipos.
- **Equipo de draft en Administración › Equipos:** sin **Quitar**, **Hacer líder**, rol, **Sumar jugador** ni **Disolver** (el plantel sale del draft); el historial registra sus renombres, logo y capitán (`tg_team_audit_teams`).
- **Celular:** la tarjeta de Mi equipo y la cabecera de la vista previa bajan los botones de renglón en vez de cortar el texto.
- **Lista de torneos:** `event_list.sort_date` (inicio o, sin él, cierre del draft o de la inscripción); ordenar por fecha usa esa columna, así que los torneos sin fecha ya no van al final.

## Avisos

- Texto y link para `vip_granted`, `vip_revoked`, `vip_expiring`, `code_redeemed`, `season_ending` y `team_dissolved` (salían como "Novedad en…").
- `pcw_cancelled` con los dos equipos y el link; "Reportaron el nombre…" lleva a Administración › Equipos con **Nombre reportado**; el "por aprobar" de un torneo queda **Aprobado** o **Rechazado** y leído para todos al revisarlo (`event_review`).
- Al borrar un torneo o una partida se borran sus avisos (menos el de cancelado o mix borrado), con una limpieza única de los huérfanos.
- **Pendientes** del inicio no muestra lo vencido ni lo ya respondido; los contadores dicen "100+"; un cambio de rol refresca la sesión sin navegar. Lo que no existe (404) o no se puede ver (403) no se reintenta.

## Moderar equipos

Filtros **Nombre reportado** y **De draft** (la API suma `reported` y `draft`, y cada fila trae `kind` y `name_reports_open`). Con **Nombre reportado**, arriba van los reportes abiertos con **Descartar** y **Cambiar nombre**. Al renombrar, los reportes del nombre viejo se resuelven solos.

## Listas

Medallas (Administración), la lista de torneos y la tienda dejan de traer todo de una vez: las dos primeras paginan en el servidor y la tienda muestra de a 24. Una página que pasa del final responde vacía con el total, no 500 (`runList`).

## Detalles

Claves de React en `HowItWorks` y `Podium`, el puesto real del podio con empates (sin corona si nadie sumó), la inicial con emoji, tuteo en PCW, "Jugador" como nombre del rol, Baneos arriba en el menú, G y P en vez de V y D, el launcher que no pide la versión desde local, la ayuda de otro rol que lo explica, la privacidad del perfil y, en el celular, la miga corta, las filas de Pendientes en dos líneas, las tablas con sombra al borde y el detalle que se lleva a la vista.

## Qué cambia para cada rol

| Rol | Cambio |
|---|---|
| Jugador | Con un baneo vigente no se anota a un draft y, si sigue al cierre, queda fuera (con aviso); el equipo de draft muestra su plantel; avisos de VIP, códigos, fin de temporada y equipo disuelto con texto; Pendientes sin lo vencido; el torneo con draft se ve como tal (marca, anotados, reglas); el equipo de draft sin **Pedir entrar**; G y P en las rachas |
| Capitán | Página nueva [Elegir en el draft](/help/capitan/elegir-en-el-draft); rechazar ser capitán pide confirmación; con un baneo no acepta |
| Organizador | Anotado en el draft de su torneo, no lo gestiona; avisos de fechas y cupo al crear; confirmar W.O. y Anular; no puede iniciar partidas de un torneo sin aprobar |
| Soporte | Quita el logo también de un equipo de draft; resuelve imágenes denunciadas; **Quitar foto** saca también el avatar propio; minutos exactos; textos de Baneos y Clips para su rol; Baneos arriba en el menú |
| Moderador | Baneo con fecha hasta un año; reportes de nombres en Moderar equipos; página nueva [Gestionar un torneo con draft](/help/moderador/torneos-con-draft); anotado en un draft, no gestiona nada del torneo; la lista de Equipos muestra los de draft solo con su filtro |
| Admin | Página nueva [Organizar un torneo con draft](/help/admin/torneos-con-draft); anotado en un draft, lo sigue gestionando; cambia el máximo de equipos del draft hasta que aceptan los capitanes; en Configuración, solo los formatos que admite el draft; confirmaciones en las acciones del draft; borrar el torneo borra sus equipos de draft y cancelarlo cierra el draft |

Manual: nuevas `jugador/torneos-con-draft.md`, `capitan/elegir-en-el-draft.md`, `admin/torneos-con-draft.md` y `moderador/torneos-con-draft.md`; `moderador/revisar-imagenes.md` pasa a `soporte/revisar-imagenes.md`; al día `moderador/banear-jugador.md`, `moderador/moderar-equipos.md`, `moderador/aprobar-torneos-y-mixes.md`, `soporte/banear-jugador.md`, `soporte/bloqueos-por-reconexion.md`, `soporte/quitar-fotos-y-logos.md`, `organizador/crear-torneo.md`, `organizador/pines-y-premios.md`, `admin/equipos.md` y `admin/tienda-y-puntos.md`.

## Términos y privacidad

- **Términos** (web y `terms/terminos.html`): qué hace un baneo en un torneo con draft (no saca de la inscripción, deja fuera al cierre y después impide ser capitán o elegido); un moderador banea hasta un año y el permanente es solo de un admin; el soporte revisa imágenes denunciadas y, al quitar la foto, saca también el avatar propio.
- **Privacidad** (web y `terms/privacidad.html`): qué se publica de un torneo con draft (anotados, capitanes, puesto, puntaje, ELO, rating, mixes, bombo y elecciones), qué ve solo el staff (los cambios entre bombos; en público, solo la marca "A mano" de los capitanes) y que el equipo no ve quién reportó su nombre.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Base | `supabase/replanteo/175_arreglos_qa.sql`; inversa en `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/175_arreglos_qa.sql` |
| Prueba de la base | `pruebas/prueba_175.sql` |
| API | `web/backend/src/routes/{events,events-draft,admin-teams,teams,custom,medals,bookings}.ts`, `schemas/{events,admin,teams,medals,…}.ts`, `lib/list.ts` |
| Web | `features/events`, `features/admin/{events,bans,teams,medals,clips,users}`, `features/shell/notifications`, `features/home`, `features/pcw`, `components/brand`, `main.tsx` |
