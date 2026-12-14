# Plan: el inventario de CS:GO en el perfil y los presets

> Planeación original. Estado: **aprobado** por Daniel el 2026-12-14 (las cuatro decisiones de abajo las eligió él).

Pedido de Daniel (2026-12-14): "Queremos que se muestre el inventario de skins de cada jugador en su perfil y que los VIP lo puedan copiar y guardar como preset". Es parte del port de CS:GO (`csgo_port/`, rama `feat/csgo-port`): no se despliega nada.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Lo que no tiene comprado quien copia | El preset guarda todo. "Usar" pone lo que tienes y lista lo que falta, con su precio y "Comprar" | Elegido por Daniel. Copiar no regala nada: las skins se siguen comprando una por una |
| Qué se ve en el perfil | Lo puesto (cuchillo y la skin de cada arma, con stickers, nombre y StatTrak) y todo el inventario (cuchillos, skins y stickers), de a páginas | Elegido por Daniel |
| Quién lo ve | Público, también sin sesión. El dueño lo puede ocultar desde la pestaña; oculto, nadie lo ve ni lo copia | Elegido por Daniel. Se guarda en `user_preferences` (como `profile_comments`) |
| Presets | Hasta 10 por cuenta, con nombre (1 a 40 caracteres). Guardan cuchillo, skins, desgaste, semilla, stickers y nombre de cada skin. El StatTrak no se copia | Elegido por Daniel. Los contadores son de cada uno |
| Quién usa presets | Copiar, guardar lo propio, renombrar y usar: siendo VIP. Borrar: siempre | Los presets son de VIP. Si se termina el VIP, quedan guardados |
| Qué se copia de otro | Solo lo que se le ve hoy en el juego (`can_use_item`): lo puesto que ya no puede usar no sale en el perfil ni se copia | El perfil muestra lo que se ve en el servidor |
| "Usar" un preset | Cambia solo los lugares que tiene el preset; las demás armas quedan como estaban. En cada skin tuya del preset pone los stickers que tienes (los que no, quedan vacíos) y el nombre, si el preset tiene uno | Usar un preset no debe borrar lo que no trae |
| Número del replanteo | `188` (`main` llegó al 187; el port usa del 178 al 186) | Va después del 187 |

## 1. El flujo completo

```mermaid
sequenceDiagram
  actor V as VIP
  participant W as Web (perfil)
  participant A as API
  participant B as Base
  V->>W: Abre el perfil de un jugador, juego CS:GO, pestaña Inventario
  W->>A: GET /players/{id}/csgo/inventory
  A->>B: player_csgo_inventory(ficha, tipo, página)
  B-->>W: Lo puesto y una página del inventario (o "oculto")
  V->>W: Copiar como preset (nombre)
  W->>A: POST /shop/csgo/presets {name, player}
  A->>B: csgo_preset_save(ficha, nombre)
  Note over B: VIP, hasta 10, inventario visible
  V->>W: Tienda › Inventario › Presets › Usar
  W->>A: POST /shop/csgo/presets/{id}/apply
  A->>B: csgo_preset_apply(id)
  B-->>W: Lo que se puso y lo que falta (con precio)
  V->>W: Comprar lo que falta (la compra de siempre) y Usar otra vez
```

## 2. Base: replanteo `188_inventario_en_perfil.sql` (y su inversa)

- **Preferencia:** `user_preferences.preferences->>'csgo_inventory_public'` (por defecto visible). `csgo_inventory_public(p_user)` la lee y `set_my_csgo_inventory_public(p_public)` la cambia.
- **`player_csgo_inventory(p_player, p_kind, p_page, p_per)`** (anon y authenticated):
  - Si la ficha no tiene cuenta: `{ "account": false }`.
  - Si el inventario está oculto y no es el dueño: `{ "hidden": true }`.
  - Si no: lo puesto y usable (`slot`, artículo, desgaste, semilla, nombre, StatTrak con kills y stickers), una página de lo que tiene (`user_items` vigentes de CS:GO, del tipo pedido: cuchillos, skins o stickers, de la más rara a la menos) con su nombre y stickers, el total y cuántos hay de cada tipo.
- **Tabla `game_loadout_presets`:** `id`, `user_id`, `game`, `name`, `items` (jsonb, validado al guardar: `slot`, `item_id`, `wear`, `seed`, `name_tag`, `stickers`), `source_player` (la ficha de donde se copió, o null), `created_at`, `updated_at`. RLS: el dueño ve; se escribe solo por funciones.
- **Funciones** (authenticated):
  - `csgo_preset_save(p_player, p_name)`: copia lo puesto y usable de esa ficha (null: lo tuyo). VIP, hasta 10, nombre de 1 a 40 caracteres y el inventario visible (o tuyo).
  - `csgo_presets(p_sort, p_page, p_per)`: los tuyos, cada artículo con su nombre, rareza, si lo tienes, si lo puedes usar y su precio. También el total.
  - `csgo_preset_rename(p_id, p_name)`: siendo VIP. `csgo_preset_delete(p_id)`: siempre.
  - `csgo_preset_apply(p_id)`: siendo VIP. Para cada lugar del preset, si puedes usar el artículo, `loadout_set` con su desgaste y semilla; en las skins, los stickers que tienes y el nombre. Devuelve lo que se puso y lo que falta (artículos que no tienes o que no puedes usar, sin repetir, con su precio).
- **Pruebas:** `pruebas/prueba_188.sql` con `begin;` y `rollback`, sobre la copia local: lo público, lo oculto, la ficha sin cuenta, lo no usable que no sale, los permisos de anon, copiar (VIP, sin VIP, el tope de 10, oculto), usar (con y sin lo comprado), la ida y vuelta con la inversa.

## 3. API (parche `csgo_port/web/inventario_en_perfil.patch`, después de `tienda_csgo_paginas.patch`)

| Ruta | Qué hace |
|---|---|
| `GET /api/v1/players/{id}/csgo/inventory?kind=&page=&per=` | El inventario de una ficha (sesión opcional) |
| `PUT /api/v1/shop/csgo/inventory/visibility` | `{ public }`: mostrar u ocultar el tuyo |
| `GET /api/v1/shop/csgo/presets?sort=&page=&per=` | Tus presets, paginados y ordenados (recientes o por nombre) |
| `POST /api/v1/shop/csgo/presets` | `{ name, player? }`: copiar el de una ficha o guardar lo tuyo |
| `PATCH /api/v1/shop/csgo/presets/{id}` | `{ name }` |
| `DELETE /api/v1/shop/csgo/presets/{id}` | Borrar |
| `POST /api/v1/shop/csgo/presets/{id}/apply` | Usar: lo puesto y lo que falta |

Pruebas unitarias de cada ruta (`test/unit/`), `schema.d.ts` y `db/types.ts` regenerados.

## 4. Web (mismo parche)

- **Perfil, pestaña "Inventario"** (solo con el juego CS:GO elegido y si la ficha tiene cuenta):
  - Lo puesto, como la vista previa de la tienda (el cuchillo en grande y las armas al lado), con stickers, nombre y StatTrak.
  - "Copiar como preset" (VIP con sesión; sin VIP, "Hazte VIP"; en tu perfil, "Guardar como preset").
  - El inventario en tarjetas, con filtro por tipo (Cuchillos, Skins, Stickers) y de a 30 por página.
  - El dueño ve el interruptor "Mostrar mi inventario en el perfil" con su `InfoTip`. Oculto, los demás ven "Este jugador ocultó su inventario".
- **Tienda › CS:GO › Inventario, sección "Presets":** la lista (nombre, de dónde salió, miniaturas), "Guardar lo que tengo puesto", Usar, Renombrar y Borrar. Al usar, un diálogo con lo que falta, su precio y "Comprar".
- Los componentes de imagen y rareza de `CsgoPanel.tsx` se mueven a un archivo compartido para usarlos en el perfil.
- Pruebas de vitest del perfil y de los presets.

## 5. Manual, términos, privacidad y changelog

- Manual: `docs/manual/jugador/jugar-en-csgo.md` (el inventario en el perfil, ocultarlo y los presets) y `docs/manual/jugador/vip.md` si existe la lista de beneficios.
- Privacidad: el inventario de CS:GO (lo comprado y lo puesto) se muestra en el perfil público, y cómo ocultarlo. Términos: los presets son un beneficio VIP y copiar no regala artículos. Van en el mismo parche (las páginas de la web y `terms/*.html`).
- `CHANGELOG_DISCORD.txt` en esta carpeta.

## 6. Requisitos antes de empezar

- Docker Desktop y la Supabase local (`supabase_db_v34frag-api`) arriba, con el port aplicado (178 a 187).
- El ambiente `v34frag-csgoweb` con los parches aplicados.

## 7. Orden de implementación

1. Replanteo 188 y su inversa; aplicarlo en la base local y correr `prueba_188.sql`.
2. API, tipos y pruebas unitarias (`pnpm test`, nunca `test:int`).
3. Web: archivo compartido, pestaña del perfil, presets en la tienda y pruebas.
4. Manual, términos, privacidad y changelog.
5. Armar el parche contra la foto del ambiente y comprobar que entra después de `tienda_csgo_paginas.patch`.
6. README del port (orden para aplicar), `DOCUMENTACION.md`, `GUIA_IMPLEMENTACION.md` y la fila del índice de la bitácora.
