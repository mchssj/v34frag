# Marcos de la tienda que no cargan: guía

## Estado

`deploy/vps/Caddyfile` cambiado, sin desplegar. **La regla de Cloudflare la tiene que cambiar Daniel: es lo que lo arregla.** La caché sola ayuda en las visitas siguientes, no en la primera.

## Despliegue

1. **Cloudflare** › `cmleague.lat` › Security › WAF › Rate limiting rules: sumar a la expresión, junto a la de `/assets/`:

   ```
   and not starts_with(http.request.uri.path, "/cosmetics/") and not starts_with(http.request.uri.path, "/csgo/")
   ```

2. **Caddy:** copiar el `Caddyfile` al VPS, `caddy validate` y recargar.

## Pruebas (2026-12-28)

| Prueba | Resultado |
|---|---|
| 180 pedidos de marcos a producción en 9 s | `429` con `retry-after: 10` desde el segundo 6,6; 64 de 194 rechazados |
| 210 pedidos en dos ráfagas seguidas | Todos `200`: el conteo de Cloudflare tarda unos segundos en cortar. Por eso falla "a veces" |
| Los 105 marcos, uno por uno | `200` y con su tipo: no falta ningún archivo |

Falta repetir la primera después de cambiar la regla: tiene que dar todo `200`. El `Caddyfile` no se validó con `caddy validate`.

## Cómo revertir

Sacar las dos condiciones de la regla y volver al `Caddyfile` anterior.
