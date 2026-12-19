# Ofertas en la tienda de CS:GO: guía de implementación

## Estado

Implementado y probado **en local** el 2026-12-19 (rama `feat/steam-csgo`, worktree `v34frag-steamcsgo`). Sin commit ni despliegue.

## Cambios respecto del plan

- El precio visto va como `?price=` y no en el cuerpo: con un cuerpo opcional, la API rechazaba una compra sin cuerpo y con `Content-Type` de JSON.
- Ordenar las ofertas por precio exige elegir un tipo: el de los cuchillos está en otra columna. La franja las ordena por descuento.
- Las 15 ofertas se ven todas, en varias filas (Daniel, 2026-12-19), no en una franja que se desliza. En el celular van de a dos.

## Pruebas

- Base (`pruebas/c193.sh`, con `rollback`): 501 tandas, el cambio de las 00:00, precios, compras con y sin VIP, permisos, e ida y vuelta con la inversa. Dos compras a la vez no se probaron: las sigue ordenando el mismo candado por cuenta de antes.
- API y web: pruebas nuevas en `shop-csgo-routes`, `shop-routes` y `csgo.test.tsx`.
- Navegador, en computador y celular: una compra a 1160 (antes 1450) y una oferta que terminó con la ficha abierta. Lo comprado se borró.

## Despliegue (pendiente)

1. Respaldo y ensayo con `rollback`, como en [`2026-12-18-csgo-guantes`](../2026-12-18-csgo-guantes/GUIA_IMPLEMENTACION.md). La función y la vista se reemplazan con el método de los dueños de ese script.
2. Base: `193_ofertas.sql`. Sortea la primera tanda al aplicarse. La web y la API de antes siguen andando, ya con los precios rebajados.
3. API y después web. La API nueva no anda sin el 193.

No toca los servidores de juego.

## Cómo revertir

Web y API anteriores primero; después `csgo_port/supabase/reversas/193_ofertas.sql`. Lo comprado en oferta queda.
