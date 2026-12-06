# Plan: reportes de jugadores desde cualquier partida, con aviso al staff

> Planeación original. Estado: **propuesta**, pendiente de aprobación.

Pedido por Daniel el 2026-12-05. Hoy se puede reportar a un jugador solo desde la sala del matchmaking (o desde un mensaje del chat del grupo), los reportes los ve solo el admin (Administración › Matchmaking › Reportes) y ninguno avisa a nadie. Las denuncias de comentarios, de tierlists y de imágenes llegan a Administración › Baneos, pero tampoco avisan. El único reporte que avisa al staff es el del nombre de un equipo (replanteo `173`).

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Desde dónde se reporta a un jugador | Desde la página de una partida (`/match/$id`) de cualquier tipo: matchmaking, mix, PCW o torneo. Sigue funcionando la bandera de la sala del matchmaking y la denuncia desde el chat del grupo. **No** desde el perfil | Daniel: reportar solo por lo que pasó en una partida |
| Quién puede reportar | Quien jugó esa partida y a otro que también la jugó. Los dos tienen que aparecer en `match_player_stats` de la partida (por cualquiera de sus SteamID) | Evita reportes de gente que no estuvo |
| Hasta cuándo | 72 h después de que terminó la partida | Las 24 h de la sala del matchmaking quedan cortas para un mix o un torneo, porque a veces el reporte sale de ver la demo. Si Daniel prefiere otro plazo, es un número |
| Cuántos | Uno por reportador, reportado y partida, como hoy por sala | Igual que el matchmaking |
| Jugadores sin cuenta en la web | No se pueden reportar: no tienen botón | `mm_reports.reported_id` es una cuenta, y la exclusión del matchmaking también. Abrirlo a fichas sin cuenta es otro cambio (el baneo del servidor sí sale de la ficha) |
| Dónde se guardan | En la misma tabla `mm_reports`, con una columna nueva `match_id` | El panel, la resolución y las sanciones ya funcionan sobre esa tabla |
| Reporte de una partida del matchmaking | Si la partida salió de una sala, el reporte se guarda con esa `lobby_id` y la misma regla de unicidad | Así no se reporta dos veces lo mismo, una por la sala y otra por la partida |
| Quién ve y resuelve los reportes de jugadores | Moderador y admin | Daniel, 2026-12-05. Cambia la decisión del 2026-11-03 (replanteo `68`, solo admin) |
| Panel | Se pasa a Administración › Baneos, junto a las otras denuncias. Sale de Administración › Matchmaking | El moderador ya entra a Baneos y no al Matchmaking. Queda un solo lugar con todos los reportes. El soporte entra a Baneos pero no ve este panel |
| Avisos de reportes de jugadores | A moderadores y admins (`notify_staff_ids()`) | Son los que los resuelven |
| Avisos de denuncias de comentarios, tierlists e imágenes | A soporte, moderadores y admins (helper nuevo `notify_support_ids()`) | Daniel, 2026-12-05: el soporte ya las revisa |
| Avisos agrupados | Un aviso por cosa reportada (el jugador, el comentario o la imagen), no por reporte. Si ya hay un aviso sin resolver con esa referencia, no se manda otro | 10 denuncias del mismo comentario no llenan la campana del staff |
| Cierre de los avisos | Cuando ya no queda ningún reporte abierto de esa cosa, el aviso se marca resuelto para todos (`notifications_resolve`) | Igual que `admin_team_name_report` |
| Cómo se engancha | Triggers `after insert or update` en `mm_reports`, `profile_comment_reports`, `tierlist_reports` y `profile_media_reports` | No se tocan las funciones que crean ni las que resuelven: cubre también la sala y el chat del grupo |

## 1. El flujo completo

```mermaid
sequenceDiagram
  participant J as Jugador
  participant W as Web (/match/$id)
  participant A as API
  participant B as Base
  participant S as Staff (campana)
  J->>W: Bandera junto a otro jugador
  W->>A: POST /api/v1/matches/{id}/reports
  A->>B: mm_report_match()
  B->>B: ¿jugaron los dos? ¿< 72 h? ¿no repetido?
  B->>B: insert en mm_reports (match_id y lobby_id si salió de una sala)
  B-->>S: trigger: aviso admin_player_report (si no hay uno abierto de ese jugador)
  S->>W: Abre Administración › Baneos › Reportes de jugadores
  S->>A: Resolver (descartar, advertir, excluir o banear)
  A->>B: mm_admin_resolve_report()
  B-->>S: trigger: sin reportes abiertos de ese jugador → aviso resuelto
```

```mermaid
stateDiagram-v2
  [*] --> SinAviso
  SinAviso --> AvisoAbierto: primer reporte abierto
  AvisoAbierto --> AvisoAbierto: más reportes (no se manda otro)
  AvisoAbierto --> SinAviso: se resolvió el último abierto (aviso resuelto)
```

## 2. Base de datos (replanteo `176`)

Archivo `supabase/replanteo/176_reportes_con_aviso.sql`, después de la `175`, con su inversa en `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/`. Antes de escribirlo se consulta al subagente `data-architect`.

1. **`mm_reports.match_id`** (`uuid`, `references matches(id) on delete cascade`, nulo). El `check` `mm_reports_sala_o_mensaje` pasa a pedir `lobby_id`, `message` o `match_id`. Índice único parcial `(match_id, reporter_id, reported_id) where lobby_id is null and match_id is not null` (los de sala siguen con su `unique` de siempre).
2. **`mm_report_match(p_match uuid, p_player uuid, p_reason text, p_note text)`**: valida que la partida terminó hace menos de 72 h, que el que reporta y el reportado están en `match_player_stats` (con `users_of_steam`) y que no son la misma cuenta. Si la partida salió de una sala (`mm_lobbies.match_id`), guarda también esa `lobby_id`. Mensaje claro si ya lo reportó. Límite de 20 reportes por día por cuenta, como las denuncias de comentarios.
3. **Permisos**: `mm_admin_resolve_report` y `mm_admin_lists('reports')` vuelven a `is_moderator()` (deshace el punto 1 del `68`, con `pg_temp.reemplazar`). `mm_admin_lists('reports')` suma `match_id` y el tipo de la partida.
4. **`notify_support_ids()`**: soporte, moderador y admin. Mismos permisos que `notify_staff_ids()`.
5. **Tipos de aviso nuevos**, en `notification_category` como `admin`:
   - `admin_player_report` (ref `admin_player_report:<user_id>`): datos `player` (`player_ref`), `reason` y `match` (`match_ref`) o sala.
   - `admin_comment_report` (ref `admin_comment_report:<comment_id>`), `admin_tierlist_report` (ref `admin_tierlist_report:<id de lo denunciado>`) y `admin_media_report` (ref `admin_media_report:<jugador>:<tipo>`): datos mínimos para el texto (autor o dueño y motivo).
6. **Triggers** en las cuatro tablas: al insertar uno abierto, si no hay un aviso sin resolver con esa ref, `notify(...)`. Al pasar a resuelto, si no queda ninguno abierto de esa cosa, `notifications_resolve(ref, 'done')`.
7. `notify pgrst, 'reload schema'`.

## 3. API (`web/backend`)

- `POST /api/v1/matches/{id}/reports` (`requireUser`), cuerpo `{ player_id, reason, note? }` con los mismos motivos que el matchmaking (`afk`, `toxic`, `cheat`, `abandon`, `other`). Va en `routes/matches.ts`.
- `GET /api/v1/admin/mm/reports` y `POST /api/v1/admin/mm/reports/{id}/resolve`: `requireAdmin` → `requireModerator`. Las exclusiones (`DELETE /admin/mm/bans/{id}`) quedan como están.
- El detalle de la partida dice, para quien la jugó, si todavía puede reportar (`can_report`) y a quién ya reportó, para pintar la bandera como en la sala.
- `NOTIFICATION_CATEGORIES` y tipos de aviso nuevos en `schemas/`.
- `db/types.ts` regenerado. Pruebas unitarias de la ruta nueva y del cambio de guarda.

## 4. Web (`web/frontend`)

- `ReportDialog` se generaliza para recibir la función que manda el reporte (sala o partida), sin copiarlo.
- En la página de la partida (`MixMatchRoom` y la de serie de torneo o PCW), la bandera al lado de cada jugador con cuenta, solo para quien jugó y dentro de las 72 h.
- `ReportsPanel` pasa de Administración › Matchmaking a Administración › Baneos (como `CommentReportsPanel`), visible para moderador y admin, no para soporte. Cada reporte muestra el link a la partida o a la sala. Se quita la pestaña "Reportes" del Matchmaking.
- `features/shell/notifications/lib/model.ts`: texto y link de los cuatro avisos nuevos (al panel que corresponde en Baneos).
- `pnpm gen:api`, pruebas de componentes del diálogo y del panel, y `InfoTip` en el campo de nota.

## 5. Manual, términos, privacidad y changelog

- Manual: `jugador/` (reportar a un jugador desde una partida: página nueva o la de baneos y sanciones), `admin/reportes-matchmaking.md` (pasa a Baneos y suma partidas), una página nueva `moderador/reportes-de-jugadores.md`, y en `soporte/` y `moderador/` la línea de que las denuncias ahora avisan.
- **Privacidad** (`PrivacyPage.tsx` y `terms/privacidad.html`): hoy no dice nada de los reportes de jugadores. Se agrega qué se guarda (quién reporta, a quién, la partida, el motivo y la nota), que los ven moderadores y admins y que el reportado no ve quién lo reportó.
- **Términos**: revisar la parte de sanciones. Un reporte falso se sanciona (lo dice el diálogo); si los términos no lo dicen, se agrega.
- `CHANGELOG_DISCORD.txt` con la versión siguiente a la de la portada.

## 6. Requisitos antes de empezar

- Base local con Docker (`web/backend`: `pnpm db:start`) y la API local, para `gen:api` y las pruebas.
- Nada nuevo para instalar.

## 7. Orden de implementación

1. Consultar a `data-architect` con el punto 2.
2. Replanteo `176` y su inversa. Aplicarlo en la base local y probar el reporte desde una partida de cada tipo, el aviso único y su cierre.
3. API: ruta nueva, guardas, tipos y pruebas.
4. Web: diálogo, bandera en la partida, panel en Baneos, avisos y pruebas.
5. Manual, privacidad, términos y changelog.
6. `DOCUMENTACION.md`, `GUIA_IMPLEMENTACION.md` y fila del README de la bitácora.
7. Desplegar (base, API y web) solo cuando Daniel lo pida, y en las ramas que dice el `CLAUDE.md`: la base y la API también en `feat/frontend-fase-1` y `feat/mm-claim-en-sala`, porque tocan el matchmaking.
