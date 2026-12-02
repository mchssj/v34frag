# Buscar y paginar las sesiones del anticheat: documentación

## Qué hace

La pestaña **Sesiones** de Administración › Anticheat tiene un buscador (parte del nick o SteamID completo) y páginas de 50 sesiones, con el total. Antes mostraba solo las 50 más recientes, sin forma de llegar a las demás.

La búsqueda se combina con el filtro de estado (**Abiertas**, que es el de entrada, **Perdidas**, **Cerradas** o **Todas**). Al cambiar el filtro o lo buscado se vuelve a la página 1. La lista se sigue actualizando cada 15 s.

```mermaid
sequenceDiagram
  participant W as Web (Sesiones)
  participant A as API
  participant B as Base
  W->>A: GET /admin/anticheat/sessions?status&q&page&per=50
  A->>B: ac_admin_sessions(status, q, per, (page-1)*per)
  B->>B: registra sessions_read (con q)
  B-->>A: { items, total }
  A-->>W: { items, total, page, per, sort, order }
```

## Reglas

- **Qué encuentra:** sesiones cuyo nick **actual** del jugador contiene el texto (sin distinguir mayúsculas), o cuyo SteamID es exactamente el texto. Si el jugador se cambió el nick, se busca por el nuevo o por su SteamID.
- **Orden:** de la sesión más nueva a la más vieja (`started_at desc`, desempate por `id`).
- **Tamaño de página:** la web pide 50; la API acepta hasta 100.
- **Registro:** cada lectura sigue quedando en `ac_admin_actions` (`sessions_read`), ahora con lo buscado en `detail.q`.

## Base: `ac_admin_sessions` (replanteo `171`)

`ac_admin_sessions(p_status text, p_q text, p_limit integer, p_offset integer) returns jsonb`: devuelve `{ "items": [...], "total": n }`. `total` cuenta con los filtros aplicados. El texto vacío o en blanco cuenta como sin búsqueda. Solo para quien pasa `ac_can_review()`. Reemplaza a `ac_admin_sessions(text, integer, integer)`, que devolvía la lista sola.

## API

`GET /api/v1/admin/anticheat/sessions`: los parámetros son `page`, `per`, `sort` (solo `started_at`), `order`, `status` y `q`, y responde con el sobre de todos los listados (`lib/list.ts`). Se quitaron `limit` y `offset`.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Admin | Busca sesiones del anticheat por nick o SteamID y pasa de página | `docs/manual/admin/anticheat.md` ("Revisar una sesión") |

Para los demás roles no cambia nada.

## Términos y privacidad

Sin cambios: no se guarda ni se publica ningún dato nuevo de los jugadores (lo buscado queda en el registro interno de lecturas del staff, que ya existía).

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Función de la base | `supabase/replanteo/171_buscar_sesiones_anticheat.sql` |
| Inversa | `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/171_buscar_sesiones_anticheat.sql` |
| Parámetros y respuesta de la API | `web/backend/src/schemas/anticheat.ts` (`SessionQuery`, `AdminSessionList`) |
| Ruta | `web/backend/src/routes/anticheat.ts` |
| Consulta de la web | `web/frontend/src/features/anticheat/queries.ts` (`sessionsOptions`) |
| Pestaña Sesiones | `web/frontend/src/features/admin/anticheat/AdminAnticheatPage.tsx` (`Sessions`), con el `Pager` de `RequiredTab.tsx` |
| Prueba de la base | `pruebas/prueba_171.sql` |
