# QA moderador (2026-12-04)

Cuenta: `aciart` (moderador; `sesion.sh moderator`). Para preparar casos usé también `daniloev` (admin) y `nedvěd` (organizador), siempre sobre cosas creadas con el prefijo `QA`.

Recorrido:

- **Administración:** menú y URL directas a las 10 secciones prohibidas.
- **Baneos:** todas las pestañas, el detalle de uno permanente, el diálogo **Banear**, y crear, cambiar y levantar por la API.
- **Torneos:** crear (con y sin testing), intentar aprobar el propio, rechazar y poner en testing el de un organizador, y lo que hace sobre el torneo de un admin.
- **Draft:** como moderador anotado en "Flujo 2".
- **Equipos:** moderar con la API sobre un equipo QA, y las sanciones de PCW.
- **Clips.**
- **Campana.**
- **Celular:** 390 px.
- **Barrido de la API:** todos los `GET /admin/*`.

Lo que no se pudo probar y por qué:

- **Mover categorías del draft:** el único draft donde está anotado es real ("Flujo 2", de kyan), así que no probé `PUT placements` (lo leí en el código).
- **Comentarios, imágenes, portadas y sanciones del matchmaking y de PCW:** no había datos QA, así que solo probé los permisos con ids que no existen.
- **Tema oscuro:** no lo revisé.

Ojo con el scratchpad: los cinco QA comparten la misma carpeta y otro subagente me pisó `api.sh` y los tokens a mitad de la prueba. Un rato llamé a la API con el token de soporte creyendo que era el del moderador. Repetí todo desde una subcarpeta propia, y lo de abajo es solo lo repetido.

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|
| 1 | crítico | Baneos (API y web) | El moderador pone un baneo **en la práctica permanente**: con "Hasta una fecha" acepta el 31/12/9999, al crear y al cambiar. Así se salta "el permanente solo lo pone un admin", y después él mismo lo puede cambiar o levantar (no figura como permanente) | `POST /api/v1/admin/bans {"steam_id":"7656119000000010x","reason_code":"other","description":"QA prueba","expires_at":"9999-12-31T00:00:00Z"}` → 201. `PATCH /admin/bans/{id} {"expires_at":"9999-12-30T00:00:00Z"}` → 200. En la web, el `input[type=date]` no tiene `max` y muestra "Vence el 31 dic 9999" | Un tope para el moderador (por ejemplo, un año) en `ban_create` y `ban_update`, y `max` en el campo de fecha | Lista de Baneos: "30 dic 9999 · en 2912104 días" (`e2e/qa/capturas/moderator/01-admin-landing.png`, `15-dialogo-fecha-9999.png`); `BanDialog.tsx:566-575` |
| 2 | alto | Draft (API `draft_state`, `draft_preview` y `draft_set_category`) | Un moderador anotado como **jugador** en un draft lo gestiona igual que el organizador (`can_manage_event`). Ve el pool completo con puntaje, ELO, rating y categoría de todos, y qué capitanes rechazaron o no respondieron, antes de que sea público. Además, `draft_set_category` no le impide **moverse a sí mismo** (u otro anotado) de categoría. La web le dice "Ves el draft como un jugador", pero la API le da todo | Como `aciart` (anotado en "Flujo 2", estado `captains`): `GET /api/v1/events/c0d1b741-…/draft` → `manager:true`, `pool` con 40 jugadores y `captains` con `declined`/`expired`. El mismo GET como un jugador anotado (`leadneverfollowleaders`) → `pool:null` y `captains:null`. `GET …/draft/preview` → 200 con `category` de cada uno | Quien está anotado en el draft no lo gestiona (ni ve las categorías privadas) aunque sea staff, o al menos no puede tocar su propia categoría | `draft_state` (`gestor := can_manage_event(p_event)`) y `draft_set_category` (sin chequeo de `p_player` contra quien llama), en la base local |
| 3 | alto | Equipos › Moderar equipos | **Los reportes de nombre de equipo no se pueden resolver desde la web.** La API los tiene (`GET /admin/team-name-reports`, `POST …/{id}/resolve`, solo moderador y admin) y hay uno abierto ("Los Pibes del Draft"), pero la web no los usa: no están los filtros **Nombre reportado** ni **De draft**, y el detalle no muestra los reportes con **Descartar** o **Cambiar nombre**. El aviso `admin_team_name_report` de la campana lleva a la página pública del equipo, donde no hay nada que hacer | Entra a `/admin/teams`: filtros Todos, Palabra bloqueada, Incompletos, Sin líder, En un torneo | Lo del PLAN de `2026-12-03-torneo-con-draft` (líneas 39, 156 y 204), y el manual `moderador/moderar-equipos.md` actualizado | `e2e/qa/capturas/moderator/30-equipos.png`; `grep name-reports web/frontend/src` solo encuentra el POST de reportar |
| 4 | medio | Baneos: diálogo **Banear** y panel de detalle | El texto dice que el baneo "en los servidores todavía no echa a nadie: si está jugando, usa !ban en ese servidor (vale solo en ese)" y "Por ahora no lo echa de los servidores: ahí usa !ban en cada uno". Pero el manual (`moderador/banear-jugador.md`) y la bitácora `2026-11-26-baneos-en-los-servidores` dicen que el servidor lo echa en 5 minutos como mucho y que `!ban` vale en los tres | Abre **Banear** o cualquier baneo | El texto al día con el manual | `BanDialog.tsx:601`, `AdminBansPage.tsx:451`, `14-dialogo-banear.png` |
| 5 | medio | Listas de la API (`runList`) | Con una página que pasa del final, la API responde **500 "Error interno"** en vez de una lista vacía. Pasa en `/api/v1/bans` y `/api/v1/admin/conn-blocks` (`/admin/pcw-bans` responde bien). En la web, `/admin/bans?page=999` deja la tabla vacía, con dos 500 en la consola. También pasa si filtras estando en una página alta | `GET /api/v1/bans?page=999` → 500; `GET /api/v1/admin/conn-blocks?page=2` → 500 (repetido 2 veces cada uno) | 200 con `items: []` (o un 400 que se explique) | `70-baneos-page999.png`; consola de Playwright |
| 6 | medio | Listas: `GET /admin/mm/penalties` y `GET /admin/mm/bans` | Devuelven un arreglo pelado: sin paginar, sin filtro y sin orden en el servidor (ignoran `page` y `per`). Hoy están vacías en la copia local | `GET /api/v1/admin/mm/penalties?per=1&page=2` → `[]` | Sobre con `items`, `total`, `page` y `per`, como las demás | Regla "GET con paginación, filtros y orden" |
| 7 | bajo | Campana / manual | `moderador/aprobar-torneos-y-mixes.md` dice "te llega un aviso en la campana, en **Administración**", pero la campana solo tiene **Todas**, **Sin leer** y **Solicitudes**. Los avisos llegan bien (los de torneos de organizadores sí, los de torneos de un moderador no, y `admin_mix_review` y `admin_demo_failed` tampoco, como corresponde) | Abre la campana | Que el manual diga dónde se ven, o que exista la pestaña | `73-campana.png` |
| 8 | bajo | Equipos (API) | El manual dice que cada acción pide un motivo obligatorio, pero `PATCH /admin/teams/{id}` acepta cambiar el nombre sin `reason`, y el historial lo guarda con `reason: null`. El soporte levantó un baneo con motivo "." | `PATCH /api/v1/admin/teams/{QA} {"name":"…"}` → 204 | Motivo obligatorio (con un mínimo de largo) también en la API | Historial del equipo QA (ya borrado) |
| 9 | bajo | API: documentación de `POST /api/v1/events` | La descripción dice "un moderador, solo históricos", pero el moderador crea torneos normales (y así lo dicen `permissions.ts` y el manual) | Crear un torneo normal como moderador → 201 y pendiente | Corregir la descripción | `web/backend/src/routes/events.ts:222-224` |
| 10 | bajo | Vista: Baneos en celular | A 390 px la tabla muestra solo Jugador y Motivo, y el motivo queda cortado a la derecha ("…SF5YM"). **Vence** y **Origen** no se ven sin desplazar de costado, y al tocar un baneo el detalle queda abajo de toda la lista, sin moverse hasta ahí | `/admin/bans` a 390×844; toca una fila | Tarjetas o columnas que entren, y el detalle visible al tocar | `60-movil-baneos.png`, `75-movil-tocar-baneo.png` |
| 11 | bajo | Vista: Torneos y Baneos a 1280 px | La columna **Qué falta** de Torneos y **Origen** de Baneos (con el detalle abierto) quedan cortadas en el borde | `/admin/events` y `/admin/bans` a 1280 | Que entren o que se note el desplazamiento | `20-torneos.png`, `13-detalle-permanente.png` |
| 12 | bajo | Torneos con draft en la lista | "Flujo 2" (draft con 40 anotados) dice **0** equipos y "Sin insc…" en **Qué falta**, y el Resumen dice "Cupo 0 equipos" y "Cada equipo inscribe los activos…" | `/admin/events`, `/events/c0d1b741-…` | Un texto propio del draft | `20-torneos.png`, `24-flujo2.png` |

Lo que funciona bien:

- **Administración:**
  - El menú muestra solo Torneos, Equipos, Clips y Baneos, y abre en Baneos.
  - Las 10 secciones prohibidas, por URL, redirigen a Baneos sin pedir sus datos.
  - Los 54 `GET /admin/*` que no le tocan dan 403.
- **Baneos:**
  - No puede poner un permanente, pasar uno a permanente, cambiarle el motivo o el vencimiento a uno, ni levantarlo: 403 en la API, y en la web el detalle dice "solo un admin lo cambia o lo levanta" sin botones.
  - No cambia los límites del soporte (403) y ve **Actividad del soporte**.
- **Torneos:**
  - El suyo queda pendiente con `admin_review` y no lo puede aprobar ("Lo creó un moderador: lo aprueba o lo rechaza un admin"). Solo les avisa a los admins.
  - Rechaza y pone en testing el de un organizador; el organizador deja de verlo (404).
  - En el de un admin edita y lo saca de testing, pero no lo cancela ni lo borra (403).
- **Equipos:** cambia el nombre; no cambia el líder, no fuerza una palabra bloqueada, no suma miembros ni disuelve (403 o 400). Levantar una exclusión del matchmaking da 403.
- **Consola:** sin errores propios del rol. Solo un aviso de `key` en `HowItWorks`, de la landing.

## Lo que quedó creado

- **Baneos QA levantados** (no se borran, por diseño; quedan en **Levantados**):
  - `99f1019f-2c14-4ffc-998a-ec6e1a0391f1` (SteamID `76561190000000101`; un admin lo pasó a permanente para la prueba y lo levantó).
  - `f93f242a-b7c5-4560-9116-a65b5580f9a9` (SteamID `76561190000000102`, el de 9999).
- **Borrados:**
  - Los torneos `15d51936-…` (del moderador), `ca62b88d-…` (del admin) y `10499734-…` (del organizador).
  - El equipo `576ba312-…`.
  - Los 24 avisos que dejaron esos torneos: el borrado de un torneo **no** se lleva sus avisos, que quedaban apuntando a un 404 (idea abajo).
- **Specs y carpeta:** borradas (`_qa-moderador-*.tmp.spec.ts` y `test-results/qa-moderador`). Las capturas quedan en `web/frontend/e2e/qa/capturas/moderator/` (ignoradas por git).

## Ideas (no son bugs)

- Al borrar un torneo, borrar o neutralizar sus avisos (`admin_event_review`, `event_new`, `event_reviewed`). Si no, quedan en la campana y llevan a una página que no existe.
- En el detalle de un baneo, "Qué pasó" no muestra que un admin lo cambió después (a permanente): solo "Puesto por aciart". Sumar los cambios (`updated_by`) ayudaría a revisar casos. Visto una vez.
- La copia local tiene el límite del soporte en 2 baneos por 7 días, y el manual dice 3. Puede ser solo la copia: revisar en producción.
- Darle a cada QA una subcarpeta propia del scratchpad en el protocolo, para que no se pisen los tokens.
