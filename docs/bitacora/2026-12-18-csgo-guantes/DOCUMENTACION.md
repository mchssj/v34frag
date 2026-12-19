# Guantes de CS:GO y `!gloves`: documentación

## Qué hace

La tienda de CS:GO vende 72 guantes de 8 tipos, sacados de los archivos del juego. Son solo para VIP, cuestan 3000 puntos cada par y se usa el mismo par en T y CT. Se eligen en la web o en el juego, con `!gloves`.

Usan el mismo sistema que los cuchillos y las skins: se compran con `shop_buy`, lo puesto está en `game_loadouts` y el servidor lo lee con `csstv_loadout`. Aparecen también en el inventario, los presets y el perfil.

```mermaid
sequenceDiagram
  participant J as Jugador
  participant W as Web
  participant B as Base
  participant S as Servidor de CS:GO
  J->>W: Compra unos guantes (3000 puntos, VIP)
  W->>B: shop_buy y set_my_loadout, lugar "gloves"
  S->>B: csstv_loadout al entrar y en cada ronda
  B-->>S: "G 5030 10048 0.0600 0"
  S->>J: Guantes puestos al aparecer
  J->>S: !gloves
  S->>B: csstv_loadout_set
```

## Reglas

- **Solo VIP.** Sin VIP quedan en el inventario, pero no se ven en el juego ni se pueden cambiar.
- **Desgaste** de 0.06 a 0.80 (0.06 al ponerlos) y **semilla** de 0 a 1000. Se eligen en la web, con los guantes puestos.
- **Sin nombre, StatTrak ni stickers:** la base los rechaza y la web no los muestra.
- **Precio:** está en `shop_items.vip_price` y se cobra en puntos, como las skins desde el replanteo 179. Todavía se cambia por base: Administración › Tienda no muestra lo de CS:GO.

## Base (replanteo 192)

| Qué | Cómo |
|---|---|
| `shop_items` | `kind = 'glove'`, con `def_index` (el tipo) y `paint_kit` (el acabado), sin `weapon` y siempre `vip_only` |
| `game_loadouts` | Lugar `gloves` |
| `loadout_set` | Acepta el lugar, valida el tipo y el desgaste |
| `csstv_loadout` | Suma `G <def> <kit> <desgaste> <semilla>` (los puestos) y `g <id> <def> <kit>\|<nombre>` (los que tiene) |
| `csgo_preset_json` | Los guantes van después del cuchillo |
| `player_csgo_inventory` | Acepta el tipo `glove` |

Los demás (`my_loadout`, `csgo_preset_apply`, `csgo_visible_loadout`…) ya servían sin cambios.

## API

- `GET /api/v1/shop/csgo?kind=glove`, con `type` (el `def_index`) para filtrar. Devuelve `types`, los tipos con su cantidad.
- `PUT /api/v1/shop/csgo/loadout` acepta `slot: "gloves"`.
- `GET /api/v1/players/{id}/csgo/inventory?kind=glove`.

## Plugin `cml_skins` 1.3.0

- Los guantes se ponen 0.3 s después del cuchillo y las armas. Se crea un `wearable_item`, se asigna al jugador, se vacía el modelo de brazos del mapa y se vuelve a sacar el arma para que el cliente los vea.
- Si no cambió nada, no se vuelven a crear: la consulta de cada ronda no los toca.
- La entidad se borra al morir, al cambiar de equipo, al salir y al descargar el plugin.
- `!gloves` abre un menú con los tipos y después los acabados, entre los que tiene. El menú sigue abierto después de elegir.
- `cml_gloves "0"` apaga solo los guantes. `cml_skins_estado` (pruebas) dice cuáles tiene puestos.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Guantes en la tienda, el inventario, los presets y el perfil, y `!gloves` en el servidor | `jugador/jugar-en-csgo.md`, `jugador/comandos-en-el-servidor.md` |
| Admin | Los guantes tampoco aparecen en el catálogo de Administración › Tienda; deshabilitar CS:GO también los apaga | `admin/tienda-y-puntos.md`, `admin/servidores.md` |

## Términos y privacidad

Los dos nombran los artículos de CS:GO uno por uno: se sumaron los guantes en lo que tienes puesto, el inventario, los presets y los cosméticos de la Tienda. No se guardan datos de otro tipo. La fecha ya era la del 18 de diciembre de 2026.

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Base | `csgo_port/supabase/192_guantes.sql` y `reversas/192_guantes.sql` |
| Catálogo e imágenes | `csgo_port/skins/catalogo.mjs`, `catalogo_guantes.sql`, `imagenes.mjs` |
| API | `web/backend/src/routes/shop-csgo.ts`, `src/schemas/skins.ts` |
| Web | `web/frontend/src/features/shop/` (`CsgoPanel`, `CsgoParts`, `CsgoPresets`, `csgo.ts`) y `features/player/components/tabs/CsgoInventoryTab.tsx` |
| Plugin | `csgo_port/scripting/cml_skins.sp` |
