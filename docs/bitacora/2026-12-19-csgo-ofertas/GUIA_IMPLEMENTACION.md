# Ofertas en la tienda de CS:GO: guía de implementación

## Estado

**En producción** desde el 2026-12-19 (17:20 UTC): replanteos 193 y 194, API y web `48476934507d`.

## Cambios respecto del plan

- El precio visto va como `?price=` y no en el cuerpo: con un cuerpo opcional, la API rechazaba una compra sin cuerpo y con `Content-Type` de JSON.
- Ordenar las ofertas por precio exige elegir un tipo: el de los cuchillos está en otra columna. La franja las ordena por descuento.
- Las 15 ofertas se ven todas, en varias filas (Daniel, 2026-12-19), no en una franja que se desliza. En el celular van de a dos.

## Pruebas

- Base (`pruebas/c193.sh`, con `rollback`): 501 tandas, el cambio de las 00:00, precios, compras con y sin VIP, permisos, e ida y vuelta con la inversa. Dos compras a la vez no se probaron: las sigue ordenando el mismo candado por cuenta de antes.
- API y web: pruebas nuevas en `shop-csgo-routes`, `shop-routes` y `csgo.test.tsx`.
- Navegador, en computador y celular: una compra a 1160 (antes 1450) y una oferta que terminó con la ficha abierta. Lo comprado se borró.

## Despliegue (hecho el 2026-12-19)

1. Respaldo `20261219T171224Z`, en el VPS y en R2.
2. Ensayo del 193 en producción con `rollback` (`pruebas/generar_sql_193.py`), limpio, y aplicación. Va antes que la API: la API nueva no anda sin él.
3. API y web con `deploy/vps/desplegar.sh`.
4. **Corrección 194.** Al revisar la API pública, las skins en oferta traían `vip_points_price: 1` en vez de vacío: `greatest(1, null)` da 1 en Postgres. No se cobró mal a nadie, porque cada tipo usa su otro precio. Quedó una prueba que lo cubre. **El 193 se aplica siempre con el 194.**

El timer `cmleague-season` corrió con la versión nueva sin errores. No toca los servidores de juego.

## Cómo revertir

Web y API anteriores primero; después `csgo_port/supabase/reversas/193_ofertas.sql`. Lo comprado en oferta queda.
