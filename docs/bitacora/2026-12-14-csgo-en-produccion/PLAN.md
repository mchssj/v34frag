# Plan: CS:GO en producción (CMLeague 3.0.0)

> Planeación original. Estado: **aprobado** por Daniel el 2026-12-14 ("lleva a main y despliega en producción").

Pedido de Daniel (2026-12-14): llevar el port de CS:GO a `main` y desplegarlo en producción, con **CS:GO deshabilitado por defecto** y **sin avisar** que se deshabilitó, porque nunca estuvo habilitado. Es la versión **3.0.0** de CMLeague.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Alcance | Base (replanteos 178 a 189 y catálogos), API y web (Daniel) | Los cambios andan con el reporter actual de v34. Los plugins de CS:GO, el launcher y el agente 0.7.3 van en otra tanda (hay que compilarlos y armar un servidor de CS:GO) |
| Ramas | Solo `main` (Daniel) | `main` es lo desplegado. Las ramas del matchmaking se ponen al día después, si hace falta |
| CS:GO | Deshabilitado con un `update` directo al final del 189, sin `admin_set_game_enabled` | Así no sale ningún aviso |
| Imágenes de la tienda | En el R2 de Daniel (bucket `cmleague-descargas`, carpeta `csgo/`, `descargas.cmleague.lat/csgo/`), no en el VPS | Daniel: "habíamos dicho que en un R2" |

## Pasos

```mermaid
flowchart TD
  A[Parches de csgo_port/web sobre main] --> B[Pruebas de API y web]
  B --> C[Ensayo de 178 a 189 en producción con rollback]
  C --> D[Respaldo de la base]
  D --> E[178 a 189 con commit, sin salas abiertas]
  E --> F[Commit y merge de feat/csgo-port en main]
  F --> G[desplegar.sh api y web]
  G --> H[Imágenes al R2]
```

1. Una rama desde `origin/main` con los 19 parches, en orden, y los conflictos con el 187 resueltos.
2. Pruebas de la API (`pnpm test`) y de la web (`tsc`, `eslint` y `vitest`).
3. Ensayo en producción: todos los replanteos y las pruebas del 188 y el 189 en una transacción con `rollback` y `lock_timeout = 5s`.
4. Respaldo con `cmleague-respaldar`.
5. Aplicar, sin salas abiertas.
6. Merge a `main` y push. Despliegue de la API y la web.
7. Las imágenes de `public/csgo/` al R2.
