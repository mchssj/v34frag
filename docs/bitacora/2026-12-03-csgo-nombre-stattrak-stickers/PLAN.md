# Plan: nombre, StatTrak y stickers en las armas de CS:GO

> Planeación. Estado: **propuesta**, pendiente de aprobación. Pedido por Kyan el 2026-12-03 ("hacelo, además, hace lo de los stickers, y hace que el inventario de la página se sincronice con el de la web"). Sigue a [`2026-12-03-csgo-cuchillos-y-skins`](../2026-12-03-csgo-cuchillos-y-skins/) (replanteo 169). Todo vive en `csgo_port/`: no se aplica ni se despliega nada.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Por artículo | El nombre, el StatTrak y los stickers son de cada cuchillo o skin que se tiene, no de la clase de arma | Como en CS:GO: si cambias de skin, cada una conserva lo suyo |
| Nombre | Gratis, hasta 20 caracteres, sin `" \ < > % ;` ni caracteres de control | Lo ven los demás en el juego; esos caracteres rompen las líneas que lee el plugin o el chat |
| StatTrak | Gratis, se prende y se apaga. Cuenta las kills de verdad: con tu arma (la que te dio el plugin), contra el otro equipo y fuera del calentamiento. Apagado, el contador se guarda | Que el número signifique algo |
| Stickers | Artículos VIP (`kind 'weapon_sticker'`), uno por uno, con monedas VIP. Hasta 4 por skin de arma (lugares 0 a 3), no en cuchillos. Cada sticker comprado va en un arma a la vez: ponerlo en otra lo mueve | Como las skins: VIP y comprados de a uno. Que no se multiplique un sticker caro |
| Catálogo de stickers | De `items_game.txt`, sin autógrafos ni parches ni grafitis, y solo los que tienen imagen en el cliente: 2430 | Los mismos del juego |
| Precios | Por rareza: Básico 100, Alta calidad 150, Notable 400, Exótico 1000, Extraordinario 2500 monedas VIP. Especiales: Crown (Foil) 5000; Howling Dawn y las holo de Katowice 2014 3000; las holo de Katowice 2014 de iBUYPOWER, Titan, Reason, Dignitas, LGB y Vox Eminor 8000 | La misma escala que las skins: lo raro cuesta |
| Stickers en el servidor | Con la extensión PTaH 1.1.4 (atributos 113+4n del sticker y 114+4n del desgaste). Opcional: sin ella el plugin anda y no pone stickers | SourceMod solo no llega a los atributos del arma |
| Sincronización | Web → juego: ya está desde `cml_skins` 1.1.0 (cada ronda). Juego → web: la página vuelve a pedir lo puesto cada 15 s y al volver a la pestaña | Es lo que pidió Kyan con "que se sincronice": lo que cambia en el juego (`!knife`, `!ws`, las kills) aparece solo en la web |

## 1. El flujo

```mermaid
sequenceDiagram
  participant J as Jugador
  participant W as Web (Ajustar)
  participant B as Base
  participant S as Servidor CS:GO (cml_skins 1.2.0)
  J->>W: nombre, StatTrak, stickers
  W->>B: set_my_item_mods / set_my_item_stickers
  S->>B: csstv_loadout (al empezar la ronda)
  B-->>S: líneas K, S, T, N, X
  S->>J: el arma con nombre, contador y stickers
  J->>S: kills con su arma
  S->>B: csstv_stattrak al terminar la ronda
  W->>B: my_loadout cada 15 s
  B-->>W: el contador al día
```

## 2. Base: replanteo 172 (`csgo_port/supabase/172_nombre_stattrak_stickers.sql`, después del 169)

- `shop_items`: `kind` admite `weapon_sticker`, columna `sticker_kit` y sus restricciones; `shop_catalog` la muestra.
- Tablas `game_item_mods` (nombre, StatTrak, kills) y `game_item_stickers` (lugar 0 a 3, un sticker en un solo lugar), con RLS: cada uno ve lo suyo.
- Funciones `set_my_item_mods`, `set_my_item_stickers` y `csstv_stattrak`; `my_loadout` y `csstv_loadout` suman lo nuevo (líneas `T`, `N` y `X`).
- Inversa en `reversas/`, que se niega si alguien ya compró un sticker.
- `csgo_port/skins/catalogo_stickers.sql`, generado por `catalogo.mjs`.

## 3. Plugin `cml_skins` 1.2.0

- Lee `T <clase> <kills>`, `N <clase> <nombre>` y `X <clase> <lugar> <sticker>`.
- Al dar el arma: `m_szCustomName`, `m_nFallbackStatTrak` y la calidad (★ en los cuchillos, StatTrak en las armas), y los stickers por PTaH.
- Si cambia algo en la web, el arma se vuelve a dar en la ronda siguiente.
- Cuenta las kills en el momento y las manda con `csstv_stattrak` al terminar la ronda y al salir.

## 4. Web (`csgo_port/web/172_nombre_stattrak_stickers.patch`)

- API: `PUT /api/v1/shop/csgo/items/{id}/mods` y `PUT /api/v1/shop/csgo/items/{id}/stickers`; `GET /api/v1/shop/csgo?kind=sticker` con dónde está puesto cada uno.
- Tienda › CS:GO: pestaña Stickers (filtros por rareza, búsqueda) y el editor "Ajustar" con nombre, StatTrak, desgaste, semilla y los 4 lugares de stickers. La vista previa y el inventario los muestran.
- Lo puesto se vuelve a pedir cada 15 s y al volver a la pestaña.

## 5. Orden

1. Catálogo de stickers e imágenes.
2. Replanteo 172, su inversa y la prueba en la copia local.
3. API y web, con sus pruebas.
4. Plugin, con bots en el servidor local de CS:GO.
5. Documentación, changelog y capturas.
