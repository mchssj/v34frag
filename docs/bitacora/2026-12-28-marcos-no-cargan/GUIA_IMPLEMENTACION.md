# Marcos de la tienda que no cargan: guía

## Estado

**Arreglado en producción el 2026-12-29:** Daniel sacó `/cosmetics/` y `/csgo/` de la regla de Cloudflare. Falta el `Caddyfile`, que solo suma caché para las visitas siguientes.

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

Repetida con la regla cambiada (2026-12-29): 194 pedidos de marcos y 110 a `/csgo/`, todos `200`. El `Caddyfile` pasa `caddy adapt` (sin el `import` del acceso); falta `caddy validate` al copiarlo.

## Cómo revertir

Sacar las dos condiciones de la regla y volver al `Caddyfile` anterior.
