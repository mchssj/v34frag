# Nombre, StatTrak y stickers en las armas de CS:GO: documentación

> **Cambio del 2026-12-06 (Daniel):** las skins y los stickers siguen siendo solo VIP, pero se pagan **con puntos**, no con monedas VIP (el replanteo `179` cobra su `vip_price` en puntos). Los replanteos se renumeraron: ver [`2026-12-06-csgo-al-dia`](../2026-12-06-csgo-al-dia/).

> **Rebaja del 2026-12-13 (Daniel):** todos los precios de CS:GO bajaron: lo que costaba más de 2500 puntos, 40 %, y el resto, 30 %, redondeado a 50. El precio VIP de los cuchillos sale del rebajado. Los precios de esta página son los de antes; los de hoy están en `csgo_port/README.md` ("Precios"). Lo aplica `rebaja` en `csgo_port/skins/catalogo.mjs`, y los catálogos SQL ya vienen rebajados.

> **Cambio del 2026-12-13 (Daniel): los stickers son de cada skin.** Un sticker se compra una vez y se pone en todas las skins de armas que quieras, también repetido en la misma. Cada skin guarda los suyos, esté puesta o no, y quitar uno es gratis y no lo saca de las demás. "Ajustar" sirve también para una skin o un cuchillo que no tienes puesto (sin el desgaste ni la semilla, que siguen siendo de lo puesto en cada arma). Cambia el replanteo `182` (sin `unique (user_id, sticker_id)`, `set_my_item_stickers` solo toca esa skin, y la función nueva `my_item_mods`) y suma `csgo_port/web/stickers_por_skin.patch` (la ruta `GET /api/v1/shop/csgo/mods`, `placed_on` como lista, la ficha del sticker con "Ponerlo" en cualquier skin tuya y "Ajustar" en la ficha de lo que tienes, y el manual). Lo que dice abajo de "un arma a la vez" quedó viejo.

> Todo vive en `csgo_port/` y **no está aplicado ni desplegado**: va después del replanteo 179, que espera el visto bueno de Daniel.

## Qué hace

Cada cuchillo o skin de CS:GO que tiene un jugador se puede personalizar como en CS:GO, desde "Ajustar" en la tienda de la web:

- **Nombre:** hasta 20 caracteres. Gratis.
- **StatTrak:** un contador de kills en el arma. Gratis. Cuenta solo las kills con esa arma, contra el otro equipo y fuera del calentamiento. Si se apaga, el contador queda guardado.
- **Stickers:** hasta 4 por skin de arma (no en cuchillos). Son VIP: se compran uno por uno con monedas VIP en la pestaña Stickers. Cada sticker comprado está en un arma a la vez; ponerlo en otra lo saca de la primera.

Lo que se cambia en la web se ve en el servidor desde la ronda siguiente. Lo que cambia en el juego (el cuchillo o la skin elegidos con `!knife` y `!ws`, y las kills del StatTrak) aparece solo en la web: la página vuelve a pedirlo cada 15 segundos y al volver a la pestaña.

```mermaid
flowchart LR
  W[Web: Ajustar] -->|set_my_item_mods / set_my_item_stickers| B[(Base)]
  B -->|csstv_loadout cada ronda: T, N, X| S[cml_skins 1.2.0]
  S -->|m_szCustomName, m_nFallbackStatTrak, PTaH| A[Arma en el juego]
  S -->|csstv_stattrak al terminar la ronda| B
  B -->|my_loadout cada 15 s| W
```

## Los stickers y sus precios

`csgo_port/skins/catalogo.mjs` saca de `items_game.txt` los stickers del juego (los de equipos, torneos y jugadores, con los 4515 autógrafos), sin grafitis, y solo los que tienen imagen en el cliente: **6945** (Alta calidad 2435, Notable 1500, Exótico 1900, Extraordinario 1110). Los autógrafos van por la rareza que les da el juego: por ejemplo, s1mple tiene 39, de 150 a 2500. Genera `catalogo_stickers.sql` (ids `csgo-sticker-<sticker_kit>`) y las imágenes, con `imagenes.mjs`, a 200×150.

| Stickers | Monedas VIP |
|---|---|
| Básico | 100 |
| Alta calidad | 150 |
| Notable | 400 |
| Exótico | 1000 |
| Extraordinario (oro y similares) | 2500 |
| Howling Dawn y las holo de Katowice 2014 | 3000 |
| Crown (Foil) | 5000 |
| Holo de Katowice 2014 de iBUYPOWER, Titan, Reason, Dignitas, LGB y Vox Eminor | 8000 |

Siendo VIP se juntan unas 25 monedas por mix: un Lucky 13 son unos 6 mixes, una Crown (Foil) unos 200 y una Titan (Holo) de Katowice 2014 unos 320.

## La base: replanteo 182

`csgo_port/supabase/182_nombre_stattrak_stickers.sql`, después del 179. Inversa: `csgo_port/supabase/reversas/182_nombre_stattrak_stickers.sql` (guarda las funciones y la vista de antes en `replanteo182_funciones`).

| Cambio | Detalle |
|---|---|
| `shop_items` | `kind` admite `weapon_sticker`; columna `sticker_kit` (1 a 100000); los stickers tienen juego y no arma |
| `game_item_mods` | `(user_id, item_id)`: `name_tag`, `stattrak`, `kills` |
| `game_item_stickers` | `(user_id, item_id, pos 0..3)` → `sticker_id`, único por usuario y sticker |
| `set_my_item_mods(p_item, p_name, p_stattrak)` | El artículo tiene que ser un cuchillo o una skin de CS:GO que se pueda usar |
| `set_my_item_stickers(p_item, p_stickers[4])` | Solo skins de arma, sin repetir, solo stickers propios; mueve el que estaba en otra arma |
| `my_loadout` | Suma `name_tag`, `stattrak`, `kills` y `stickers` |
| `csstv_loadout` | Líneas nuevas `T <clase> <kills>`, `N <clase> <nombre>`, `X <clase> <lugar> <sticker_kit>` |
| `csstv_stattrak(p_token, p_steam, p_kills)` | `{"weapon_ak47": 3}`: de 1 a 100 por clase. Suma en lo puesto en ese lugar (primero la skin, después el cuchillo), si tiene el StatTrak encendido |

Las tablas tienen RLS (cada uno ve lo suyo) y solo se escriben por las funciones.

## El plugin `cml_skins` 1.2.0

- Lee las líneas nuevas. Lo del cuchillo llega antes que lo de su skin: si la skin tiene nombre o StatTrak, gana el suyo.
- Al dar el arma le pone el nombre (`m_szCustomName`), el contador (`m_nFallbackStatTrak`), la calidad (★ en los cuchillos, StatTrak™ en las armas) y los stickers con PTaH (`NetworkedDynamicAttributesForDemos`, atributos 113+4n y 114+4n).
- Guarda una firma de lo que le puso a cada arma: si cambia algo en la web, en la ronda siguiente se la vuelve a dar (las kills no cuentan para la firma, suben solas).
- `player_death`: si la kill fue con un arma suya con StatTrak, contra el otro equipo y fuera del calentamiento, sube el contador en el momento y la anota. Al terminar la ronda (y al salir) manda `csstv_stattrak`.
- **PTaH es opcional:** sin la extensión todo anda y no se ponen stickers.

## La web

- Tienda › CS:GO: pestaña **Stickers** (rareza, búsqueda por sticker, equipo o jugador, "Solo lo que tengo", 120 por página), con "Ponerlo en …" en la ficha de un sticker comprado.
- La API lee las listas largas de a 1000 filas, el tope de PostgREST en el VPS (`PGRST_DB_MAX_ROWS`): los 6945 stickers y las 1623 skins del selector de armas (que en el 179 se habría cortado).
- **Ajustar** (en cada cuchillo o skin puesta): nombre con contador, interruptor de StatTrak con las kills, desgaste, semilla y los 4 lugares de stickers con la lista "Tus stickers".
- La vista previa, el equipo y el inventario muestran el StatTrak, el nombre y los stickers.
- Lo puesto se vuelve a pedir cada 15 s y al volver a la pestaña.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Pone nombre y StatTrak a sus cuchillos y skins de CS:GO. Sin comandos nuevos: `!knife` y `!ws` siguen igual | La página de la tienda (**pendiente al desplegar**, junto con la del 179) |
| Jugador VIP | Además, compra stickers con monedas VIP y los pone en sus skins | La misma (**pendiente al desplegar**) |
| Admin | Instalar PTaH en los servidores de CS:GO. Los precios de los stickers se cambian con SQL o por la API, como los de las skins | `admin/comandos-en-el-servidor.md` (sin comandos nuevos) |
| Capitán, organizador, moderador, streamer, dueño de un servidor externo | Nada | — |

No hay comandos nuevos en el juego (`cml_skins_fake`, `cml_skins_estado` y `cml_skins_pedir` son de pruebas, de la consola del servidor).

## Términos y privacidad

**Pendiente al desplegar**, junto con lo del 179 (no se tocó, porque no hay nada aplicado). Al desplegar, en `/terminos` y `/privacidad` (y sus `.html`):

- el nombre que le pones a un arma lo ven los demás jugadores en el juego, y se puede sacar si es ofensivo;
- se guarda cuántas kills hiciste con cada arma con StatTrak;
- los stickers se compran con monedas VIP y se ven mientras dura el VIP.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Plan | `docs/bitacora/2026-12-03-csgo-nombre-stattrak-stickers/PLAN.md` |
| Replanteo 182 y su inversa | `csgo_port/supabase/182_nombre_stattrak_stickers.sql`, `csgo_port/supabase/reversas/182_nombre_stattrak_stickers.sql` |
| Catálogo de stickers | `csgo_port/skins/catalogo.mjs` → `catalogo_stickers.sql` y `catalogo_csgo.json`; imágenes en `csgo_port/skins/img/csgo-sticker-*.webp` (6945, unos 54 MB) |
| Plugin | `csgo_port/scripting/cml_skins.sp` → `csgo_port/plugins/cml_skins.smx` (1.2.0) |
| PTaH | `csgo_port/extensions/{windows,linux}/PTaH.ext.2.csgo.*`, `csgo_port/extensions/gamedata/PTaH.games.txt`, `csgo_port/scripting/include/PTaH.inc` |
| API y web | `csgo_port/web/182_nombre_stattrak_stickers.patch` |
| Pruebas | `pruebas/` de esta carpeta y `csgo_port/pruebas/fase3_skins.sp` |
| Capturas | `csgo_port/capturas/15_*.png` a `21_*.png` |
