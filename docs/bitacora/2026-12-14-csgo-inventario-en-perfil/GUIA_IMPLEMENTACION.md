# El inventario de CS:GO en el perfil y los presets: guía de implementación

Hecho el 2026-12-14 en el worktree `v34frag-csgoport` (rama `feat/csgo-port`), probado en el ambiente `v34frag-csgoweb` contra la Supabase local. **No se desplegó nada** (Daniel: "no despliegues nada de csgo aún").

## Qué se hizo

1. **Replanteo `188_inventario_en_perfil.sql`** y su inversa. Aplicado en la base local, con la ida y vuelta: aplicar, revertir y comparar el esquema (`pg_dump -s`) dio idéntico, salvo el token aleatorio de `\restrict`.
2. **API** (`shop-csgo.ts`, `schemas/skins.ts`, `db/types.ts`) con las 7 rutas y `test/unit/csgo-inventory-routes.test.ts`.
3. **Web:** `CsgoParts.tsx` (lo compartido, sacado de `CsgoPanel.tsx`), `CsgoPresets.tsx`, la pestaña `CsgoInventoryTab.tsx` y sus pruebas, `schema.d.ts` regenerado.
4. **Manual** (`jugar-en-csgo.md`), **privacidad y términos** (web y `.html`, con la fecha del 14 de diciembre) y `CHANGELOG_DISCORD.txt`.
5. **Parche** `csgo_port/web/inventario_en_perfil.patch`, armado contra una foto del ambiente tomada antes de empezar (un índice de git aparte, sin tocar el del worktree), y el README del port con el orden.

## Cambios respecto del plan

- **Los errores de negocio van con `P0001`** (el código por defecto de `raise exception`), no con `22023`, que la API no traduce y habría dado 500.
- **El `id` de la ficha se valida con `z.guid()`**, no con `z.uuid()`: la cuenta de QA `csgo_prueba` tiene el id `00000000-0000-0000-0000-0000000c5601`, que no es un UUID v4.
- **La pestaña no aparece si la ficha no tiene cuenta** (`has_account` de la ficha), además del aviso "Sin inventario" si se llega por la URL.
- **Los presets van en Inventario con CS:GO elegido** (la página `/inventory`), dentro del panel de CS:GO, debajo de la cabecera.
- **`docs/manual/jugador/vip.md` no existe**, y la lista de beneficios VIP de la web no nombra las skins: no se tocó.

## Pruebas

| Qué | Resultado |
|---|---|
| `pruebas/prueba_188.sql` (base local, todo en `begin`/`rollback`) | 19 comprobaciones en `t`, ninguna en `f`, y los errores esperados: "Los presets son para VIP", "Ya tienes 10 presets…", "El nombre del preset va de 1 a 40 caracteres", "Este jugador ocultó su inventario", "Tipo inválido", "Van de 1 a 100 por página" y `permission denied` de anon en `csgo_presets`, `csgo_preset_save` y `csgo_inventory_public`. Salida en `salida_prueba_188.txt` |
| API `pnpm test` | 824 pasaron (62 archivos), con las 15 nuevas |
| API en vivo (`pnpm dev:node`) | `GET /api/v1/players/<csgo_prueba>/csgo/inventory?per=2` devolvió lo puesto, 2 de 7 skins y los conteos (7 skins, 2 cuchillos, 3 stickers) |
| Web: `tsc`, `eslint` y `vitest run` | Limpio; 965 pasaron (161 archivos), con `CsgoInventoryTab.test.tsx` (5) y `CsgoPresets.test.tsx` (4). Términos y privacidad, de nuevo después de cambiarlos: 4 pasaron |
| Recorrido en el navegador (Playwright sin pantalla, una prueba temporal ya borrada) | `csgo_sinvip` ve el inventario de `csgo_prueba` con "Hazte VIP para copiarlo" y el filtro de Stickers. `csgo_prueba` guarda su equipo como preset desde su perfil, lo ve en Inventario ("Tienes 4 de 4"), lo usa y lo borra: la tabla de presets quedó vacía. Las respuestas 400 de ese recorrido son de rutas que ya existían (clips, tierlists, muro, visitas, amigos y cosméticos), que validan el id con `z.uuid()` y rechazan el de la cuenta de prueba `…0c5601`; no son de este cambio |

## Para desplegar (cuando Daniel lo pida)

1. Base: después del 187 y del resto del port (178 a 186), `188_inventario_en_perfil.sql`, en una transacción, primero con `rollback`.
2. Web y API: `git apply csgo_port/web/inventario_en_perfil.patch` después de `tienda_csgo_paginas.patch`. Desplegar desde un árbol limpio.
3. No toca los servidores de juego ni `cml_skins`: el servidor sigue leyendo lo puesto con `csstv_loadout`.
4. Publicar `CHANGELOG_DISCORD.txt` con su versión.
