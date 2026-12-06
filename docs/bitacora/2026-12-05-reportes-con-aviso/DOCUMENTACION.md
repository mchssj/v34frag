# Reportes de jugadores desde cualquier partida, con aviso al staff: documentación

## Qué hace

Un jugador puede reportar a otro con quien jugó una partida, sea de matchmaking, un mix, una PCW o de un torneo. Lo hace desde la página de la partida (`/match/$id`), con el botón **Reportar a un jugador**, hasta 72 horas después de que terminó. Siguen igual la bandera de la sala del matchmaking (24 h) y la denuncia desde el chat del grupo.

Los reportes de jugadores se revisan en Administración › Baneos, pestaña **Jugadores**. Los ven y los resuelven los moderadores y los admins; el soporte no. Antes estaban en Administración › Matchmaking › Reportes y eran solo para el admin.

Todo reporte de un jugador, y toda denuncia de un comentario, de una tierlist o de una imagen, avisa al staff en la campana. Llega un solo aviso por cosa reportada, y se marca resuelto para todos cuando se resuelve el último reporte abierto de esa cosa.

```mermaid
sequenceDiagram
  participant J as Jugador
  participant W as Web (/match/$id)
  participant A as API
  participant B as Base
  participant S as Staff (campana)
  J->>W: Reportar a un jugador
  W->>A: POST /api/v1/matches/{id}/reports
  A->>B: mm_report_match()
  B->>B: match_report_state(): ¿la jugó? ¿< 72 h? ¿el otro tiene cuenta?
  B->>B: insert en mm_reports (con la sala si salió del matchmaking)
  B-->>S: tg_reports_notify: admin_player_report (si no hay uno abierto)
  S->>W: Baneos › Jugadores
  S->>A: POST /api/v1/admin/mm/reports/{id}/resolve
  A->>B: mm_admin_resolve_report()
  B-->>S: sin reportes pendientes de ese jugador → aviso resuelto
```

## Quién puede reportar y a quién

`match_report_state(p_match)` decide y lo devuelve en el detalle de la partida (`viewer.report`):

| Regla | Detalle |
|---|---|
| La jugó | Quien consulta tiene una fila en `match_player_stats` de la partida o de sus juegos vinculados (una serie de torneo o PCW tiene las stats en sus mixes, `parent_match_id`) |
| Plazo | La partida está `finished` y `max(coalesce(played_at, starts_at)) + 72 h` no pasó |
| A quién | Fichas de la partida con cuenta en la web (`players.user_id`), menos la propia: `targets` |
| Ya reportados | Los reportes de quien consulta con ese `match_id`, o con la sala de la partida: `done` |

Si no se cumple, devuelve `null` y la web no muestra el botón.

`mm_report_match(p_match, p_player, p_reason, p_note)` vuelve a validar todo y además:

- Hasta 20 reportes por día por cuenta.
- Uno por reportador, reportado y partida (`mm_reports_match_unico`).
- Si la partida salió de una sala del matchmaking (la sala apunta a la serie `mm`, que es el padre del mapa jugado), el reporte lleva también esa `lobby_id`. Así no se puede reportar dos veces lo mismo, una por la sala y otra por la partida.

## Datos

| Qué | Detalle |
|---|---|
| `mm_reports.match_id` | Nueva, nula, `references matches on delete cascade`. El `check` `mm_reports_origen` pide sala, mensaje o partida |
| `mm_reports_match_unico` | `unique (match_id, reporter_id, reported_id)`. Los del chat tienen `match_id` nulo y no chocan |
| `mm_reports_reporter_dia` | Índice para el límite diario |
| `mm_reports_pendientes` | Índice parcial por `reported_id` de los pendientes, para el aviso |
| `mm_admin_lists('reports')` | Moderadores y admins. Suma `match_id` (la del reporte o la de su sala) y `match_kind` |
| `mm_admin_resolve_report` | Moderadores y admins |

## Avisos

`tg_reports_notify()` corre `after insert or update of status` en las cuatro tablas de reportes. Toma un `pg_advisory_xact_lock` por la `ref`, para que dos reportes o dos resoluciones a la vez no dupliquen ni dejen abierto el aviso.

| Tipo | `ref` | A quién | Link |
|---|---|---|---|
| `admin_player_report` | `admin_player_report:<cuenta reportada>` | Moderadores y admins (`notify_staff_ids()`) | Baneos › Jugadores |
| `admin_comment_report` | `admin_comment_report:<comentario>` | Soporte, moderadores y admins (`notify_support_ids()`, nueva) | Baneos › Comentarios |
| `admin_tierlist_report` | `admin_tierlist_report:<comentario o tierlist>` | Soporte, moderadores y admins | Baneos › Tierlists |
| `admin_media_report` | `admin_media_report:<md5 de la URL>` | Soporte, moderadores y admins | Baneos › Imágenes |

- Con un reporte abierto: si no hay un aviso sin resolver con esa `ref`, se manda.
- Sin ninguno abierto: `notifications_resolve(ref, 'accepted')`.
- `notify()` no le avisa a quien hizo el reporte, aunque sea del staff.
- Los cuatro son de la categoría `admin`.

## Web

| Pieza | Qué hace |
|---|---|
| `ReportPlayerDialog` (`features/matchmaking/ReportDialog.tsx`) | El diálogo común: jugador (si hay más de uno), motivo y nota, con `InfoTip` en cada campo. `ReportDialog`, la bandera de la sala, lo usa con un solo jugador |
| `MatchReportButton` (`features/matches/components/`) | El botón de `/match/$id`. Arma la lista con `reportables()`: `targets` menos `done`, con el alias o el nick del juego |
| `MixMatchRoom` | Pone el botón en las tres vistas: el mix (al lado de la demo), la serie de torneo o PCW (arriba a la derecha) y la sala del matchmaking (`extra`) |
| `ReportsPanel` | Pasa a Baneos › **Jugadores**, con el link a la partida. Sale de Matchmaking |
| `AdminBansPage` | Pestaña **Jugadores** con el número de pendientes, oculta para el soporte |
| `notifications/lib/model.ts` | Texto y link de los cuatro avisos |

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Reporta desde la página de cualquier partida que jugó, hasta 72 h después; lo revisa un moderador o un admin | `jugador/baneos-y-sanciones.md` |
| Capitán | Nada distinto del jugador | — |
| Organizador | Nada | — |
| Soporte | Le llega un aviso con cada comentario, tierlist o imagen denunciados (uno por cosa) | `soporte/borrar-comentarios.md` |
| Moderador | Ve y resuelve los reportes de jugadores en Baneos › Jugadores; le llegan los avisos de reportes y denuncias | `moderador/reportes-de-jugadores.md` (nueva), `moderador/borrar-comentarios.md`, `moderador/revisar-imagenes.md`, `moderador/sanciones-matchmaking.md` |
| Admin | Los reportes pasan de Matchmaking a Baneos › Jugadores; le llegan los avisos | `admin/reportes-matchmaking.md`, `admin/matchmaking.md` |
| Streamer y dueño de un servidor externo | Nada | — |

## Términos y privacidad

- **Términos**, sección 7 (Moderación y baneos): punto nuevo sobre reportar a un jugador, el plazo de 72 horas, quién lo revisa, qué puede hacer y que un reporte falso se sanciona.
- **Privacidad**: punto nuevo sobre los reportes de jugadores, con qué se guarda (quién reporta, a quién, la partida o la sala, el motivo, la nota y cómo se resolvió), que solo lo ven moderadores y administradores y que el reportado no sabe quién fue. Antes no se decía nada de los reportes del matchmaking.
- Fecha de actualización: 5 de diciembre de 2026 (`LEGAL_UPDATED` y los dos `.html`).

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Replanteo | `supabase/replanteo/176_reportes_con_aviso.sql` |
| Inversa | `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/176_reportes_con_aviso.sql` |
| Prueba de la base | `docs/bitacora/2026-12-05-reportes-con-aviso/pruebas/176_en_transaccion.sql` |
| Ruta nueva y `viewer.report` | `web/backend/src/routes/matches.ts`, `web/backend/src/schemas/matches.ts` |
| Guardas del panel | `web/backend/src/routes/mm.ts` |
| Botón y diálogo | `web/frontend/src/features/matches/components/MatchReportButton.tsx`, `web/frontend/src/features/matchmaking/ReportDialog.tsx` |
| Panel | `web/frontend/src/features/matchmaking/admin/ReportsPanel.tsx`, `web/frontend/src/features/admin/bans/pages/AdminBansPage.tsx` |
| Avisos | `web/frontend/src/features/shell/notifications/lib/model.ts` |
