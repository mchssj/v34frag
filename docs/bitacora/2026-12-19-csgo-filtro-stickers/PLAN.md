# Plan: filtrar los stickers de CS:GO por torneo o cápsula

> Planeación original. Pedido por Daniel el 2026-12-19.

## Cómo está hoy

Hay 6945 stickers a la venta. Se filtran por nombre y rareza. El torneo solo aparece en el nombre, y la cápsula en ningún lado.

## Qué se agrega

En la tienda (y en el inventario) de CS:GO, en **Stickers**:

- **Colección:** todos los torneos o uno (20, de DreamHack 2013 a Paris 2023), todas las cápsulas o una (30), y los sueltos.
- **Tipo,** al elegir torneos: de equipos o autógrafos de jugadores.
- Se combinan con la búsqueda, la rareza, el orden y "Solo lo que tengo".

```mermaid
flowchart LR
  A[Archivos del juego] --> B[catalogo.mjs]
  B --> C[shop_items.collection]
  C --> D[API: filtra y cuenta]
  D --> E[Tienda]
```

## Partes

- **De dónde sale:** de `items_game.txt` (`tournament_event_id` y las listas de cada cápsula). Los que el juego no asigna se ponen a mano: los que por su nombre son de una cápsula, en ella, y el resto en sueltos. Uno que salió en varias va en la primera.
- **Base, replanteo `198`:** llena `shop_items.collection`, que ya existe. Código: `torneo19` (equipos), `torneo19f` (autógrafos), `capsula4016`, `sueltos`.
- **API:** `collection` y `signed` en `GET /api/v1/shop/csgo`. La respuesta trae las colecciones con su cantidad. Los nombres van en la API.
- **Web:** los dos selectores.

## Roles y legales

Cambia para el **jugador** (`jugador/jugar-en-csgo.md`). Términos y privacidad, sin cambios: no se guarda ningún dato nuevo.

## Pruebas y despliegue

Todos los stickers con colección conocida por la API, la inversa, los filtros y la pantalla. A producción: replanteo `198`, API y web, con la aprobación de Daniel. El servidor de juego no cambia.
