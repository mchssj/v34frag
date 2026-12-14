# Plan: cuchillos y skins de CS:GO en la tienda

> Planeación original. Estado: **propuesta**, pendiente de aprobación. Pedido por Kyan el 2026-12-03. Todo vive en `csgo_port/`: no se aplica ni se despliega nada.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Juego | Solo CS:GO | CS:S v34 no tiene cuchillos ni skins. CSSO no se probó (Kyan) |
| Sistema | Uno propio, unido a la tienda de puntos que ya existe (`shop_items`, `user_items`, VIP y monedas VIP), y no un plugin de terceros (kgns "Weapons & Knives") | Los de terceros guardan todo en su propia base y su propio menú. Lo nuestro ya tiene la compra, el inventario, los regalos del admin, los códigos y el VIP |
| Cuchillos | Se compran con puntos, todos. El VIP paga menos (`vip_points_price`) | Respuesta de Kyan: "Puntos para todos" |
| Skins | Solo VIP. Cada skin es un artículo `vip_only` que se compra con monedas VIP, uno por uno. Si se termina el VIP, quedan en el inventario pero no se ven (como lo VIP de hoy, `can_use_item`) | Respuesta de Kyan: "Una por una en la tienda" |
| Dónde se elige | En la web (inventario) y en el juego (`!knife` y `!ws`). Se guarda en la base y vale en todos los servidores de CS:GO | Respuesta de Kyan: "Web y juego" |
| Catálogo | Generado de los archivos del juego (`items_game.txt` y `csgo_english.txt`) con `csgo_port/skins/catalogo.mjs`: 19 cuchillos y 1623 skins (496 de cuchillo) | Las combinaciones arma + skin son las que el juego tiene, sin escribirlas a mano |
| Precios iniciales | Cuchillo: 1000 puntos (750 siendo VIP). Skin por rareza: 100 a 500 monedas VIP; de cuchillo, 600. El admin los cambia en Administración › Tienda | Un mix da 20 puntos (+10 si gana): un cuchillo son unos 40 mixes |
| Desgaste y semilla | Los elige el jugador (0 a 1 y 0 a 1000), por skin equipada | Como el `!ws` de los servidores comunitarios |
| SourceMod | `FollowCSGOServerGuidelines "no"` en `core.cfg` | Con "yes", SourceMod no deja dar cuchillos que no son el de siempre |
| Reglas de Valve | Darle a un jugador ítems que no tiene va contra las reglas de servidores de Valve, y un token de servidor (GSLT) se puede bloquear. CS:GO Legacy ya no tiene matchmaking oficial, pero el riesgo existe. **Lo decide Daniel antes de aplicarlo** | Es un riesgo para los servidores |

## 1. El flujo completo

```mermaid
sequenceDiagram
  participant J as Jugador
  participant W as Web (tienda)
  participant B as Base
  participant S as Servidor CS:GO (cml_skins)
  J->>W: compra un cuchillo (puntos) o una skin (monedas VIP)
  W->>B: shop_buy
  J->>W: lo equipa (inventario)
  W->>B: set_my_loadout
  J->>S: entra al servidor
  S->>B: csstv_loadout(token, SteamID)
  B-->>S: cuchillo y skins que puede usar
  S->>J: al aparecer: cuchillo y skins puestas
  J->>S: !knife o !ws (menú)
  S->>B: csstv_loadout_set
```

## 2. Base: replanteo 169 (`csgo_port/supabase/169_cuchillos_y_skins.sql`, después del 168)

- `shop_items`:
  - `kind` suma `knife` y `skin`.
  - Columnas `game`, `weapon` (la clase), `def_index` (cuchillo), `paint_kit` (skin), `rarity` y `vip_points_price`.
  - Los artículos de juego no llevan `file` ni `css_class`.
- `shop_buy`: a un VIP, un artículo con `vip_points_price` le cuesta el menor entre ese precio y el de la semana. `shop_weekly` no elige artículos de juego.
- `game_loadouts (user_id, game, slot, item_id, wear, seed)`: lo equipado.
  - `slot` es `knife` para el cuchillo y la clase del arma para una skin. Las skins de cuchillo van en la clase del cuchillo: se ven con ese cuchillo puesto.
  - Lo ve su dueño.
- Funciones:
  - `set_my_loadout` y `my_loadout`, para la web.
  - `csstv_loadout(token, steam)` y `csstv_loadout_set(token, steam, slot, item)`, para el servidor. Solo los servidores de CS:GO; lo que devuelven es solo lo que la cuenta puede usar hoy (`can_use_item`).
- El catálogo: `csgo_port/skins/catalogo_csgo.sql`.
- Inversa: `csgo_port/supabase/reversas/169_cuchillos_y_skins.sql`.

## 3. Plugin `cml_skins` (CS:GO)

- Al entrar, pide `csstv_loadout` con los cvars del reporter (`csstv_api_url`, `csstv_api_key` y `csstv_server_token`).
- **Al aparecer:** cambia el cuchillo, borrando el de siempre y dando el elegido. Además, le pone la skin a cada arma que agarra nueva (comprada o dada), con `m_nFallbackPaintKit`, `m_flFallbackWear` y `m_nFallbackSeed`. El arma se vuelve a dar en el momento, para que el jugador la vea.
- Un arma tirada conserva la skin de su dueño, como en CS:GO.
- **Comandos:**
  - `!knife`: menú con los cuchillos que tiene, o "el de siempre".
  - `!ws`: el arma y después la skin.
  - Si no tiene nada, el comando le dice que se compra en la web.
- Usa `Game_WeaponClass` de `csstv/game.inc` para la M4A1-S, la USP-S, la CZ75, el R8 y la MP5-SD.

## 4. Web (`csgo_port/web/169_cuchillos_y_skins.patch`, después del 168)

- **API:**
  - `GET /api/v1/shop/csgo`: el catálogo de CS:GO, con lo que tiene la cuenta.
  - `GET` y `PUT /api/v1/shop/csgo/loadout`: lo equipado.
  - La compra sigue por la ruta de siempre.
- **Web:** en la tienda, la pestaña "CS:GO" con los cuchillos y las skins por arma (rareza, precio, comprar) y lo equipado (equipar, desgaste y semilla). Sin imágenes en esta etapa: los íconos están en los archivos del cliente, no del servidor.

## 5. Requisitos antes de empezar

- El replanteo 168 (varios juegos).
- El visto bueno de Daniel, también por las reglas de Valve.

## 6. Orden de implementación

1. Prueba en el servidor local: dar un cuchillo y una skin (`csgo_port/pruebas/fase3_skins.sp`). **Hecha el 2026-12-03:**
   - `weapon_knife_karambit` queda con índice 507;
   - Fade (38) y Redline (282) quedan puestas en las armas.
   - No se vio con un cliente.
2. El catálogo (`catalogo.mjs`).
3. El replanteo 169 y su inversa, probados en la copia local de la base.
4. `cml_skins`, probado con bots y un Supabase falso.
5. La API y la web, con `tsc`, ESLint y las pruebas.
6. `csgo_port/README.md`, la documentación y la guía.
7. Pendiente al desplegar:
   - el manual (`jugador/comandos-en-el-servidor.md` y la tienda);
   - términos y privacidad: se guarda lo equipado, y las skins VIP se ven solo mientras dura el VIP.
