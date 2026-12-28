# Marcos de la tienda que no cargan: plan

Pedido por Daniel el 2026-12-28 (`marcos-no-cargan.png`): a veces los marcos nuevos quedan con el ícono de imagen rota.

## Causa

La regla de rate limiting de Cloudflare ([`2026-11-20-proteccion-ddos`](../2026-11-20-proteccion-ddos/)) corta por 10 s a una IP con más de 50 pedidos en 10 s. No cuenta `/assets/`, la API ni la base, pero sí `/cosmetics/`. La tienda muestra 24 marcos por tanda, uno por pedido. Quien baja y toca **Ver más** pasa el límite, y todo lo que pide después recibe un `429`.

Se ve en los nuevos porque están al final de la lista. El navegador no vuelve a pedir una imagen que falló: queda rota hasta recargar.

## Qué se hace

1. Cloudflare: que la regla no cuente `/cosmetics/` ni `/csgo/` (la tienda de CS:GO tiene el mismo problema). La cambia Daniel en el panel.
2. `deploy/vps/Caddyfile`: `/cosmetics/*` con una semana de caché, como `/csgo/*`.

## Qué no se hace

- Reintentar la imagen desde la web: taparía el síntoma y sumaría pedidos durante el bloqueo.
- Mover los archivos a `/assets/`: ahí la caché es de un año y estos nombres no llevan hash.
