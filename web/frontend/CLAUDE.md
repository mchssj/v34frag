# CLAUDE.md — frontend (`web/frontend`)

Frontend nuevo de v34frag: SPA con Vite + React 19 + TypeScript. Reemplaza al `index.html` de la raíz del repo, que sigue en producción hasta el corte. Habla **solo con la API** de `web/backend` (nunca con Supabase directo). El contrato está en `docs/frontend/contract.md`.

## Reglas

- **Alcance:** cuando se trabaja en el frontend, solo se modifica `web/frontend/` y la bitácora (abajo). Todo lo demás (`web/backend`, `supabase/`, `server/`, `cloudflare/`, el resto de `docs/`, el `index.html` viejo) **solo se lee y se consulta**. Si el backend necesita un cambio, se anota como pendiente para el equipo de backend.
- **Bitácora:** todo plan que se apruebe se anota en `docs/bitacora/AAAA-MM-DD-nombre-corto/` siguiendo `docs/bitacora/PLANTILLA.md`: `PLAN.md` (el plan aprobado, no se edita después), `DOCUMENTACION.md` y `GUIA_IMPLEMENTACION.md` al terminar, y una fila en `docs/bitacora/README.md`. Ejemplo: `docs/bitacora/2026-10-15-frontend-auth/`.
- **Comentarios:** siempre en español, cortos y solo cuando ayudan a entender algo que no es obvio (una regla de negocio, una decisión de seguridad, un caso borde). Nada de comentarios largos, ni en inglés, ni que repitan lo que el código ya dice.
- **No se editan a mano:** `src/api/schema.d.ts` (`pnpm gen:api`), `src/routeTree.gen.ts` (lo genera el plugin del router) ni `src/components/ui/*` salvo ajustes puntuales (los agrega `shadcn add`).
- **Errores de la API:** se decide qué mostrar según `error.code`, nunca según el texto. Ver `src/api/errors.ts`.
- **Seguridad:** los tokens nunca van en URLs, logs ni mensajes de error. Nada de `dangerouslySetInnerHTML`. Toda redirección que venga de la URL pasa por `safeRedirect`.

## Comandos

Node 24 y pnpm 11 (fijados con mise en `CSSTV/.mise.toml`, fuera del repo).

```bash
pnpm install
pnpm dev          # http://localhost:5173 (necesita VITE_API_URL en .env.local)
pnpm build        # typecheck + build
pnpm test         # Vitest (una vez); pnpm test:watch para modo watch
pnpm test:e2e     # Playwright contra la API real (ver abajo)
pnpm lint
pnpm typecheck
pnpm gen:api      # regenera src/api/schema.d.ts desde la API local (http://localhost:8787)
```

`pnpm gen:api` necesita la API corriendo (`web/backend`, `pnpm dev:node`). Para generar desde un archivo: `pnpm exec openapi-typescript <ruta>/openapi.json -o src/api/schema.d.ts`.

**Pruebas de punta a punta (`e2e/`):** necesitan la API local con Supabase en Docker (`web/backend`: `pnpm db:start` y `pnpm dev:node`) y Chromium (`pnpm exec playwright install chromium`). Playwright levanta el frontend solo. Corren en serie y gastan 9 intentos de login o registro: la API permite 10 por minuto, así que entre dos corridas completas hay que esperar un minuto.

**Datos locales:** la base local puede tener una copia de producción (procedimiento en `docs/bitacora/2026-10-14-replanteo-modelo-datos/pruebas/`, copia en `~/.v34frag/prod-copy/`, fuera del repo). Tiene emails y hashes reales: nunca se copia al repo, a pruebas ni a capturas.

La política de dependencias es la misma que la del backend (`pnpm-workspace.yaml`): solo versiones publicadas hace al menos 7 días y `trustPolicy: no-downgrade`.

## Stack

| Pieza | Uso |
|---|---|
| TanStack Router | Rutas por archivo en `src/routes/`; guardas en `beforeLoad` |
| TanStack Query | Datos del servidor (`/auth/me`, perfil…) y mutaciones |
| Zustand | Solo la sesión (tokens y "Recordarme"), en `src/auth/tokenStore.ts` |
| openapi-fetch + openapi-typescript | Cliente tipado desde la OpenAPI del backend |
| react-hook-form + zod | Formularios |
| shadcn/ui (Radix, preset `b3PBYm`) + Tailwind 4 | Componentes y estilos |
| Vitest + Testing Library + MSW | Pruebas unitarias y de componentes |
| Playwright | Pruebas de punta a punta contra la API real |

## Estructura

```
src/
  api/        schema.d.ts (generado), client.ts (openapi-fetch + authFetch), errors.ts (ApiError y mensajes)
  auth/       tokenStore, refresh, authFetch, queries, guards, permissions (reglas por rol), AuthSync, schemas, callback, redirect
  assets/     imagen del hero (AVIF y WebP)
  components/ ui/ (shadcn), brand/ (piezas propias que usan varios módulos; ver "Componentes comunes"), data-table/ (tablas paginadas con TanStack Table), icons/, illustrations/, theme-provider
  config/     site.ts: datos fijos que la API todavía no expone (servidores, Discord, IP del !claim)
  features/   un módulo por dominio (admin/<sección>, auth, events, landing, maps, matches, mixes, onboarding, player, profile, public, ranking, shell, teams, theme-fx), cada uno con las carpetas de abajo
  lib/        env.ts (VITE_API_URL validada), image.ts (recorte del avatar), useMediaQuery.ts
  routes/     una ruta por archivo; _auth = páginas sin sesión, _app = con sesión, _admin = rol admin
  test/       setup y utilidades de prueba
```

### Carpetas de un módulo (`src/features/<módulo>/`)

Cada módulo usa solo las carpetas que necesita:

| Carpeta | Qué va |
|---|---|
| `api/` | `queries.ts`: queryOptions, claves de caché y mutaciones |
| `types/` | `index.ts`: los alias de `Schemas[...]` y los tipos propios del módulo |
| `components/` | Las piezas que usan las páginas (subcarpetas si un grupo crece, p. ej. `player/components/tabs/`) |
| `pages/` | Lo que renderiza una ruta: una por vista o sub vista |
| `lib/` | Helpers puros (textos, cálculos, esquemas de la URL) y hooks que no son componentes |

- **Pruebas:** van al lado del archivo que prueban (`lib/labels.test.ts`).
- **Imports:** relativos adentro del módulo (`../api/queries`) y con `@/` entre módulos (`@/features/teams/types`).
- **`lib/` no importa de `api/`:** es `api/` el que importa de `lib/`.
- **Lo que usan varios módulos** va en `src/components/brand/`.

### Componentes comunes

Antes de armar algo a mano, se usa shadcn (`components/ui/`) o una de estas piezas. Si hace falta otro aspecto, se ajusta con `className` o con una variante, sin copiar el componente.

| Para | Usar |
|---|---|
| Tarjetas | `Card variant="outline"` (borde, sin relleno) con `radius` `xl`, `tile` o `hero`; `asChild` para otra etiqueta |
| Chips y estados | `Badge` con sus variantes de tono (`win`, `live`, `soft`…), forma y tamaño |
| Filtros en píldoras / segmentados | `FilterChips` / `Segmented` (sobre `ToggleGroup`) |
| Pestañas, vacíos, progreso, atajos | `Tabs`, `EmptyState` (sobre `Empty`), `Progress`, `Kbd` |
| Campos de formulario | `Field`, `FieldLabel`, `FieldDescription`, `FieldError` (ajustados a la escala del proyecto); `AuthField` con react-hook-form |
| Carga y error de una consulta | `QueryState`, `QueryErrorMessage` y `RetryButton` (`brand/QueryState`) |
| Confirmar una acción | `ConfirmDialog` (sobre `AlertDialog`; con frase a escribir o motivo) |
| Explicar para qué sirve un campo | `InfoTip` (la "i" en un círculo, al lado de la etiqueta). **Obligatorio en todo campo de un formulario nuevo** (Daniel, 2026-12-04); los existentes son deuda en `docs/PENDIENTES.md` |
| KPI | `StatTile` |
| Jugador / equipo / tipo de partida | `PlayerAvatar` (e `initialOf`), `TeamCrest`, `KindBadge` y `KIND_LABEL` |

### Tablas

Las listas paginadas por la API usan `components/data-table/` (TanStack Table v9). Las tablas chicas o editables (un mix, las posiciones de un torneo, el catálogo de mapas) quedan con la `Table` de shadcn.

1. Columnas `DataColumn<T>[]` a nivel de módulo (o en un `useMemo` si dependen de datos), con `headClassName` y `cellClassName` (que puede ser una función de la fila). Las que ordenan llevan `accessorKey`, `enableSorting: true` y `header: ({ column }) => <SortHeader column={column} label="…" />`.
2. `useServerTable({ columns, data, total, page, per, onPage, onPer?, sort?, defaultSort?, onSort? })`. Con el estado en la URL: `...urlPaging(search, onChange, DEFAULT_PER)` y `...urlSorting(search, onChange, "elo")`.
3. `<DataTable table query empty />` con `rowLink` (fila que abre algo, con Enter) o `selection` (fila elegida y `SelectButton`), y `stateAs="block"` si el error y el vacío reemplazan la tabla. En Administración, `AdminTable`.
4. `<DataTablePagination table perOptions perLabel />` (o `mode="compact"`).

## Diseño

- **Fuente de verdad:** el handoff `CSSTV/desings/design_handoff_landing_auth/` (README y prototipo `CSSTV.dc.html`). Copy, colores, medidas y estados son finales.
- **Tokens** en `src/index.css`: colores del preset más `--win`; radios `lg` (radius − 2px), `xl` (+4px), `tile` (+2px), `hero` (+6px); `font-mono` = Geist Mono; `animate-live` (se apaga con `prefers-reduced-motion`).
- **`leading-design`:** el diseño deja el `line-height` en `normal`. Va en la raíz de cada vista del handoff (landing, `AuthShell`, aviso del Home) y también ajusta `text-xs`, `text-sm`, etc. Un `leading-*` explícito sigue ganando. En vistas de otro handoff, revisar qué usa el prototipo antes de aplicarlo.
- **Marca CM League:** SVG oficiales del paquete `CSSTV/CM-League-Logo/` en `src/assets/brand/` (versión fondo claro y fondo oscuro de isotipo, wordmark y lockup), mostrados con `BrandMark`, `BrandWordmark` y `BrandLockup` (`components/brand/Brand.tsx`); favicon en `public/` (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`). **No se recolorean ni se estiran:** solo se fija el alto. Mínimos: isotipo 16px, lockup 24px. Son imágenes decorativas, así que el link que las contiene necesita `aria-label`. Las claves internas (`csstv.*`, `csstv-theme`) no se renombran: borrarían sesiones y preferencias. Detalle en `docs/bitacora/2026-10-24-marca-cm-league/`.
- **Tema:** Sistema por defecto, clave `csstv-theme`. `public/theme-init.js` lo aplica antes del render (sin destello).
- **Datos fijos:** lo que la API no expone va en `src/config/site.ts`, nunca suelto en los componentes.
- **Comparar con el prototipo:** capturas con Playwright del prototipo (servido por HTTP) y de `vite preview`, en 1440 y 390 px, claro y oscuro. Medir posiciones, no a ojo.

## Sesión (resumen)

- Tokens Bearer: access de 1 hora y refresh **de un solo uso**. `expires_at` llega en segundos Unix y se guarda en milisegundos.
- "Recordarme" marcado: localStorage. Sin marcar: sessionStorage. Clave `csstv.session`.
- Las pestañas se sincronizan por `BroadcastChannel('csstv:auth')`. Un aviso de revocación solo cierra la sesión de una pestaña si tiene el mismo refresh token.
- La renovación es única: una promesa por pestaña y `navigator.locks` entre pestañas (`src/auth/refresh.ts`).
- `authFetch` renueva antes de que venza, reintenta una vez tras un 401 y, si la renovación falla, reintenta una vez sin `Authorization` (las rutas públicas siguen funcionando).
- El usuario vive en Query (`['auth','me']`), no en Zustand.

## Pendientes

- **Contrato con el backend:** `docs/frontend/contrato/` (decisiones de diseño, por módulo) y la OpenAPI (nombres exactos; manda si no coinciden). Cada vez que se trae una versión nueva del backend: rebase de esta rama y `pnpm gen:api` con la API local levantada.
- **Antes de un rebase, detener `pnpm dev`** y levantarlo de nuevo al terminar. Si Vite queda corriendo, se reinicia con el `vite.config.ts` de los commits viejos que el rebase va reaplicando (sin el `cacheDir` fijo) y crea `web/node_modules/.vite`. Además queda con módulos viejos.
- **Confirmación de email:** el backend manda el link a `FRONTEND_URL` y Supabase vuelve con los tokens en el fragmento de la URL (flujo implicit). El frontend los descarta y pide iniciar sesión (`src/auth/callback.ts`). Falta definir con el backend una página de destino propia y la recuperación de contraseña.
- **Mejora de la sesión:** pasar el refresh token a una cookie `httpOnly; Secure; SameSite=Strict` del dominio de la API (cambio en el backend). El cambio en el frontend queda aislado en `tokenStore` y `refresh`.
- **Roles de la plataforma (por definir con el equipo):** qué roles existen (cuenta: `user`, `organizer`, `admin`; contexto: capitán, miembro, gestor de torneo, quién veta), qué puede hacer cada uno y cómo se asignan. Hasta entonces, no comparar `role` suelto en los componentes. Detalle en `docs/bitacora/2026-10-18-layout-autenticado/PLAN.md`.
- **Catálogo de mapas:** el backend está hecho (replanteo `30`, bitácora `docs/bitacora/2026-10-25-pool-mapas-torneos-pcw/`). En el frontend de esta rama ya están el select de Mixes, las fotos, la pantalla de Administración › Mapas (marcas, orden, versiones, retirada y foto; el `PUT` manda el catálogo completo), el selector del pool en Torneos (`features/admin/events/components/EventForm.tsx`) y en PCW (`features/pcw/components/PublishSheet.tsx`). La pantalla de Administración › Mapas protege el borrador también al cambiar de juego desde la barra superior. Queda pendiente la advertencia de mapas faltantes por servidor: depende de que el plugin informe los `.bsp`. Reglas de Mixes decididas por Daniel el 2026-10-24: `cancel_reason` se muestra tal cual (texto libre) y "Solo donde jugué" sin ficha muestra la lista vacía.
- **Estadísticas de partida:** ya están las pestañas General, Avanzado, Entrada y Clutch en la sala del mix (`features/mixes/`) y en la sala del matchmaking (`features/matchmaking/room/RoomStats.tsx`); el resumen del perfil muestra las jugadas clave (`features/player/components/KeyPlays.tsx`). No implementar otra tarjeta duplicada sin revisar ese bloque.
- **Notificaciones programadas:** `match_soon`, `pcw_soon`, `pcw_expired`, `season_ending`, `vip_expiring` y `match_no_result` tienen texto y link en `features/shell/notifications/lib/model.ts`. `match_no_result` llega a admins y al organizador según el contrato. La segunda etapa del backend/temporizador no se despliega desde el frontend.
- **Ranking de temporada:** la tabla de `features/ranking/pages/PlayersRanking.tsx` ya muestra y permite ordenar por Rating y K/D, además de los equipos. No volver a tratar esas columnas como pendientes.
- **`.env.local`:** en esta copia no existe y sin él `pnpm dev` deja la página en blanco (`VITE_API_URL`). Crearlo desde `.env.example`.
- **Datos que faltan en la API para el diseño** (hoy fijos o sin mostrar): lista en la guía de `docs/bitacora/2026-10-16-frontend-diseno-landing-auth/`.
- **Despliegue (VPS):** configurar una cabecera CSP con `connect-src` limitado a `api.<dominio>`.
