# Arreglos de la primera tanda de QA por rol: guía de implementación

## Estado

**Desplegado el 2026-12-06 (22:44-23:00 UTC)**, junto con la `173`: base, API y web `417cb0cfb5b3`. El detalle está en la [guía de la `173`](../2026-12-03-torneo-con-draft/GUIA_IMPLEMENTACION.md#despliegue-hecho-el-2026-12-06). Falta publicar el changelog 2.9.93.

## Archivos

| Parte | Archivos |
|---|---|
| Base | `supabase/replanteo/175_arreglos_qa.sql` (nuevo) e inversa `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/175_arreglos_qa.sql` |
| API | `lib/list.ts`, `routes/events.ts`, `routes/events-draft.ts`, `routes/admin-teams.ts`, `routes/teams.ts`, `routes/custom.ts`, `routes/medals.ts`, `routes/bookings.ts`, `routes/admin-players.ts`, `routes/matches.ts`, `schemas/{events,admin,teams,medals,bans,elo,pins,vip,clips,matches}.ts` |
| Web | `main.tsx` (sin reintentos en 404/403/401), `index.css` (`scroll-hint`), `components/ui/table.tsx`, `components/brand/{ConfirmDialog,RemoveImageButton,initial}.ts(x)`, `test/render.tsx`, `features/events/*` (lista, Resumen, Draft, marcas), `features/landing/*`, `features/admin/{events,bans,teams,medals,clips,users,components}/*`, `features/shell/{notifications,lib/nav.ts,components/Topbar.tsx}`, `features/home/*`, `features/player/*`, `features/teams/pages/TeamView.tsx`, `features/pcw/*`, `features/ranking/components/parts.tsx`, `features/help/pages/HelpPage.tsx`, `features/launcher/components/DownloadButtons.tsx`, `features/profile/pages/PrivacySection.tsx`, `features/legal/pages/{TermsPage,PrivacyPage}.tsx`, `features/pins/PinsFields.tsx`, `features/shop/ShopPage.tsx`, `api/schema.d.ts` (generado) |
| Nuevo en la web | `features/admin/teams/components/NameReportsCard.tsx`, `components/brand/NumInput.tsx` |
| Manual | Ver "Qué cambia para cada rol" en `DOCUMENTACION.md` |
| Legales | `terms/terminos.html`, `terms/privacidad.html` y sus páginas de la web |
| QA | `.claude/agents/qa-*.md`, `docs/qa/PROTOCOLO.md`, `web/frontend/e2e/qa/{sesion.sh,comoRol.ts}` |

## Despliegue (hecho el 2026-12-06; ver la guía de la `173`)

1. **Base:** aplicar la `173` y después la `175` en producción, cada una en su transacción, como `supabase_admin`. Antes, la prueba con rollback y `set local lock_timeout = '3s'`. La `175` borra una vez los avisos huérfanos de torneos y partidas borrados (en la copia local fueron 407 y 73) y los equipos de draft sin torneo (en producción no hay: la `173` no está desplegada).
2. **API y web**, desde un worktree limpio de `main`, en la misma tanda (la web usa `team_source`, `draft`, `kind`, `name_reports_open` y `draft_event`).
3. Commit en `main` y en `feat/frontend-fase-1` (web). No toca el matchmaking: no va a `feat/mm-claim-en-sala`.
4. Publicar el changelog 2.9.93.

No toca los servidores de juego.

## Pruebas

### Base (copia local)

- `pruebas/prueba_175.sql`, en una transacción con rollback: **72 de 72**. Desde la segunda tanda de QA, también: un moderador lee Administración › Equipos, el staff anotado no gestiona el torneo, `team_source` no cambia, el baneo no saca de la inscripción pero sí al cierre (con su aviso), un capitán baneado no acepta, la vista previa lo marca, cancelar cierra el draft y retira sus avisos, el soporte quita el logo de un equipo de draft, borrar el torneo borra sus equipos de draft, el plantel de los equipos de draft y la columna `manual` privada. Las cuentas del staff se eligen entre las que tienen ficha. Baneos (tope de un año, minutos exactos, tuteo), el moderador anotado que no gestiona el draft y el admin anotado que sí, el máximo de equipos después del cierre (bajar, subir, sin cambio, con capitanes invitados y aceptados), la lista con los anotados, alargar en preparación, fechas y cupo, `match_start`, avisos del "por aprobar" y de lo borrado, imágenes para el soporte.
- `prueba_173.sql` (del draft) sigue en **65 de 65**, con cuatro cambios: el máximo es 4 (antes, 8 que bajaba a 4 por la potencia de 2), el admin que gestiona ya no se anota, el capitán que no puede dar de baja su equipo es uno que no es admin (un admin anotado gestiona), y los nombres de equipo llevan un sufijo al azar (la copia local tenía equipos de una corrida anterior con los mismos nombres).
- **Ida y vuelta:** md5 de las funciones, vistas, políticas, triggers y permisos de `event_list`: con la `175` → inversa → `175` otra vez da el mismo md5 (repetido con la sección 8).

### API

- Pruebas unitarias (`pnpm test`): **762 de 762**. Typecheck sin errores.
- A mano contra la API local: Administración › Equipos responde 200 y trae 86 oficiales por defecto, 42 con `filter=draft` y 1 con `filter=reported`; un equipo de draft dice `kind: draft`, sin próximo cambio de nombre y con su plantel; `GET /events` trae `team_source` y `draft`; `GET /teams/{id}` de un equipo de draft trae `draft_event`; `GET /admin/profile-media-reports` como soporte da 200.

### Web

- Typecheck y lint sin errores. Después de la segunda tanda, Vitest por carpetas (la suite entera de una vez se cortó por falta de memoria): todas pasan; `BanDialog` ("la busca, le crea la ficha…") se pasó de los 5 s en la tanda de admin y pasa sola. Antes, con la suite entera: **932 de 933**; la que falló (registro, "marca el alias en uso") se pasó de los 5 s con la suite entera y pasa sola.
- Se ajustaron pruebas: `renderWithQuery` suma el `TooltipProvider` (como la app), las del diálogo de baneo (texto nuevo y etiquetas sin la InfoTip adentro), la de la ayuda de otro rol y `resultOf` (G y P).
- El manual pasa la validación del build de la API (links, encabezados).

## En qué se apartó del plan

- **El motivo al moderar equipos** sigue opcional en la web y en la API: se corrigió el manual, que decía obligatorio.
- **Paginación de `/admin/mm/penalties` y `/admin/mm/bans`:** no se hizo. Es del matchmaking (va en las tres ramas): queda en `PENDIENTES.md`.
- **Tienda:** el catálogo se sigue pidiendo entero (lo necesitan las vistas previas), pero se muestra de a 24. Paginarlo en el servidor queda como deuda.
- **Voseo:** se pasó a tuteo lo que vieron los QA (baneos, torneos, PCW, partidas). Quedan unas 90 funciones de la base con voseo, muchas del matchmaking: deuda.
- **Celular:** en vez de rehacer cada tabla, las tablas muestran una sombra en el borde cuando se pueden desplazar, Partidas esconde Tipo, Detalle y Demo, y el detalle se lleva a la vista al elegir una fila.
- Pedidos de Daniel después de la primera versión (2026-12-05): el admin anotado sigue gestionando el draft, el máximo de equipos se cambia hasta que aceptan los capitanes (`draft_resize`, nueva), los equipos no bajan a la potencia de 2 (byes en la llave), Configuración ofrece solo los formatos del draft y cada categoría de la vista previa lleva su "i".
- Segunda tanda de QA, solo del draft (2026-12-05): ver la sección en `DOCUMENTACION.md`. `/myteam` para el capitán de un equipo de draft y la marca de baneado en el tablero de elegir se hicieron el 2026-12-06 (ver `DOCUMENTACION.md`).
- Se sumaron cosas que el plan no nombraba y salieron al hacerlo: `draft_extend_signup` con el mensaje de "todavía no está abierta", `event_list` con los datos del draft y `draft_event` en el equipo.

## Incidentes durante las pruebas

- **Las pruebas `prueba_173` y `prueba_175` se corrieron varias veces sin el `begin;` de adelante que pide su encabezado:** se guardaron en la copia local (23 torneos "Prueba 17…", 28 equipos de draft, 19 baneos y unos 1.700 avisos). Desde el 2026-12-05 se corren con `begin;`.
- La copia local quedó con un torneo "Prueba 173" y sus equipos de draft ("Prueba Draft FC 2", "Nombre Moderado") y con un baneo para una SteamID que usaba `prueba_175`: no se borraron; las pruebas usan nombres y SteamID al azar.
- La inversa tenía un CR literal que `tr -d '\r'` convertía en otra cosa: se escribió como `E'\r'`.
- **Pruebas de integración contra la copia local (2026-12-05):** corrí `pnpm exec vitest run` en `web/backend` sin `--project unit`, que corre también las de integración. `seasons.test.ts` borró las temporadas, sus puestos, recaps y medallas, y recalculó el ELO. Se restauraron desde `~/.v34frag/prod-copy/2026-12-04/public_completo.sql` (2 temporadas, 115 puestos, 118 recaps, 1 resumen y 20 medallas, con `session_replication_role = replica`) y `elo_recompute_all()`: el ELO quedó igual al volcado en los 174 jugadores. `team_config` y `clip_config` quedaron con la fecha de otra prueba (los valores, iguales) y se devolvieron. Quedaron 214 usuarios `@test.local` y 78 equipos "T xxxxxx" de las pruebas que fallaron: **sin borrar, a la espera de Daniel**. Las unitarias son solo `pnpm test`.
- Los subagentes de QA pisaban sus tokens en el scratchpad: ahora cada rol usa su subcarpeta (`docs/qa/PROTOCOLO.md`).

## Cómo revertir

- Base: la inversa de la `175` (antes que la de la `173`). Deja `event_list` sin las columnas del draft y las funciones como estaban.
- API y web: volver al despliegue anterior. La web vieja ignora los campos nuevos de la API.
