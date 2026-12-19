# Filtrar los stickers de CS:GO por torneo o cápsula

**Estado (2026-12-19): implementado en local, sin desplegar.**

En **Stickers**, en la tienda y en el inventario de CS:GO:

- **Colección:** todos los torneos o uno de los 20, todas las cápsulas o una de las 30, y los sueltos. Cada opción dice cuántos hay en lo buscado.
- **Equipos o Autógrafos,** al elegir torneos que tienen firmas.

```mermaid
flowchart LR
  A[items_game.txt] --> B[catalogo.mjs]
  B --> C[replanteo 198: collection]
  C --> D[API: filtra y cuenta]
  D --> E[Colección y Tipo]
```

- **Código en `shop_items.collection`:** `torneo19` (equipos), `torneo19f` (autógrafos), `capsula4016`, `sueltos`. Los nombres y el orden están en `web/backend/src/lib/sticker-collections.ts`.
- **Reparto:** 6259 de torneos, 613 de cápsulas y 73 sueltos (cupones, mapas en dorado y otros que el juego no pone en una cápsula).
- **Asignados a mano,** por su nombre: 4 de la cápsula de la comunidad 1 (entre ellos Howling Dawn) y 7 de Team Roles.
- Si se agregan stickers, `catalogo.mjs` escribe `catalogo_colecciones.sql` con todos. Un torneo o una cápsula nuevos necesitan su nombre en la API, o no aparecen en la lista.

## Qué cambia para cada rol

- **Jugador:** `jugador/jugar-en-csgo.md`, los filtros de la tienda.
- **Los demás:** sin cambios.

## Términos y privacidad

Sin cambios: no se guarda ni se publica ningún dato nuevo.
