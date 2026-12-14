# Cuchillos y skins de CS:GO en la tienda: guía de implementación

## Estado

Probado el 2026-12-03 en una copia local de la base, con bots en un servidor de CS:GO local y Supabase falso, y en una copia de `web/`. **Sin aplicar ni desplegar:** falta el visto bueno de Daniel para la base y, antes, el replanteo 178. El riesgo con las reglas de Valve lo aceptó Kyan el 2026-12-03: se sigue igual.

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/supabase/179_cuchillos_y_skins.sql` | Nuevo: replanteo 179 |
| `csgo_port/supabase/reversas/179_cuchillos_y_skins.sql` | Nuevo: su inversa |
| `csgo_port/skins/catalogo.mjs` | Nuevo: arma el catálogo con `items_game.txt` y `csgo_english.txt` |
| `csgo_port/skins/catalogo_csgo.sql`, `catalogo_csgo.json` | Nuevos: el catálogo generado (19 cuchillos, 1623 skins) |
| `csgo_port/scripting/cml_skins.sp`, `csgo_port/plugins/cml_skins.smx` | Nuevo: el plugin 1.0.0 |
| `csgo_port/pruebas/fase3_skins.sp` | Nuevo: la prueba de factibilidad (dar un cuchillo y una skin) |
| `csgo_port/pruebas/mock_supabase.mjs` | Responde `csstv_loadout` y `csstv_loadout_set` |
| `csgo_port/web/179_cuchillos_y_skins.patch` | Nuevo: API (`routes/shop-csgo.ts`, `schemas/skins.ts`, filtros en `routes/shop.ts`, `app.ts`, `db/types.ts`) y web (`CsgoPanel.tsx`, `csgo.ts`, `csgo.test.tsx`, `ShopPage.tsx`, `api/schema.d.ts`) |
| `csgo_port/web/178_juegos.patch` | Le faltaba el filtro `game` de Administración › Servidores en `api/schema.d.ts` (salió al regenerar los tipos) |
| `csgo_port/README.md` | Sección "Cuchillos y skins (replanteo 179)" y lo que falta |
| `pruebas/prueba_skins.sql`, `pruebas/c179.sh` | La prueba de la base y cómo se arma la copia |

## Despliegue (no hecho)

En este orden, cuando Daniel apruebe los cambios en la base:

1. **Base:**
   1. el replanteo 178 (`csgo_port/supabase/178_juegos.sql`);
   2. `csgo_port/supabase/179_cuchillos_y_skins.sql`;
   3. `csgo_port/skins/catalogo_csgo.sql`.
2. **API y web**, en las ramas que digan las reglas: `git apply csgo_port/web/178_juegos.patch` y después `git apply csgo_port/web/179_cuchillos_y_skins.patch`. La API filtra `shop_catalog` por `game`: **no se despliega antes que el 179.**
3. **Cada servidor de CS:GO** (hoy no hay ninguno):
   1. `cml_skins.smx` a `addons/sourcemod/plugins/`;
   2. `"FollowCSGOServerGuidelines" "no"` en `addons/sourcemod/configs/core.cfg`;
   3. cambiar de mapa (no recargar con una partida en curso).
4. **El mismo commit:**
   - el manual (`jugador/comandos-en-el-servidor.md` con `!knife` y `!ws`, la página de la tienda y `admin/comandos-en-el-servidor.md` con `cml_skins`);
   - términos y privacidad (ver la documentación);
   - el changelog, con su número de versión.

## Pruebas

### Factibilidad (servidor local de CS:GO, `fase3_skins.sp`)

- `GivePlayerItem("weapon_knife_karambit")` da un arma con índice 507.
- Fade (38) y Redline (282) quedaron puestas en las armas.
- Hizo falta `FollowCSGOServerGuidelines "no"`.

### Base (copia local, PostgreSQL 17, `pruebas/prueba_skins.sql`)

Hecho con `pruebas/c179.sh`: la copia, más el 178, el 179 y el catálogo.

**Compras:**

| Caso | Resultado |
|---|---|
| A, sin VIP, compra el Karambit | 6000 puntos |
| B, VIP, compra el Butterfly | 4800 puntos |
| B compra el AK-47 Asiimov | 6000 monedas VIP |
| B compra el Butterfly Fade | "Te faltan 3400 monedas VIP" (cuesta 4400) |
| A compra un sticker | Sigue igual que antes |

**Lo que se rechaza:**

- A comprando o poniéndose una skin;
- un cuchillo en el lugar de un arma;
- un cuchillo que no tiene;
- un desgaste de 2;
- anon llamando a `set_my_loadout`, `loadout_set` o `game_loadouts`.

**Lo que se guarda:** desgaste 0.07 y semilla 42.

**Lo que recibe el servidor:**

- un servidor de CS:GO recibe las líneas correctas;
- uno de v34, y un SteamID sin ficha, `{}`;
- un token malo, error.

**En el juego (`csstv_loadout_set`):** poner y sacar funcionan.

**VIP vencido:** solo llega el cuchillo; las skins quedan, pero no se mandan.

**Inversa:** con compras, aborta. Sin compras, la ida y vuelta da un `pg_dump` idéntico (se volvió a probar después de los últimos cambios).

### Plugin (servidor local de CS:GO, bots, `mock_supabase.mjs`)

| Qué | Resultado |
|---|---|
| Karambit con Fade | Puesto |
| AK-47 Asiimov | Desgaste 0.07 y semilla 42, sin perder la munición |
| Al reaparecer | Vuelven a ponerse |
| Cambiar algo en la web (desde la 1.1.0) | Se ve desde la ronda siguiente, sin reconectarse: al empezar cada ronda el plugin vuelve a pedir lo de cada jugador (`cml_skins_refresh`, 20 s como mínimo entre pedidos) |
| Un AK-47 recién dado | Tiene la skin |
| USP-S (índice 61, entidad `weapon_hkp2000`) | Recibe la 504 |
| M4A1-S (índice 60) | Recibe la 587 |
| Sacar la skin del cuchillo | Vuelve a dar el Karambit sin skin |

### Web (copia de `web/` con el 178)

- `tsc` de la API y de la web: sin errores.
- ESLint de `features/shop`: sin errores.
- Pruebas de la tienda: 53, entre ellas dos nuevas de la pestaña CS:GO:
  - poner un cuchillo, comprar otro y que quede puesto;
  - las skins piden VIP.
- Pruebas unitarias de la API: pasan.
- Los dos parches se aplican en orden sobre `web/` y dan exactamente los archivos probados.

### Sin probar

- cómo se ve con un cliente de CS:GO;
- los menús `!knife` y `!ws` con una persona;
- las rutas nuevas contra una API con PostgREST (las pruebas de integración de la API necesitan la Supabase local con Docker);
- Linux.

## En qué se apartó del plan

- **Lo de CS:GO no está en la tienda de siempre.** El catálogo de cosméticos, el inventario y Administración › Tienda filtran `game is null`: 1642 artículos más rompían esas listas, que piden el catálogo entero de una vez. Los precios de CS:GO se cambian con SQL, o por la API con `admin_shop_item_update` para `price` y `vip_price`.
- **Al comprar desde la web, el artículo queda puesto.**
- **Errores:** las validaciones de `loadout_set` usan `P0001` (la API las devuelve como `400` con el mensaje) en vez de `22023`, que la API no traduce.
- **`set_my_loadout`:** `p_item` es opcional; sin él, saca lo puesto.
- **Precio de la Howl:** el catálogo dejaba las skins `immortal` (Contrabando, hoy solo la M4A4 Howl) en 100. Ahora son 600, como las de cuchillo.

## Incidentes durante las pruebas

- `sed` dejó `types.ts` y `app.ts` con fin de línea LF, y el parche reescribía los archivos enteros. Se les devolvió el CRLF.
- La prueba del fin del VIP chocaba con `vip_fin` (`ends_at > starts_at`): ahora mueve las dos fechas.
- Los mensajes del plugin estaban en voseo; se pasaron a tuteo.

## Cómo revertir

1. Sacar `cml_skins.smx` de los servidores de CS:GO (y volver a `"FollowCSGOServerGuidelines" "yes"` si se quiere).
2. Revertir el commit del parche 179 de la web.
3. En la base, `csgo_port/supabase/reversas/179_cuchillos_y_skins.sql`. Aborta si alguien ya compró, recibió o se puso un cuchillo o una skin. Primero hay que:
   - devolver los puntos o monedas (`admin_points_grant`);
   - quitar los artículos (`admin_item_revoke`) y borrarlos de `user_items`;
   - vaciar `game_loadouts`.

## Rebaja de precios (2026-12-13)

Daniel pidió bajar los precios, que seguían siendo altos: lo que costaba más de 2500, 40 %; el resto, 30 %; redondeado a 50, también los más baratos (la skin de 250 queda en 200 y los stickers de 150 y 400, en 100 y 300). El precio VIP de los cuchillos (20 % menos) sale del rebajado.

- **Cómo se hizo:** `catalogo.mjs` suma `rebaja` sobre el precio final de cada cosa. Los archivos del juego no estaban en esta PC, así que `catalogo_csgo.sql`, `catalogo_stickers.sql` y `catalogo_csgo.json` se rebajaron con la misma fórmula, fila por fila. Solo cambian los precios (comprobado con el diff), y dan lo mismo que el generador.
- **Base local:** se actualizaron los 8587 precios de CS:GO, solo donde seguían siendo los del catálogo de antes; no había ninguno cambiado a mano. En una base donde el catálogo ya está cargado, `catalogo_*.sql` no cambia nada (`on conflict do nothing`): hay que actualizar los precios aparte. En producción todavía no hay nada de CS:GO.
- **Pruebas:**
  - `prueba_skins.sql`: los puntos de inicio y los textos van con los precios nuevos. A empieza con 4100 y B con 7000.
  - `prueba_182.sql`: cambió el texto de los precios.
  - Las dos se corrieron sobre la base local dentro de una transacción que se deshizo. Las compras dan los precios nuevos: Karambit 3600, Butterfly VIP 2900, AK Asiimov 3600 y Lucky 13 100. La Fade de Butterfly (2650) queda fuera de alcance, como espera la prueba.
