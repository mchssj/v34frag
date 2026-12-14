# Nombre, StatTrak y stickers en las armas de CS:GO: guía de implementación

## Estado

Probado el 2026-12-03 y el 2026-12-04 en una copia local de la base, con bots en un servidor de CS:GO local (con PTaH) y en una copia de `web/`. **Sin aplicar ni desplegar:** va después del 179, que espera el visto bueno de Daniel.

### Stickers por skin (2026-12-13)

Pedido por Daniel al probar la tienda en la web local: los stickers iban por arma (solo en la skin puesta, y cada uno comprado en un solo lugar). Decidió que un sticker se compra una vez y va en todas las skins que quieras.

- **Base:** cambió el `182` en el lugar (no está aplicado en producción). En la base local (que ya lo tenía) se aplicó solo la diferencia: quitar la restricción `game_item_stickers_user_id_sticker_id_key`, reemplazar `set_my_item_stickers` y crear `my_item_mods`. Prueba: `pruebas/prueba_stickers_por_skin.sql` (con `begin` y `rollback`), salida en `pruebas/salida_prueba_stickers_por_skin.txt`: los 5 grupos bien. También se actualizó `prueba_182.sql` (repetir un sticker en una skin ya no da error; Lucky 13 queda en la AK y en la AWP).
- **Web:** `csgo_port/web/stickers_por_skin.patch`, después de `186_todo_por_juego_3b.patch`. API `tsc` y `shop-csgo-routes.test.ts` (14), web `tsc`, eslint, prettier y las pruebas de la tienda (59, con una nueva: ajustar una skin que no tienes puesta y repetir un sticker).
- **Plugin:** sin cambios. `csstv_loadout` ya mandaba los stickers de la skin puesta, y ahora cada skin tiene los suyos.

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/supabase/182_nombre_stattrak_stickers.sql` | Nuevo: replanteo 182 |
| `csgo_port/supabase/reversas/182_nombre_stattrak_stickers.sql` | Nuevo: su inversa |
| `csgo_port/skins/catalogo.mjs` | Suma los stickers y sus precios; genera `catalogo_stickers.sql` |
| `csgo_port/skins/imagenes.mjs` | Cuarto argumento `stickers` (solo stickers) y tamaño por imagen |
| `csgo_port/skins/catalogo_stickers.sql`, `catalogo_csgo.json`, `img/csgo-sticker-*.webp` | Generados: 6945 stickers (con los autógrafos) |
| `csgo_port/scripting/cml_skins.sp`, `csgo_port/plugins/cml_skins.smx` | 1.2.0: nombre, StatTrak, stickers y `csstv_stattrak` |
| `csgo_port/scripting/include/PTaH.inc`, `csgo_port/extensions/…/PTaH*` | PTaH 1.1.4, de su release oficial |
| `csgo_port/pruebas/fase3_skins.sp` | `sm_prueba_matar` y `sm_prueba_fin_ronda` |
| `csgo_port/web/182_nombre_stattrak_stickers.patch` | API (`routes/shop-csgo.ts`, `schemas/skins.ts`, `db/types.ts`, `test/unit/shop-csgo-routes.test.ts`) y web (`CsgoPanel.tsx`, `csgo.ts`, `csgo.test.tsx`, `api/schema.d.ts`) |
| `csgo_port/README.md` | Sección "Nombre, StatTrak y stickers (replanteo 182)" |
| `pruebas/c182.sh`, `pruebas/prueba_182.sql`, `pruebas/salida_prueba_172.txt` | La copia de la base y su prueba |

## Despliegue (no hecho)

Después de lo del 179 y en este orden, cuando Daniel apruebe:

1. **Base:** `csgo_port/supabase/182_nombre_stattrak_stickers.sql` y después `csgo_port/skins/catalogo_stickers.sql`.
2. **API y web:** `git apply csgo_port/web/182_nombre_stattrak_stickers.patch` (después de `tienda_csgo_vista_previa.patch`), y copiar `csgo_port/skins/img/*` a `web/frontend/public/csgo/`.
3. **Cada servidor de CS:GO** (hoy no hay ninguno):
   1. `PTaH.ext.2.csgo.dll` (Windows) o `.so` (Linux) a `addons/sourcemod/extensions/`, y `PTaH.games.txt` a `addons/sourcemod/gamedata/`;
   2. `cml_skins.smx` 1.2.0 a `addons/sourcemod/plugins/`;
   3. cambiar de mapa (no recargar con una partida en curso).
4. **El mismo commit:** la página de la tienda del manual, términos y privacidad (ver la documentación) y el changelog con su número de versión.

## Pruebas

### Base (copia local `c182`, PostgreSQL 17, `pruebas/prueba_182.sql`)

Todo dio lo esperado (`pruebas/salida_prueba_172.txt`):

- sin VIP no se compran stickers; siendo VIP sí, con monedas VIP;
- el nombre: de 21 caracteres, con comillas o con `%` (error);
- las skins se personalizan siendo VIP (como se usan); los cuchillos, sin VIP;
- los stickers: 4 como mucho, sin repetir, solo propios, solo en skins de arma; pasar uno de un arma a otra;
- las líneas `T`, `N` y `X` de `csstv_loadout`;
- `csstv_stattrak`: suma en la skin del cuchillo y, si no tiene StatTrak, en el cuchillo; apagado no suma y guarda el contador; valores fuera de 1 a 100 se ignoran;
- al terminar el VIP los stickers no llegan al servidor;
- permisos: `anon` no puede llamar a `set_my_*` ni leer las tablas;
- los stickers no aparecen en la tienda de siempre;
- ida y vuelta con la inversa: idéntica.

### Plugin (servidor local de CS:GO, bots, PTaH 1.1.4)

- Con `cml_skins_fake`: la AK-47 Asiimov con el nombre "La Bestia", StatTrak 5 (calidad 9) y stickers en los lugares 0 y 2 (leídos de vuelta con PTaH); el Karambit Fade con el nombre "Filo", StatTrak y calidad 3 (★).
- Con `sm_prueba_matar`: 5 kills contra el otro equipo subieron el contador de 5 a 10 en el momento; las 4 contra compañeros no contaron. Con `sm_prueba_fin_ronda` mandó `"p_kills":{"weapon_ak47":5}`.

### Web (copia de `web/`)

`tsc` de la API y de la web, ESLint, 56 pruebas de la tienda (dos nuevas: la pestaña Stickers y "Ajustar: nombre, StatTrak y un sticker en la AK") y 8 unitarias de la API (dos de leer de a 1000: 2500 stickers en 3 pedidos y el selector de armas con 1623 skins). Capturas con datos de ejemplo: `csgo_port/capturas/15_*.png` a `21_*.png` (la 21, los autógrafos de s1mple).

### Web contra la Supabase local (Docker, 2026-12-04)

`backend/scripts/db-local.sh` carga el esquema con los replanteos de v34 (el 148 con `supabase_admin`, cambio que va en el parche) y `pruebas/supabase_local_csgo.sh` agrega los 178 a 182 y los catálogos (19 cuchillos, 1623 skins y 6945 stickers). `test/integration/shop-csgo.test.ts` (nueva, en el parche) pasa las 7 con PostgREST de verdad, que corta en 1000 filas como el VPS:

- la lista de stickers trae los 6945 sin repetir y el selector de armas suma las 1623 skins;
- sin VIP no se compra un sticker;
- siendo VIP: compra, pone la skin, le pone nombre, prende el StatTrak y pega stickers en los lugares 0 y 2; la ficha de cada sticker dice en qué arma está;
- un sticker pasa de la AK a la AWP;
- un nombre con comillas y stickers repetidos dan 400;
- `csstv_stattrak` con el token de un servidor de CS:GO y un SteamID `STEAM_1`: las 3 kills aparecen en el loadout de la web.

En `test/integration/anticheat.test.ts` fallan 6 de 21 con el 181 y también sin él (se probó con la inversa): la prueba es del replanteo 160 y quedó vieja con los 161 a 167 de v34. No es de este requerimiento.

### Sin probar

- Cómo se ven el nombre, el StatTrak y los stickers con un cliente de verdad.
- Las kills con cuchillo (el plugin las anota con la clase del cuchillo elegido, como la base).
- El plugin en Linux.

## En qué se apartó del plan

- **Con los autógrafos (Kyan, 2026-12-04):** el plan los dejaba afuera; ahora van, por la rareza del juego. Son 6945 stickers en vez de 2430. La prueba de la base dio lo mismo con el catálogo nuevo.
- **De a 1000 filas:** PostgREST en el VPS devuelve como mucho 1000 filas (`PGRST_DB_MAX_ROWS`). La API lee los stickers y la lista de armas de a 1000; eso también arregla el selector de armas del 179.

- **`Game_WeaponClass` deja todos los cuchillos en `weapon_knife`:** el plugin usa la clase del cuchillo elegido (`weapon_knife_karambit`) para el StatTrak, que es la que guarda la base.
- **Bots en las pruebas:** un bot cargado con `cml_skins_fake` cuenta para el StatTrak, para poder probarlo sin personas.

## Incidentes durante las pruebas

- `set_my_item_stickers` fallaba con "column reference k is ambiguous": se usa `generate_subscripts(…) g(n)`.
- En el servidor local, el reporter deja el servidor en calentamiento sin personas y los bots no peleaban: se descargó el reporter un rato (solo en el servidor local) y se forzaron las kills con `sm_prueba_matar`. Después se volvió a cargar.

## Cómo revertir

1. Volver a `cml_skins.smx` 1.1.0 en los servidores de CS:GO (PTaH puede quedar).
2. Revertir el commit del parche 182 de la web.
3. En la base, `csgo_port/supabase/reversas/182_nombre_stattrak_stickers.sql`. Aborta si alguien ya compró un sticker: antes hay que devolver las monedas (`admin_points_grant`) y quitar los stickers (`admin_item_revoke`, y borrarlos de `user_items`).
