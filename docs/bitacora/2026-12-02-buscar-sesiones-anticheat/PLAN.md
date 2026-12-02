# Plan: buscar y paginar las sesiones del anticheat

> Planeación original. Estado: **propuesta**, aprobada por Daniel el 2026-12-02 ("si, agrega buscador por nick y paginado").

Hoy la pestaña **Sesiones** de Administración › Anticheat muestra solo las 50 más recientes, sin buscador ni páginas. Una sesión vieja de un jugador (por ejemplo rekkenz) no se puede encontrar.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Qué se busca | Parte del nick (`ilike`) o el SteamID exacto | Lo pedido es el nick; el SteamID cuesta una condición más y sirve cuando el nick cambió |
| Formato del listado | El de todos los listados: `?page&per&sort&order` y `{ items, total, page, per, sort, order }` (`lib/list.ts`) | Convención de [`2026-10-15-get-paginacion-filtros`](../2026-10-15-get-paginacion-filtros/), igual que **Quién lo necesita** |
| Orden | Solo `started_at`, de la más nueva a la más vieja | Es el orden de hoy; no se pidió otro |
| `limit`/`offset` | Se reemplazan por `page`/`per` | La única que los usa es la web, que se despliega junto |
| Base | Replanteo `171`: `ac_admin_sessions(p_status, p_q, p_limit, p_offset)` devuelve `{ items, total }` | Cambia la firma y la forma de la respuesta: va junto con la API |

## 1. El flujo completo

```mermaid
sequenceDiagram
  participant W as Web (Sesiones)
  participant A as API
  participant B as Base
  W->>A: GET /admin/anticheat/sessions?status&q&page&per
  A->>B: ac_admin_sessions(status, q, per, offset)
  B-->>A: { items, total }
  A-->>W: { items, total, page, per, sort, order }
```

## 2. Base (replanteo `171`)

- Borra `ac_admin_sessions(text,integer,integer)` y crea `ac_admin_sessions(text,text,integer,integer)`.
- Filtro: `p_q is null or p.nick ilike '%'||p_q||'%' or s.steam_id = p_q`, como `ac_admin_required_accounts`.
- Devuelve `{ items, total }`. Sigue registrando `sessions_read` en `ac_admin_actions` (ahora con `q`).
- Mismos permisos: solo `authenticated` (adentro, `ac_can_review()`).
- Inversa en `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/171_buscar_sesiones_anticheat.sql`.

## 3. API

- `SessionQuery` pasa a `listQuery(['started_at'], { sort: 'started_at', order: 'desc' })` más `status` y `q`.
- La respuesta pasa a `Envelope(AdminSession)`.

## 4. Web

- **Sesiones**: campo **Buscar** (nick o SteamID, con espera de 300 ms), el total, y **Anterior**/**Siguiente** con el `Pager` que ya usa **Quién lo necesita**. Al cambiar el filtro o la búsqueda vuelve a la página 1.

## 5. Manual

- `docs/manual/admin/anticheat.md`, "Revisar una sesión": se busca por nick o SteamID.

## 6. Requisitos antes de empezar

Ninguno.

## 7. Orden de implementación

1. Replanteo `171` e inversa; probarlos con `rollback` sobre la base local.
2. API y tipos.
3. Web.
4. Manual, documentación y guía.
5. Desplegar base, API y web juntas, cuando Daniel lo pida.
