# Cuchillos y skins de CS:GO en la tienda: documentación

> **Cambio del 2026-12-06 (Daniel):** las skins y los stickers siguen siendo solo VIP, pero se pagan **con puntos**, no con monedas VIP (el replanteo `179` cobra su `vip_price` en puntos). Los replanteos se renumeraron: ver [`2026-12-06-csgo-al-dia`](../2026-12-06-csgo-al-dia/).

> **Rebaja del 2026-12-13 (Daniel):** todos los precios de CS:GO bajaron: lo que costaba más de 2500 puntos, 40 %, y el resto, 30 %, redondeado a 50. El precio VIP de los cuchillos sale del rebajado. Los precios de esta página son los de antes; los de hoy están en `csgo_port/README.md` ("Precios"). Lo aplica `rebaja` en `csgo_port/skins/catalogo.mjs`, y los catálogos SQL ya vienen rebajados.

> Todo vive en `csgo_port/` y **no está aplicado ni desplegado**: falta el visto bueno de Daniel para aplicar los replanteos 178 y 179. El riesgo con Valve lo aceptó Kyan el 2026-12-03 (ver "Riesgo").

## Qué hace

Los jugadores de los servidores de CS:GO pueden usar un cuchillo distinto del de siempre y skins en sus armas. No es un plugin de terceros: va unido a la tienda de puntos que ya existe, con su compra, su inventario, los regalos del admin, los códigos y el VIP.

- **Cuchillos:** los compra cualquiera con puntos. Siendo VIP, salen más baratos.
- **Skins:** son VIP. Se compran una por una con monedas VIP y se ven mientras dura el VIP. Si se termina, quedan en el inventario y vuelven a verse al renovar.
- **Dónde se eligen:** en la tienda de la web (pestaña "CS:GO") o en el juego, con `!knife` y `!ws`. Lo elegido se guarda en la base y vale en todos los servidores de CS:GO.

```mermaid
sequenceDiagram
  participant J as Jugador
  participant W as Web (tienda › CS:GO)
  participant B as Base
  participant S as Servidor CS:GO (cml_skins)
  J->>W: compra un cuchillo (puntos) o una skin (monedas VIP)
  W->>B: shop_buy
  W->>B: set_my_loadout (queda puesto)
  J->>S: entra al servidor
  S->>B: csstv_loadout(token, SteamID)
  B-->>S: lo puesto y lo que tiene, si lo puede usar
  S->>J: al aparecer: cuchillo y skins
  J->>S: !knife o !ws
  S->>B: csstv_loadout_set
```

## El catálogo

Sale de los archivos del juego con `csgo_port/skins/catalogo.mjs`:

- de `items_game.txt`, los cuchillos, las skins (paint kits) y qué combinaciones de arma y skin existen;
- de `csgo_english.txt`, los nombres.

Genera `catalogo_csgo.sql`, con 19 cuchillos y 1623 skins (496 de ellas de cuchillo). Los ids son `csgo-cuchillo-<cuchillo>` y `csgo-skin-<arma>-<paint kit>`.

| Artículo | Precio inicial |
|---|---|
| Cuchillo, por categoría | S (Butterfly, Karambit, M9 Bayonet) 6000; A (Bayonet, Talon, Skeleton, Stiletto) 4500; B (el resto) 3500; C (Gut, Navaja, Shadow Daggers) 2500 puntos. Siendo VIP, 20 % menos (`vip_points_price`) |
| Skin de arma, por rareza | Consumo 250, Industrial 500, Militar 1000, Restringida 1750, Clasificada 3000, Encubierta 5000 y Contrabando 8000 monedas VIP. AK-47, AWP, M4A4, M4A1-S, Desert Eagle, USP-S y Glock-18, 20 % más |
| Skin de cuchillo, por acabado | Gemas (Rubí, Zafiro, Perla negra, Esmeralda) 6000; Fade, Doppler, Gamma Doppler, Marble Fade, Tiger Tooth, Slaughter, Crimson Web, Lore, Autotronic y Case Hardened 3500; Ultraviolet, Damascus Steel, Freehand, Black Laminate, Bright Water, Night, Night Stripe, Blue Steel, Stained y Rust Coat 2000; el resto 1200. Por la categoría del cuchillo: S ×1,25, A ×1,1, B ×1, C ×0,85 (redondeado a 50) |

Un mix da unos 25 puntos (20, más 10 si se gana) y, siendo VIP, otras tantas monedas VIP. Un Butterfly son unos 240 mixes (192 siendo VIP); su Fade, 4400 monedas VIP (unos 176 mixes siendo VIP, que se juntan a la vez que los puntos). Ejemplos: AK-47 Asiimov y AWP Dragon Lore 6000, M4A4 Howl 9600, Butterfly Doppler (Rubí) 7500, P90 Sand Spray 250. Lo decidió Kyan el 2026-12-03: "tiene que valer mucho, que se sienta reconfortante el esfuerzo". Los precios salen de `skins/catalogo.mjs` (bloque PRECIOS). Las ofertas de la semana no eligen artículos de CS:GO.

## La base: replanteo 179

`csgo_port/supabase/179_cuchillos_y_skins.sql`, después del 178. Inversa: `csgo_port/supabase/reversas/179_cuchillos_y_skins.sql`.

- **`shop_items`:**
  - `kind` suma `knife` y `skin`;
  - columnas `game`, `weapon` (la clase del arma), `def_index` (el cuchillo), `paint_kit` (la skin), `rarity` y `vip_points_price`;
  - un artículo de juego no tiene `file` ni `css_class`. Un cuchillo no es VIP; una skin sí, con precio en monedas VIP.
- **`shop_catalog`** suma esas columnas.
- **`shop_buy`:** a un VIP, un artículo con `vip_points_price` le cuesta el menor entre ese precio y el de la semana.
- **`game_loadouts (user_id, game, slot, item_id, wear, seed)`:** lo puesto. `slot` es `knife` o la clase del arma. La skin de un cuchillo va en la clase de ese cuchillo: se ve con ese cuchillo puesto. Lo ve su dueño.

| Función | Quién | Qué hace |
|---|---|---|
| `my_loadout(game)` | La cuenta | Lo puesto, y si hoy se puede usar |
| `set_my_loadout(game, slot, item, wear, seed)` | La cuenta | Poner (`item`) o sacar (sin `item`). Desgaste de 0 a 1, semilla de 0 a 1000 |
| `csstv_loadout(token, steam)` | El servidor (clave anon y su token) | Una línea por cosa: `K` cuchillo puesto, `S` skin puesta, `k`/`s` lo que tiene. Solo para servidores de CS:GO y solo lo que la cuenta puede usar hoy (`can_use_item`) |
| `csstv_loadout_set(token, steam, slot, item)` | El servidor | Lo que se elige con `!knife` y `!ws`. `''` vuelve al de siempre |
| `loadout_set` y `loadout_user` | Internas | Las validaciones y la cuenta dueña del SteamID |

Errores para el usuario (código `P0001`, la API los devuelve como `400` con el mensaje): "Ese artículo no es de este juego", "Ese artículo no va en ese lugar", "El desgaste va de 0 a 1", "La semilla va de 0 a 1000". Sin el artículo o sin VIP (`42501`, `403`): "Primero compra ese cuchillo en la tienda" o "Las skins se usan siendo VIP y comprándolas en la tienda".

## El plugin `cml_skins` (CS:GO)

- **Al entrar:** pide `csstv_loadout` con los cvars del reporter (`csstv_api_url`, `csstv_api_key`, `csstv_server_token`). Con `csstv_send "0"` no pide nada.
- **Al aparecer:** saca el cuchillo de siempre y da el elegido. A cada arma que agarra (comprada o dada) le pone la skin (`m_nFallbackPaintKit`, `m_flFallbackWear`, `m_nFallbackSeed`) y se la vuelve a dar en el momento para que se vea, con la misma munición. Un arma tirada conserva la skin de su dueño.
- **Requisito:** `"FollowCSGOServerGuidelines" "no"` en `addons/sourcemod/configs/core.cfg`.

| Comando | Quién | Qué hace |
|---|---|---|
| `!knife` | Jugador | Menú con sus cuchillos y "El de siempre" |
| `!ws` | Jugador (VIP) | Menú del arma y después de la skin, o "Sin skin" |
| `cml_skins "0"` | Admin (cvar) | Lo apaga sin sacar el plugin |
| `cml_skins_fake`, `cml_skins_pedir`, `cml_skins_estado` | Consola del servidor | Solo para pruebas |

Si no tiene nada, el comando le dice que se compra en la web. Si su SteamID no tiene ficha, le dice que la vincule.

## La web

`csgo_port/web/179_cuchillos_y_skins.patch`, después del 178.

- **API:**
  - `GET /api/v1/shop/csgo?kind=knife|skin`: el catálogo. Las skins piden un arma (`weapon`), una búsqueda (`q`) o `owned`. Trae la lista de armas con skins y si la cuenta es VIP.
  - `GET` y `PUT /api/v1/shop/csgo/loadout`: lo puesto.
  - La compra sigue por `POST /api/v1/shop/items/{id}/buy`.
  - El catálogo de cosméticos, el inventario y Administración › Tienda dejan afuera los artículos de juego (`game is null`).
- **Tienda e inventario:** pestaña "CS:GO" con:
  - Cuchillos y Skins (por arma, o buscando en todas), con la rareza en su color, el precio y Comprar o Hazte VIP;
  - "Puesto en CS:GO": lo puesto, con el desgaste y la semilla de cada skin y el botón para volver al de siempre.
  - Al comprar, queda puesto.
  - Sin imágenes: los íconos están en los archivos del cliente del juego, no del servidor.

## Riesgo: las reglas de Valve

Darle a un jugador ítems que no tiene va contra las reglas de servidores de Valve, y Valve puede bloquear el token del servidor (GSLT). CS:GO Legacy ya no tiene matchmaking oficial, pero el riesgo existe.

**Decisión (Kyan, 2026-12-03): se sigue igual.** "Prácticamente todos los servidores usan los plugins de skins sin problema". No depende de que las skins sean VIP: el riesgo es el mismo con cualquier skin o cuchillo que el jugador no tenga en Steam. Si Valve bloquea un token, se saca `cml_skins.smx` y se pone otro token.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Compra cuchillos con puntos y los elige en la web o con `!knife` en los servidores de CS:GO | `jugador/comandos-en-el-servidor.md` y la página de la tienda (**pendiente al desplegar**) |
| Jugador VIP | Además, el cuchillo más barato y las skins con monedas VIP (`!ws`) | Las mismas (**pendiente al desplegar**) |
| Admin | Los precios de CS:GO no están en Administración › Tienda: se cambian con SQL o por la API (`price` y `vip_price`). Cvar `cml_skins` | `admin/comandos-en-el-servidor.md` (**pendiente al desplegar**) |
| Capitán, organizador, moderador, streamer, dueño de un servidor externo | Nada | — |

## Términos y privacidad

**Pendiente al desplegar** (no se tocó, porque no hay nada aplicado):

- se guarda lo que cada cuenta tiene puesto en CS:GO (cuchillo, skins, desgaste y semilla);
- las skins se compran con monedas VIP y se ven solo mientras dura el VIP;
- los cuchillos y las skins solo se ven dentro de los servidores de CS:GO de CMLeague.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Plan | `docs/bitacora/2026-12-03-csgo-cuchillos-y-skins/PLAN.md` |
| Replanteo 179 y su inversa | `csgo_port/supabase/179_cuchillos_y_skins.sql`, `csgo_port/supabase/reversas/179_cuchillos_y_skins.sql` |
| Catálogo | `csgo_port/skins/catalogo.mjs`, `catalogo_csgo.sql` y `catalogo_csgo.json` |
| Plugin | `csgo_port/scripting/cml_skins.sp` → `csgo_port/plugins/cml_skins.smx` |
| API y web | `csgo_port/web/179_cuchillos_y_skins.patch` (`routes/shop-csgo.ts`, `schemas/skins.ts`, `features/shop/CsgoPanel.tsx` y `csgo.ts`) |
| Pruebas | `pruebas/` de esta carpeta, `csgo_port/pruebas/fase3_skins.sp` y `csgo_port/pruebas/mock_supabase.mjs` |
