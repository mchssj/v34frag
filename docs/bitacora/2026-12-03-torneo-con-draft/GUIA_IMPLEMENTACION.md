# Torneo con draft de capitanes: guía de implementación

## Estado

**Desplegado el 2026-12-06 (22:44-23:00 UTC)**, junto con los arreglos de QA de la `175` ([`2026-12-05-arreglos-qa`](../2026-12-05-arreglos-qa/)): base `173` y `175`, API y web `417cb0cfb5b3` y el timer. Falta publicar el changelog 2.9.93 y probarlo en el navegador. Detalle abajo.

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/173_torneo_con_draft.sql` | Nuevo: tablas, funciones, triggers, permisos y avisos del draft; `events.team_source`, `teams.kind = 'draft'` y `team_name_reports` |
| `supabase/replanteo/175_arreglos_qa.sql` | Los arreglos de QA del draft (ver su bitácora) |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/173_torneo_con_draft.sql` | Nueva: la inversa |
| `pruebas/prueba_173.sql` | Nueva: 65 comprobaciones de la base |
| `pruebas/simular.sh`, `pruebas/HALLAZGOS_FLUJO.md` | Simulación de un draft entero en la copia local y lo que se encontró |
| `web/backend/src/routes/events-draft.ts`, `schemas/events-draft.ts` | Nuevos: las rutas del draft y de los nombres reportados |
| `web/backend/src/routes/events.ts`, `schemas/events.ts` | `team_source` y `draft` al crear; la lista y el detalle dicen si es de draft |
| `web/backend/src/routes/teams.ts`, `admin-teams.ts`, `schemas/teams.ts`, `schemas/admin.ts` | `kind = 'draft'`, sin espera para el nombre, filtros **De draft** y **Nombre reportado** |
| `web/backend/src/app.ts`, `db/types.ts` | Registro de las rutas y tipos de la base |
| `web/backend/src/jobs/draft-tick.ts`, `scripts/draft-tick.mts` | Nuevos: el timer |
| `web/backend/package.json`, `scripts/build.mjs`, `scripts/build-check.mjs` | `draft:tick`, el build de `draft-tick.mjs` y su chequeo de arranque |
| `web/backend/test/unit/draft-tick.test.ts` | Nueva: 4 pruebas del timer |
| `web/backend/test/integration/draft.test.ts` | Nueva: 10 pruebas de la API |
| `deploy/vps/cmleague-draft.service`, `.timer` | Nuevos: cada minuto, con `season.env` |
| `deploy/vps/desplegar.sh`, `preparar.sh`, `README.md` | `draft-tick.mjs` en lo que sube `api`; las unidades en la preparación de un VPS nuevo |
| `web/frontend/src/features/events/components/DraftTab.tsx`, `api/draft.ts` | Nuevos: la pestaña Draft |
| `web/frontend/src/features/admin/events/components/EventForm.tsx` | **Cómo se arman los equipos** y la configuración del draft, con `InfoTip` |
| `web/frontend/src/features/events/…` (`EventView`, `EventList`, `EventMarks`, `SummaryTab`, `lib/model.ts`), `routes/_app/events.$id.tsx` | Pestaña, marca **Draft** y etapas |
| `web/frontend/src/features/admin/events/…` (`ManageTabs`, `SeedingTab`, `AdminEventPages`, `lib/model.ts`, `api/queries.ts`) | Gestión del torneo con draft |
| `web/frontend/src/features/admin/teams/…` (`AdminTeamsPage`, `NameReportsCard`, `api/queries.ts`) | Filtros y reportes de nombre |
| `web/frontend/src/features/shell/notifications/…` | Avisos del draft con sus botones |
| `web/frontend/src/features/home/…`, `landing/components/CompetitionSection.tsx`, `teams/pages/TeamView.tsx` | Portada, landing y equipo de draft |
| `web/frontend/src/features/teams/components/DraftTeams.tsx`, `pages/NoTeam.tsx`, `api/queries.ts`, `routes/_app/myteam.tsx` | **Tu equipo de draft** en Mi equipo (`GET /me/draft-teams`, en `routes/teams.ts` y `schemas/teams.ts`) |
| `web/frontend/src/components/brand/NumInput.tsx` | Nuevo: número que se ajusta al rango al salir del campo |
| `web/frontend/src/api/schema.d.ts` | Regenerado |
| `docs/manual/jugador/torneos-con-draft.md`, `capitan/elegir-en-el-draft.md`, `moderador/torneos-con-draft.md`, `admin/torneos-con-draft.md` | Nuevas |
| `docs/manual/organizador/crear-torneo.md`, `moderador/moderar-equipos.md`, `moderador/banear-jugador.md`, `soporte/banear-jugador.md`, `soporte/quitar-fotos-y-logos.md` | Lo del draft |
| `web/frontend/src/features/legal/pages/`, `terms/terminos.html`, `terms/privacidad.html` | Baneos en el draft, qué se publica y qué ve solo el staff |

## Despliegue (hecho el 2026-12-06)

| Paso | Resultado |
|---|---|
| Commits | `main` `e50017df` (todo) y `417cb0cf` (tipos de dos pruebas que rompían el typecheck del despliegue: `draft.test.ts` y `demos-sftp.test.ts`, este del commit del #4), sin push. **No van a `feat/frontend-fase-1`**: el cherry-pick dio 58 conflictos, porque esa rama no tiene del `117` al `174` (baneos, soporte, pines…); mismo caso que `2026-12-01-reglas-de-moderacion`. Tampoco a `feat/mm-claim-en-sala` (no es matchmaking) |
| Momento | 2026-12-06, 22:44-23:00 UTC. Ninguna sala de matchmaking abierta y 1 partida `mm` en vivo en el #1 (team_sweedz contra team_kyan), que siguió `live` durante y después: no se tocó ningún servidor de juego |
| Prueba con rollback | Como `supabase_admin`, `173` + `175` + la prueba, cada una en su transacción con `rollback` y `lock_timeout` de 3 s. `prueba_173`: **69 de 69**. `prueba_175`: **66 de 72** (con `set_config('role', 'supabase_admin')` en vez de `postgres`, solo en la copia enviada). Las 6 que fallan son por datos que producción no tiene: ninguna cuenta de soporte (8, 45 y 70) y ningún equipo de draft previo (48, 49 y 53, que en la copia local usan los de los drafts de prueba) |
| Respaldo | `20261206T224615Z` (`sudo cmleague-respaldar`, VPS y R2) |
| Base | `173` y `175` con `lock_timeout = 5s`, las dos con `COMMIT`. Quedaron 8 tablas `event_draft*`, `draft_auto_pick`, `team_player_users` y `event_list.sort_date` |
| API | `desplegar.sh api` (con pruebas) → `417cb0cfb5b3`, `/api/health` bien (22:56). Las páginas del draft en `manual/` |
| Web | `desplegar.sh web` (lint y 933 de 933) → `417cb0cfb5b3` |
| Timer | `cmleague-draft.service` y `.timer` en `/etc/systemd/system/`, `enable --now`; corre cada minuto y sale con 0 (sin drafts, no escribe nada) |
| Después | `cmleague-api` y `cmleague-mm` activos; `GET /api/v1/events` bien; `cmleague.lat` 200 |
| Falta | Publicar el changelog 2.9.93 en Discord y probarlo en el navegador con un torneo de verdad |

### Los pasos, como estaban planeados

1. **Commit**, cuando lo pida Daniel: `main` y `feat/frontend-fase-1` (es web; no es matchmaking, así que no va a `feat/mm-claim-en-sala`).
2. **Base:** respaldo y prueba contra producción en una transacción con `rollback` y `lock_timeout` de 3 s, como `supabase_admin`, con `173` y `175` seguidas y sus pruebas:
   ```bash
   { echo 'begin;'; echo "set local lock_timeout = '3s';";
     grep -vE '^(begin|commit);' supabase/replanteo/173_torneo_con_draft.sql;
     grep -vE '^(begin|commit);' supabase/replanteo/175_arreglos_qa.sql;
     grep -vE '^(begin|rollback);' docs/bitacora/2026-12-03-torneo-con-draft/pruebas/prueba_173.sql;
     grep -vE '^(begin|rollback);' docs/bitacora/2026-12-05-arreglos-qa/pruebas/prueba_175.sql;
     echo 'rollback;'; } | psql …
   ```
   Después, `173` y `175` de verdad, en ese orden.
3. **API y web** en la misma tanda, sin salas en curso: `deploy/vps/desplegar.sh api` (sube también `draft-tick.mjs`) y `web`.
4. **Timer** en el VPS (después de la API, porque la unidad pide `draft-tick.mjs`):
   ```bash
   sudo install -m 644 deploy/vps/cmleague-draft.service deploy/vps/cmleague-draft.timer /etc/systemd/system/
   sudo systemctl daemon-reload && sudo systemctl enable --now cmleague-draft.timer
   sudo systemctl start cmleague-draft.service && systemctl status cmleague-draft.service --no-pager
   ```
   Sin drafts activos no escribe nada y sale con 0. `journalctl -u cmleague-draft` muestra "vencidos N, invitados M" cuando hace algo.
5. **Changelog** 2.9.93 en Discord (`2026-12-05-arreglos-qa/CHANGELOG_DISCORD.txt`, que cubre los dos).

## Pruebas

### Base (copia local, con `begin` y `rollback`)

- `pruebas/prueba_173.sql`: 69 de 69 (con la `175`, también que un baneado no se suma de suplente, que el reloj no elige a un baneado y que Pendientes se limpia al cerrar). Inscripción, baneos, cierre, puntaje, categorías a mano, capitanes, serpiente, turno vencido, suplentes, cierre del draft, nombres y reportes.
- `2026-12-05-arreglos-qa/pruebas/prueba_175.sql`: 72 de 72.
- Ida y vuelta: snapshot del esquema, inversa de la `175`, `175` otra vez y snapshot: mismo md5.

### API

- `test/integration/draft.test.ts`: 10 de 10 contra la Supabase local, corriendo **solo ese archivo** (`pnpm exec vitest run --project integration test/integration/draft.test.ts`). Estado sin sesión y `304` con ETag, `409` sobre un torneo que no es de draft, `team_source` no cambia por `PATCH`, hora del draft (pasado no, `null` la quita), anotarse con 12 jugadores del ranking, vista previa solo para quien gestiona, cierre (un jugador no puede), capitanes, empezar, turno vencido elegido al azar (`409` al que llega tarde), equipo de draft (`kind`, plantel, filtro de Administración), no reportar el propio nombre, y cancelar cierra el draft. Entra como jugadores de la copia con un magic link, sin crear cuentas, y al final borra el torneo y la cuenta de admin: se comprobó que no quedó nada.
- Unitarias: `pnpm test`, 768 de 768 (4 del timer).
- `pnpm build` y `build:check`: arranca `draft-tick.mjs` (falla como debe sin las variables).

### Timer

`pnpm draft:tick` contra la copia local: "draft:tick: vencidos 1" y sale con 0.

### Web

`pnpm typecheck`, `pnpm lint` y las pruebas de `features/events` y `features/admin`. Tres tandas de QA con los cinco subagentes ([segunda](../../qa/reportes/2026-12-05-draft-resumen.md) y [confirmación](../../qa/reportes/2026-12-06-draft-confirmacion-resumen.md)); sus arreglos están en la `175`. Lo bajo de la última quedó como deuda en `docs/PENDIENTES.md`.

## En qué se apartó del plan

- **Quién lo crea y lo gestiona:** solo un admin crea un torneo con draft; lo gestionan admins y moderadores. Un moderador u organizador anotado para jugar no lo gestiona (Daniel, 2026-12-05). El plan lo dejaba a cualquiera que crea torneos.
- **Cuántos equipos:** no se baja a una potencia de 2; la llave completa con byes (Daniel, 2026-12-05). El formato es eliminación directa o doble.
- **Cómo se arman los equipos** se elige al crear y no se cambia después.
- **Los equipos** se crean cuando aceptan todos los capitanes (`draft_make_ready`), para que cada capitán ponga el nombre antes de elegir, no al cerrar el draft. Se inscriben al cerrarlo.
- **El máximo de equipos** se puede cambiar hasta que aceptan todos los capitanes (`draft_resize`).
- **Baneos:** el baneo no saca de la inscripción; al cierre, los baneados quedan fuera, y después del cierre un baneado no acepta ser capitán ni se elige.
- **Sin vista para OBS:** la pestaña Draft se ve sin sesión, y es lo que se usa en el stream por ahora.
- **Reportar nombre** está en la pestaña Draft (equipos de draft), no en la página de los equipos oficiales. Los reportes se resuelven en Administración › Equipos como decía el plan.
- **Manual:** en vez de `organizador/torneo-con-draft.md`, `admin/torneos-con-draft.md` y `moderador/torneos-con-draft.md` (el organizador no los gestiona). `jugador/equipo.md` no cambió: reportar el nombre está en `jugador/torneos-con-draft.md`.
- **Ramas:** el plan decía solo `main`; la web va también en `feat/frontend-fase-1` (regla de CLAUDE.md).
- **Mi equipo:** el plan no decía nada. Como el equipo de draft no es oficial, Mi equipo lo muestra aparte (`GET /me/draft-teams`), sin sumarlo a Mis equipos.

## Incidentes durante las pruebas

- **Pruebas de integración contra la copia local (2026-12-05):** un `vitest run` sin filtro corrió todas las de integración, incluida la de temporadas, que borra datos. Se restauraron temporadas, posiciones, resúmenes y medallas desde el respaldo del 2026-12-04. Quedan usuarios y equipos de prueba, que Daniel decide si se borran. Detalle en [`2026-12-05-arreglos-qa`](../2026-12-05-arreglos-qa/GUIA_IMPLEMENTACION.md).
- **El timer tocó un draft de Kyan (2026-12-06, 03:38 UTC, copia local):** al probar `draft:tick` con `draft_tick(null)` se procesó "Flujo 2": vencieron 3 invitaciones de capitán que ya estaban vencidas y se invitó a los 3 siguientes, con su aviso. Es lo mismo que habría hecho abrir la página del torneo. No se revirtió. Desde entonces, el timer se prueba solo en un torneo de prueba (`draft_tick(<id>)`).

## Cómo revertir

1. Timer: `sudo systemctl disable --now cmleague-draft.timer` y borrar las dos unidades de `/etc/systemd/system/`.
2. Base: la inversa de la `175` y después la de la `173` (`docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/`). La de la `173` borra los drafts, los equipos de draft y los reportes de nombre.
3. API y web: volver a desplegar la versión anterior (`deploy/vps/desplegar.sh` desde el commit previo) o revertir el commit.
