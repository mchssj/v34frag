# El inventario de CS:GO en el perfil y los presets: documentación

## Qué hace

Con el juego **CS:GO** elegido arriba, el perfil de cada jugador tiene la pestaña **Inventario**. Muestra lo que tiene puesto (cuchillo y skins, con stickers, nombre y StatTrak), tal como se ve en los servidores, y todo lo que compró (cuchillos, skins y stickers), de a 30 por página. Lo ve cualquiera, también sin sesión. El dueño lo puede ocultar.

Los VIP pueden **copiar** lo puesto de otro jugador (o lo suyo) como **preset**: un equipo guardado con nombre, hasta 10 por cuenta. Copiar no regala nada. Al usar un preset se pone lo que la cuenta tiene y puede usar, y se lista lo que falta, con su precio, para comprarlo ahí mismo.

Es parte del port de CS:GO (`csgo_port/`): **no está desplegado**. Pedido por Daniel el 2026-12-14.

```mermaid
flowchart TD
  P[Perfil › Inventario] --> V{¿Oculto y no es tuyo?}
  V -- sí --> O[Inventario oculto]
  V -- no --> M[Lo puesto + lo comprado]
  M --> C{¿Copiar como preset?}
  C -- sin VIP --> H[Hazte VIP]
  C -- VIP, menos de 10 --> G[Preset guardado]
  G --> U[Inventario › Presets › Usar]
  U --> T[Se pone lo que tienes]
  U --> F[Lo que falta, con precio]
  F --> B[Comprar] --> U
```

## Qué se ve en el perfil

| Parte | Qué muestra | De dónde sale |
|---|---|---|
| Lo puesto | Cuchillo y skins puestos que la cuenta **puede usar hoy** (`can_use_item`), con desgaste, semilla, nombre, StatTrak (con kills) y los stickers que puede usar | `csgo_visible_loadout(usuario)` |
| Inventario | Lo que tiene (`user_items` vigentes de CS:GO), de un tipo: skins, cuchillos o stickers. De lo más raro a lo menos (`rarity_rank`), de a 30. Cada uno dice si está puesto y si se ve en el juego | `player_csgo_inventory(ficha, tipo, página, por página)` |
| Conteos | Cuántos tiene de cada tipo, para los botones del filtro | Mismo |

- Una ficha **sin cuenta** no tiene inventario: la pestaña no aparece, y la API responde `account: false`.
- **Oculto:** si el dueño apagó "Mostrar mi inventario en el perfil", los demás reciben `hidden: true` y nada más. El dueño lo sigue viendo entero.
- La preferencia se guarda en `user_preferences.preferences->>'csgo_inventory_public'`. Sin la clave, o con cualquier valor que no sea `false`, se ve.

## Presets

Tabla `game_loadout_presets`:

| Columna | Qué es |
|---|---|
| `id` | uuid |
| `user_id` | La cuenta dueña |
| `game` | `csgo` |
| `name` | 1 a 40 caracteres, sin espacios a los costados ni caracteres invisibles |
| `items` | `[{slot, item_id, wear, seed, name_tag, stickers: [{pos, id}]}]` |
| `source_player` | La ficha de donde se copió; `null` si es el equipo propio. Si se borra la ficha, queda `null` |
| `created_at`, `updated_at` | Fechas |

RLS: cada uno ve los suyos. Se escribe solo por funciones.

### Reglas

| Acción | Función | Quién | Reglas |
|---|---|---|---|
| Copiar o guardar | `csgo_preset_save(ficha o null, nombre)` | VIP | Hasta 10. Copia lo puesto que se le ve hoy a esa ficha, sin StatTrak. No se copia de un inventario oculto (salvo el propio). Sin nada puesto, error |
| Listar | `csgo_presets(orden, página, por página)` | Con sesión | `recent` o `name`. Cada artículo trae `owned`, `usable` y `cost` (lo que cuesta hoy a esa cuenta: la oferta de la semana y el precio VIP del cuchillo) |
| Renombrar | `csgo_preset_rename(id, nombre)` | VIP | Solo los propios |
| Borrar | `csgo_preset_delete(id)` | Con sesión, también sin VIP | Solo los propios |
| Usar | `csgo_preset_apply(id)` | VIP | Ver abajo |

### Usar un preset

```mermaid
sequenceDiagram
  participant W as Web
  participant B as Base
  W->>B: csgo_preset_apply(id)
  loop cada lugar del preset
    alt puedes usar el artículo
      B->>B: loadout_set (desgaste y semilla)
      B->>B: stickers que puedes usar (los demás lugares, vacíos)
      B->>B: nombre, si el preset tiene uno
    else no lo tienes
      B->>B: a "lo que falta"
    end
    B->>B: stickers que no tienes, a "lo que falta"
  end
  B-->>W: applied, missing (con precio), loadout
```

- Solo cambian los lugares que trae el preset: las demás armas quedan como estaban.
- El StatTrak de la cuenta no se toca.
- Lo que falta va sin repetir, con `cost`. `null` si ya no está a la venta.

## API

| Ruta | Qué hace |
|---|---|
| `GET /api/v1/players/{id}/csgo/inventory?kind=&page=&per=` | El inventario de una ficha. Sesión opcional. `kind` `skin` (por defecto), `knife` o `sticker`; `per` hasta 100 (por defecto 30) |
| `PUT /api/v1/shop/csgo/inventory/visibility` | `{ public }` |
| `GET /api/v1/shop/csgo/presets?sort=&page=&per=` | Tus presets, con `max` (10) y `vip` |
| `POST /api/v1/shop/csgo/presets` | `{ name, player? }` → 201 |
| `PATCH /api/v1/shop/csgo/presets/{id}` | `{ name }` |
| `DELETE /api/v1/shop/csgo/presets/{id}` | 204 |
| `POST /api/v1/shop/csgo/presets/{id}/apply` | `{ applied, missing, loadout }` |

Los errores de la base llegan con su mensaje: "Los presets son para VIP" (403), "Este jugador ocultó su inventario" (403), "Ya tienes 10 presets: borra uno para guardar otro" (400), "No existe ese preset" (404).

El `id` de la ficha se valida con `z.guid()` (cualquier UUID bien formado), no con `z.uuid()`: las cuentas de prueba de la copia local tienen ids como `00000000-…-0000000c5601`.

## Web

| Archivo | Qué es |
|---|---|
| `features/shop/CsgoParts.tsx` | Nuevo. La imagen de un artículo (`GameImage`), el fondo por rareza (`stage`), el paginador (`Pager`) y la vista de un equipo (`LoadoutShowcase`), que antes estaban en `CsgoPanel.tsx`. La vista previa de la tienda y el perfil usan los mismos |
| `features/shop/CsgoPresets.tsx` | Nuevo. La sección **Presets** del Inventario con CS:GO elegido, el diálogo del nombre (`PresetNameDialog`) y el de lo que falta, con **Comprar** y **Usar otra vez** |
| `features/player/components/tabs/CsgoInventoryTab.tsx` | Nuevo. La pestaña del perfil: el interruptor (solo el dueño), lo puesto con **Copiar como preset** o **Hazte VIP para copiarlo**, y el inventario con filtro y páginas |
| `features/player/components/PlayerTabs.tsx`, `lib/search.ts` | La pestaña `inventario`, solo con CS:GO y si la ficha tiene cuenta. En otro juego, `?tab=inventario` abre el resumen |
| `features/shop/csgo.ts` | `playerInventoryOptions`, `presetsOptions` y las mutaciones |

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Ve el inventario de CS:GO de cualquiera en su perfil y puede ocultar el suyo. Siendo VIP, copia equipos como presets y los usa | [Jugar en CS:GO](../../manual/jugador/jugar-en-csgo.md) (sección "Tu inventario en el perfil y los presets") |
| Capitán, organizador, moderador, admin, streamer, dueño de un servidor externo | Nada distinto de un jugador | — |

## Términos y privacidad

- **Privacidad:** el inventario de CS:GO (lo puesto y lo comprado) se publica en el perfil, para cualquiera, y se puede ocultar. Se guardan los presets (nombre, contenido y de quién se copiaron), que solo ve su dueño; quien fue copiado no se entera. Fecha: 14 de diciembre de 2026.
- **Términos:** los presets son de VIP (hasta 10), copiar no da los artículos y, sin VIP, los presets quedan guardados pero no se usan.

Van en el mismo parche: `PrivacyPage.tsx`, `TermsPage.tsx`, `legal/lib/meta.ts`, `terms/privacidad.html` y `terms/terminos.html`.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Replanteo y su inversa | `csgo_port/supabase/188_inventario_en_perfil.sql`, `csgo_port/supabase/reversas/188_inventario_en_perfil.sql` |
| API, web, manual y legales | `csgo_port/web/inventario_en_perfil.patch` (después de `tienda_csgo_paginas.patch`) |
| Prueba de la base | `pruebas/prueba_188.sql` y `pruebas/salida_prueba_188.txt` |
| Changelog | `CHANGELOG_DISCORD.txt` |
