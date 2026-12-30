# Marcos de la tienda que no cargan: documentación

Cloudflare corta por 10 segundos a una IP que hace más de 50 pedidos en 10 s a `cmleague.lat`. La regla no cuenta `/assets/`, la API ni la base, pero sí las imágenes de la tienda (`/cosmetics/` y `/csgo/`).

```mermaid
sequenceDiagram
  participant N as Navegador
  participant C as Cloudflare
  N->>C: 24 marcos por tanda, uno por pedido
  C-->>N: 200
  N->>C: "Ver más": otros 24, y otros 24
  C-->>N: 429 durante 10 s
  Note over N: La imagen queda rota hasta recargar
```

- **Por qué los nuevos:** están al final de la lista. Los primeros entran antes de llegar al límite.
- **Por qué no se veía en el servidor:** el corte es en Cloudflare. En el log de Caddy, los marcos tienen solo `200` y `304`.
- **Caché:** `/cosmetics/*` pasa a guardarse una semana en el navegador, como `/csgo/*`. Para cambiar un cosmético que ya existe hay que darle otro nombre de archivo.

## Qué cambia para cada rol

Nada que aprender: los marcos cargan. El manual no cambia.

## Términos y privacidad

Sin cambios.
