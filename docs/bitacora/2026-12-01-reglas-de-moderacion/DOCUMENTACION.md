# Reglas de moderación y motivos en el baneo: documentación

## Qué hace

Se publican las **reglas de moderación** en el manual, una página por rol, y se reemplaza el motivo libre del baneo por un **dropdown de 11 motivos** más una descripción opcional. Al elegir motivo, la web muestra el rango recomendado (o, al soporte, "Pásale el caso a un moderador" en los casos graves) y enlaza a las reglas de moderación.

```mermaid
flowchart LR
    U[Soporte / moderador / admin] --> B[Abre BanDialog]
    B --> M[Elige motivo del dropdown]
    M --> H{Hint recomendado}
    H -->|Motivo con rango| V["Recomendado: 1–3 días ·<br/>Ver reglas"]
    H -->|Soporte, caso grave| P["Pásale el caso<br/>a un moderador"]
    M --> D["Descripción<br/>(opcional, salvo Otros)"]
    D --> G[POST /admin/bans]
    G --> R[Base: reason = label + : + description]
    R --> L[ban_list expone<br/>reason_code, description, reason]
    L --> T[Tabla: chip del motivo + descripción debajo]
```

Las reglas se escribieron a partir del doc colaborativo de Claude.ai que Daniel editó el 2026-12-01, y quedan congeladas en `pruebas/reglas-doc.md` como referencia.

## Páginas del manual

| Rol | Página | Qué cubre |
|---|---|---|
| Jugador | [`jugador/reglas-de-convivencia.md`](../../manual/jugador/reglas-de-convivencia.md) | Principios, escala de sanciones, faltas, agravantes/atenuantes, reincidencia y tabla resumen. Sin proceso interno ni reglas del equipo |
| Soporte | [`soporte/reglas-de-moderacion.md`](../../manual/soporte/reglas-de-moderacion.md) | Enlace a la de jugador + proceso, evidencia, cuándo pasar el caso a un moderador y la lógica del dropdown y el hint |
| Moderador | [`moderador/reglas-de-moderacion.md`](../../manual/moderador/reglas-de-moderacion.md) | Enlace a la de soporte + las reglas internas del equipo de moderación |

El filtro por sección del `/help` ya alcanza: soporte ve `jugador/` y `soporte/`; moderador suma `moderador/`; admin lo ve todo.

## Catálogo de motivos (replanteo 170)

Fijo, en tres lugares que deben coincidir: la base (`ban_reason_label`, códigos y labels), el backend (`web/backend/src/lib/ban-reasons.ts`, solo los códigos) y el frontend (`web/frontend/src/features/admin/bans/lib/ban-reasons.ts`, códigos, labels y recomendados). Si más adelante se quiere editar desde Administración, se pasa a tabla.

| Código | Label | Rango recomendado | Si es soporte |
|---|---|---|---|
| `trolling` | Trolear / sabotaje | 1–12 h · 2–7 días grave | Lo maneja soporte |
| `insults_minor` | Insultos leves | Mute 10–30 min · ban 1–3 días | Lo maneja soporte |
| `insults_major` | Insultos graves | 3–7 días · 7–15 días reincidencia | Pasa a moderador |
| `toxicity` | Toxicidad sostenida | Mute 30 min – 2 h · ban 1–3 días | Lo maneja soporte |
| `abandon` | Abandono de partida | Gag + ban 1–3 días | Lo maneja soporte |
| `no_mic` | Sin comunicarse en competitivo | Ban 1 h · 12–24 h reincidencia | Lo maneja soporte |
| `cheats` | Cheats confirmados | Permanente | Pasa a moderador |
| `ban_evasion` | Evasión de ban | Permanente | Pasa a moderador |
| `boosting` | Boosting / venta de cuenta | 15–30 días · permanente reincidencia | Pasa a moderador |
| `doxxing_threats` | Doxxing o amenazas reales | 30 días o permanente | Pasa a moderador |
| `other` | Otros | — | Lo maneja soporte (con descripción) |

## Base de datos

Replanteo `170_motivos_de_baneo.sql`.

**Columnas nuevas en `bans`:**

| Columna | Tipo | Qué guarda |
|---|---|---|
| `reason_code` | `text` (nullable, CHECK con los 11 códigos) | Motivo del dropdown. `null` en los bans anteriores al replanteo y en los que llegan por `!ban` del juego |
| `description` | `text` (nullable, ≤ 200) | Detalle libre. Puede ir solo (sin `reason_code`), cuando el admin escribe texto puro, o acompañando a un código |
| `reason` | `text` (ya existía) | Lo que ve el jugador: la base lo compone con `ban_compose_reason(code, description)` |

**Funciones nuevas:**

- `ban_reason_label(code text)` → label del código en español. `null` si el código no está en la lista.
- `ban_compose_reason(code text, description text)` → texto público. `null` si los dos vienen vacíos.

**Funciones cambiadas:**

- `ban_create(p_player, p_steam, p_reason_code, p_description, p_expires)`: firma nueva (ya no toma `p_reason`). Valida y compone `reason`.
- `ban_update(p_id, p_reason_code, p_description, p_expires, p_permanent)`: firma nueva. `null` en `p_reason_code` o `p_description` = no se toca; `''` en `p_description` = se borra. Si se toca uno de los dos, recompone `reason`.
- `ban_insert`: suma dos parámetros opcionales (`p_reason_code`, `p_description`) y los guarda tal como vienen. `csstv_ban_add` del plugin los sigue pasando en `null`.
- `ban_list`: expone `reason_code` y `description`.

Los baneos anteriores al replanteo (`reason_code = null`) quedan intactos. Al abrir uno en el BanDialog para cambiarlo, el dropdown aparece vacío y su `reason` se carga en el campo de descripción, así quien lo edita puede completar el motivo sin perder el texto que ya estaba.

## Backend

| Archivo | Cambio |
|---|---|
| `web/backend/src/lib/ban-reasons.ts` | Los 11 códigos (`BAN_REASON_CODES`) para validar. El texto lo arma la base |
| `web/backend/src/schemas/bans.ts` | `BanCreate` y `BanPatch` suman `reason_code` (enum) y `description` (≤ 200). `Ban` expone `reason_code` y `description`. `BanCreate` valida que venga al menos uno de `reason_code` o `description`, y que con `other` la descripción no quede vacía. `BanLift.reason` sigue libre |
| `web/backend/src/services/bans.ts` | `BAN_FIELDS` suma `reason_code, description`. `toBan` las pasa al envelope |
| `web/backend/src/routes/bans.ts` | Las rutas `POST /admin/bans` y `PATCH /admin/bans/{id}` reciben los dos campos y los pasan a la RPC. La base compone `reason` |
| `web/backend/src/db/types.ts` | Firmas de `ban_create`, `ban_update` y `ban_insert` actualizadas a mano (al no haber Supabase local en esta sesión, no se pudo `pnpm db:types`). Correr al desplegar |

## Frontend

| Archivo | Cambio |
|---|---|
| `web/frontend/src/api/schema.d.ts` | Shape de `Ban`, `BanCreate` y `BanPatch` actualizados a mano (al no haber Supabase local, no se pudo `pnpm gen:api`). Correr al desplegar |
| `web/frontend/src/features/admin/bans/lib/ban-reasons.ts` | Catálogo propio del frontend: labels, rango recomendado y "pasá a un moderador" para los motivos que recomiendan permanente |
| `web/frontend/src/features/admin/bans/components/BanDialog.tsx` | `<Select>` para elegir motivo, `<Textarea>` pasa a "Descripción (opcional)", `<Alert>` con el recomendado y link a la página del manual del rol. `submit` manda `reason_code` + `description`. Al editar, carga `ban.reason_code` y `ban.description` (o `ban.reason` como descripción si el ban es viejo) |
| `web/frontend/src/features/admin/bans/pages/AdminBansPage.tsx` | Columna **Motivo**: chip con el label del `reason_code` si lo hay, descripción debajo. Los bans viejos (`reason_code = null`) siguen mostrando el texto puro |

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Ve la página nueva **Reglas de convivencia** en Ayuda | `jugador/reglas-de-convivencia.md` (nueva) |
| Capitán | Lo del jugador | — |
| Organizador | Lo del jugador | — |
| Soporte | Lo del jugador + **Reglas de moderación** (proceso y evidencia). El BanDialog pasa a motivo del dropdown + descripción, con hint recomendado y aviso "Pasá el caso a un moderador" en los motivos que lo ameritan (cheats, evasión, doxxing, insultos graves, boosting) | `soporte/reglas-de-moderacion.md` (nueva) · `soporte/banear-jugador.md` (pasos 3 y 4 actualizados) |
| Moderador | Lo del soporte + **Reglas del equipo de moderación** (las internas). El BanDialog es el mismo, sin el aviso de "pasar a un moderador" | `moderador/reglas-de-moderacion.md` (nueva) · `moderador/banear-jugador.md` (pasos 3 y 4 actualizados, nota sobre bans viejos) |
| Admin | Lo mismo que el moderador | — |
| Streamer | Lo del jugador | — |
| Dueño de un servidor externo | Lo del jugador | — |

## Términos y privacidad

**Sin cambios.** El replanteo no agrega datos nuevos que se guarden o publiquen, servicios externos, plazos de retención, sanciones nuevas ni pagos. Los motivos y las sanciones ya aparecen en `terms/terminos.html` y `web/frontend/src/features/legal/pages/TermsPage.tsx` en forma general ("faltas graves", "troleo", "cheats", "acumulación de reportes").

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Fuente de las reglas | `docs/bitacora/2026-12-01-reglas-de-moderacion/pruebas/reglas-doc.md` |
| Páginas del manual | `docs/manual/jugador/reglas-de-convivencia.md`, `docs/manual/soporte/reglas-de-moderacion.md`, `docs/manual/moderador/reglas-de-moderacion.md` |
| Replanteo + prueba + inversa | `supabase/replanteo/170_motivos_de_baneo.sql`, `docs/bitacora/.../pruebas/prueba_170.sql`, `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/170_motivos_de_baneo.sql` |
| Catálogo del backend | `web/backend/src/lib/ban-reasons.ts` |
| Catálogo del frontend | `web/frontend/src/features/admin/bans/lib/ban-reasons.ts` |
| Dialog de baneo | `web/frontend/src/features/admin/bans/components/BanDialog.tsx` |
| Pruebas del backend | `web/backend/test/unit/bans-routes.test.ts`, `web/backend/test/unit/support-routes.test.ts` |
| Prueba del BanDialog | `web/frontend/src/features/admin/bans/components/BanDialog.test.tsx` |
