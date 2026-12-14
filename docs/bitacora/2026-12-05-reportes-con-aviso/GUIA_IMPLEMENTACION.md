# Reportes de jugadores desde cualquier partida, con aviso al staff: guía de implementación

## Estado

Hecho el 2026-12-05 en el worktree `v34frag-reportes` (rama `feat/reportes-con-aviso`, desde `main` `d969016b`), aparte del trabajo del torneo con draft. Sin commit ni desplegar. El replanteo `176` está aplicado en la base local desde el 2026-12-05 (Daniel lo pidió para probar en el navegador).

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/176_reportes_con_aviso.sql` | Nuevo: `mm_reports.match_id`, `match_report_state`, `mm_report_match`, permisos de moderador, `notify_support_ids`, avisos y `tg_reports_notify` |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/176_reportes_con_aviso.sql` | Nuevo: la inversa |
| `docs/bitacora/2026-12-05-reportes-con-aviso/pruebas/176_en_transaccion.sql` | Nuevo: 21 comprobaciones con `rollback` |
| `web/backend/src/routes/matches.ts` | `POST /api/v1/matches/{id}/reports` y `viewer.report` en el detalle |
| `web/backend/src/schemas/matches.ts` | `MatchReportBody` y `viewer.report` |
| `web/backend/src/routes/mm.ts` | `GET /admin/mm/reports` y su `resolve`: `requireAdmin` → `requireModerator` |
| `web/backend/test/unit/mm-reports.test.ts` | Soporte 403, moderador y admin 200, ruta nueva (204, 401 y 400) |
| `web/frontend/src/api/schema.d.ts` | Regenerado |
| `web/frontend/src/features/matchmaking/ReportDialog.tsx` | `ReportPlayerDialog` común; `ReportDialog` lo usa |
| `web/frontend/src/features/matches/components/MatchReportButton.tsx` (+ `.test.ts`) | Nuevo: botón y `reportables()` |
| `web/frontend/src/features/matches/api/queries.ts` | `useMatchReport` |
| `web/frontend/src/features/mixes/pages/MixRoomPages.tsx` | El botón en las tres vistas |
| `web/frontend/src/features/series/pages/SeriesRoom.tsx` | Prop `action` |
| `web/frontend/src/features/matchmaking/admin/ReportsPanel.tsx` (+ `.test.tsx`) | Textos y link a la partida; la prueba sale de `AdminMatchmaking.test.tsx` |
| `web/frontend/src/features/matchmaking/admin/AdminMatchmaking.tsx` | Sin la pestaña Reportes |
| `web/frontend/src/features/matchmaking/types.ts` | `match_id` y `match_kind` en `MmAdminReport` |
| `web/frontend/src/features/admin/bans/pages/AdminBansPage.tsx`, `lib/search.ts` | Pestaña **Jugadores** (`status=players`) |
| `web/frontend/src/features/shell/notifications/lib/model.ts` (+ test) | Los cuatro avisos |
| `web/frontend/src/features/legal/pages/TermsPage.tsx`, `PrivacyPage.tsx`, `lib/meta.ts`, `terms/*.html` | Términos, privacidad y fecha |
| `docs/manual/…` | Las páginas de "Qué cambia para cada rol" |

## Despliegue

**En producción desde el 2026-12-09 (19:00 UTC).** La API y la web salieron con el despliegue del 2026-12-06 (`4a57c1e2`, replanteo 177), pero el `176` no se había aplicado: con sesión, el detalle de toda partida daba 500 (`match_report_state` no existía) del 2026-12-07 al 2026-12-09. Se aplicó en el VPS con `docker exec -i supabase-db psql` (primero en seco, con `rollback`), y como jugador de un mix `match_report_state`, `match_chat_can_write` y `can_see_match_server` responden.

1. Commit en `feat/reportes-con-aviso` y merge a `main`. Cuidado con los conflictos: el trabajo sin commit de `main` (draft, arreglos de QA) toca `AdminBansPage.tsx`, `model.ts`, `schema.d.ts`, `permissions.ts`, el README de la bitácora y varias páginas del manual. Por tocar el matchmaking, la base y la API también van en `feat/frontend-fase-1` y `feat/mm-claim-en-sala` (la web no va en esta última).
2. Base de producción (VPS), **hecho el 2026-12-09**: aplicar (en la local ya está) `176_reportes_con_aviso.sql` por el túnel. No depende de la `173` ni de la `175`.
3. API y web: desplegar desde un árbol limpio, como siempre.
4. No toca los servidores de juego ni el plugin.

## Pruebas

### Base (local, en transacción)

`(sed '/^commit;$/d' supabase/replanteo/176_reportes_con_aviso.sql; cat docs/bitacora/2026-12-05-reportes-con-aviso/pruebas/176_en_transaccion.sql) | docker exec -i supabase_db_v34frag-api psql -U postgres -v ON_ERROR_STOP=1 -q`: 21 de 21. Cubre el reporte desde un mix, el reporte repetido, a alguien que no jugó, el plazo de 72 h, el aviso único y su cierre, el soporte sin acceso, el moderador que ve y resuelve, el reporte desde un mapa jugado de una sala (va con la sala) y los avisos de comentarios, imágenes y tierlists.

La inversa, aplicada después del `176` en la misma transacción, deja `mm_admin_lists`, `mm_admin_resolve_report` y `notification_category` idénticas a las de antes (mismo `md5` de `pg_get_functiondef`).

### API

`pnpm typecheck` sin errores y `pnpm test`: 765 de 765.

### Web

`pnpm typecheck` y `pnpm lint` sin errores, y `pnpm test`: 935 de 935.

### Navegador (local, 2026-12-05)

API del worktree en `:8788` y web en `:5174` (las del worktree principal siguen en `:8787` y `:5173`), con Playwright y las sesiones de `e2e/qa/sesion.sh`. Para tener una partida dentro de las 72 h, se movió `played_at` del mix `c3e2bdc7` a una hora antes y después se devolvió a su valor (`2026-11-10 20:38:32+00`); el reporte y los avisos de la prueba se borraron.

- Un jugador del mix (`LESCO`) ve **Reportar a un jugador**, elige a `tam`, el motivo y la nota y lo envía: sale "Reportaste a tam" y `tam` desaparece de la lista.
- Un moderador (`aciart`) ve el reporte en Baneos › **Jugadores** con el link al mix, y en la campana "Reportaron a tam · Motivo: Sospecha de trampa". Al descartarlo, los avisos quedan resueltos (5 de 5).
- El soporte no tiene la pestaña **Jugadores**.
- Ningún error de consola ni de red propio de este cambio. Aparecieron dos que ya estaban: la `key` repetida en `HowItWorks` y el 403 del soporte en las imágenes denunciadas (lo arregla la `175`).

Al probar apareció un problema que ya estaba en el panel viejo: al resolver un reporte no salía "Reporte de … resuelto", porque la fila sale de **Pendientes** y se desmonta antes del `onSuccess` de `mutate`. Ahora `ReportsPanel` usa `mutateAsync`.

## En qué se apartó del plan

- **Un botón por partida en vez de una bandera por jugador:** la página de la partida tiene tres vistas distintas (mix, serie y sala del matchmaking). Un botón **Reportar a un jugador** con un selector cubre las tres sin tocar cada fila.
- **El estado del reporte va en `viewer.report`**, con `targets` y `done`, calculado por la base (`match_report_state`), en vez de un `can_report` suelto.
- **La sala del matchmaking apunta a la serie `mm`**, que es el padre del mapa jugado. La búsqueda de la sala mira la partida y su padre.
- **Unicidad:** `unique (match_id, reporter_id, reported_id)` simple en vez del índice parcial, por recomendación de `data-architect`: no choca con los del chat y sirve al borrado en cascada. Se sumó el lock por `ref` y el índice del límite diario.
- **Resolución del aviso:** `'accepted'`, porque el `check` de `notifications.resolution` no acepta otro valor nuevo.
- **El baneo del servidor desde un reporte** sigue con el motivo "Reporte de matchmaking: …", aunque el reporte venga de un mix. No se cambió para no tocar los códigos de motivo de los baneos.

## Cómo revertir

1. Base: `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/176_reportes_con_aviso.sql`. Borra los reportes hechos desde una partida sin sala.
2. API y web: revertir el commit y desplegar.
