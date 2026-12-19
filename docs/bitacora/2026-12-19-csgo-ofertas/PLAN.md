# Plan: ofertas en la tienda de CS:GO

> Planeación original. Estado: **propuesta**, pendiente de aprobación.

## Pedido

Daniel, 2026-12-19: en la tienda de CS:GO, 15 artículos al azar con descuento, entre 10 % y 40 % (también al azar), que cambien cada 2 días. Salen de todo lo que se puede comprar, con un máximo de 5 stickers entre los 15.

## Lo que hay hoy

- La tienda de v34 ya tiene "Ofertas de la semana" (`shop_weekly()`): 6 artículos, un mismo descuento del 25 % y cambio cada lunes. CS:GO quedó afuera a propósito (replanteo 179).
- A la venta en CS:GO (producción, 2026-12-19):

| Tipo | Cantidad | Precio en puntos | Quién compra |
|---|---|---|---|
| Cuchillos | 19 | 1750 a 3600 (VIP: 1400 a 2900) | Todos |
| Guantes | 72 | 3000 | VIP |
| Skins | 1623 | 200 a 5750 | VIP |
| Stickers | 6945 | 100 a 4800 | VIP |

## Reglas

1. **15 ofertas, iguales para todos**, sin repetir artículo. Solo artículos activos y con precio.
2. **Stickers:** en cada tanda se sortea cuántos hay, de 0 a 5. Si se sorteara todo junto con un tope, casi siempre saldrían 5, porque 8 de cada 10 artículos son stickers.
3. **El resto** (10 a 15) sale al azar entre cuchillos, guantes y skins, todos con la misma probabilidad. Como casi todo son skins, saldrán guantes en unas dos de cada cinco tandas y algún cuchillo en una de cada ocho.
4. **Descuento:** un entero de 10 a 40, sorteado para cada artículo. El precio se redondea al punto.
5. **Cambio:** cada 2 días a las 00:00 de Argentina, la misma hora que las ofertas de v34.
6. **Sin repetir la tanda anterior:** lo que estuvo en oferta no sale en la siguiente.
7. **Cuchillos y VIP:** el descuento se aplica al precio que le toca a cada uno. Un VIP lo paga sobre su precio VIP.
8. **El VIP no cambia:** skins, guantes y stickers siguen siendo solo para VIP. Quien no es VIP ve las ofertas, pero solo puede comprar los cuchillos.
9. **CS:GO deshabilitado:** las tandas siguen cambiando, pero no se compra, como hoy.

## Diseño

```mermaid
flowchart LR
  T[timer del VPS] --> S[shop_deals_tick: sortea si falta una tanda]
  S --> D[(shop_deals)]
  D --> C[shop_catalog: precio con descuento]
  C --> W[Tienda de CS:GO]
  C --> B[shop_buy: cobra ese precio]
```

### Base (replanteo 193)

- Tabla `shop_deals`: artículo, porcentaje, inicio y fin. Se guarda en lugar de calcularse al vuelo: la tanda no cambia si se toca el catálogo y queda el historial de qué se ofreció.
- `shop_deals_tick()`: crea la tanda actual y la siguiente si faltan. Con una de adelanto, un corte del timer no deja la tienda sin ofertas. Correrla dos veces no cambia nada.
- La tanda siguiente no la ve nadie: los permisos solo muestran la vigente.
- `shop_catalog`: el precio final, el de antes, el porcentaje y hasta cuándo. Así ordenar por precio usa el precio con descuento.
- `shop_buy`: cobra el precio con descuento, calculado en la base. Recibe además el precio que la persona vio: si la oferta terminó mientras miraba, no cobra y avisa que el precio cambió.
- `csgo_preset_item` y lo demás que muestre precios de CS:GO usan el mismo cálculo.
- Inversa en `reversas/`.

### API

- `GET /api/v1/shop/csgo`: cada artículo con su oferta, y el filtro `deals` para pedir solo las 15, con paginación, filtros y orden como los demás listados.
- La compra acepta el precio visto, opcional: la web abierta con la versión anterior sigue comprando.
- El sorteo corre dentro de un timer que ya existe en el VPS. No se instala nada nuevo.

### Web

- Franja **Ofertas** arriba de la Tienda de CS:GO: las 15, con imagen, precio tachado, precio nuevo, `−27 %` y cuánto falta para que cambien.
- La misma etiqueta y el precio tachado en las listas de cuchillos, guantes, skins y stickers, en los presets y en la confirmación de compra.
- Lo que ya se tiene sale como "Lo tienes". Tocar una oferta abre el artículo, como en el resto de la tienda.

## Documentos

- Manual: `jugador/jugar-en-csgo.md`, `jugador/tienda-y-cosmeticos.md` y `admin/tienda-y-puntos.md`.
- Términos: en "Puntos, tienda y misiones", que las ofertas son por tiempo limitado y se eligen al azar (`TermsPage.tsx` y `terms/terminos.html`). Privacidad: sin cambios, no hay datos nuevos de personas.
- `CHANGELOG_DISCORD.txt`.

## Qué no entra

- Cambiar las cantidades desde Administración: 15, 5, 10 a 40 % y 2 días quedan en la base.
- Avisar por campana o Discord cuando cambian.
- Las ofertas de v34 y los plugins del servidor: no se tocan.

## Pruebas

- Base: 500 tandas simuladas con `rollback` (15 sin repetir, de 0 a 5 stickers, de 10 a 40 %, nada de la tanda anterior), el borde de las 00:00, compra con y sin VIP, precio vencido, dos compras a la vez y la ida y vuelta con la inversa.
- API y web: pruebas nuevas, las suites completas y una mirada en el navegador, en computador y celular.

## Orden

1. Todo en local, con CS:GO habilitado en la copia.
2. Revisión de Daniel en el navegador.
3. Con su visto bueno: respaldo, ensayo, base, API y web.
