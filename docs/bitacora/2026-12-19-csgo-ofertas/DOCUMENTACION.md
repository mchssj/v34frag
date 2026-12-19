# Ofertas en la tienda de CS:GO: documentación

## Qué hace

Arriba de la Tienda de CS:GO hay una franja **Ofertas** con 15 artículos al azar, cada uno con su descuento de 10 % a 40 %. Cambian cada 2 días a las 00:00 de Argentina. El precio tachado y la etiqueta `−27%` salen también en las listas, en la ficha y en lo que falta de un preset.

```mermaid
sequenceDiagram
  participant T as season:tick (cada 10 min)
  participant B as Base
  participant W as Web
  T->>B: shop_deals_tick()
  B->>B: sortea la tanda que falte (la actual o la siguiente)
  W->>B: shop_catalog: precio con oferta
  W->>B: shop_buy(artículo, precio visto)
  alt ahora cuesta más
    B-->>W: PRICE_CHANGED, no cobra
  else
    B-->>W: comprado
  end
```

## Reglas

- **15 iguales para todos.** De 0 a 5 son stickers (se sortea cuántos); el resto sale entre cuchillos, guantes y skins.
- **Nada se repite** en la tanda siguiente.
- **Descuento:** entero de 10 a 40 por artículo, redondeado al punto. En un cuchillo, un VIP lo tiene sobre su precio VIP.
- **El VIP no cambia:** skins, guantes y stickers siguen siendo solo VIP.
- **Precio visto:** la web manda el precio que mostró. Si ahora cuesta más, no se cobra; si cuesta menos, se cobra lo de ahora.
- **Siempre hay una tanda de adelanto**, que nadie ve: un corte del timer de hasta 2 días no deja la tienda sin ofertas.

## Dónde está

| Qué | Archivo |
|---|---|
| Base | `csgo_port/supabase/193_ofertas.sql` (`shop_deals`, `shop_deals_tick`, `shop_catalog`, `shop_buy`), su corrección `194_ofertas_sin_precio.sql` y la inversa de los dos |
| Sorteo | `web/backend/scripts/season-tick.mts`, en `cmleague-season.timer` |
| API | `routes/shop-csgo.ts` (`deals`, `sort=discount`, `deal` en cada artículo) y `routes/shop.ts` (`?price=`) |
| Web | `features/shop/CsgoDeals.tsx`, `deals.ts`, `CsgoPanel.tsx` y `CsgoPresets.tsx` |

Las cantidades son constantes de `shop_deals_tick`: 15, 5, 10 a 40 y 2 días.

## Qué cambia para cada rol

- **Jugador:** ve las ofertas; sin VIP solo puede comprar los cuchillos. Manual: `jugador/jugar-en-csgo.md` y `jugador/tienda-y-cosmeticos.md`.
- **Admin:** nada que configurar. Manual: `admin/tienda-y-puntos.md`.

## Términos y privacidad

Términos: las ofertas son por tiempo limitado, las de CS:GO se eligen al azar y no se devuelve la diferencia por una compra anterior (`TermsPage.tsx` y `terms/terminos.html`). Privacidad: sin cambios, no hay datos nuevos de personas.
