# Plan: filtros de clips y la estrella en la ficha pública

> Planeación original. Pedido por Daniel el 2026-12-30.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Estrella | También en la ficha pública, pestaña **Clips**, solo en la propia: los favoritos siguen siendo privados y de clips propios (replanteo `200`) |
| Filtros | Tipo (ACE, 1v4, 4K…), mapa y día, en la ficha pública (para todos) y en **Mi perfil › Clips** (se combinan con **Favoritos**) |
| Dónde se filtra | En la web: las dos listas ya llegan completas. Sin cambios en la base ni en la API |

## Orden

1. `useClipFilters` y `ClipStar`, compartidos por las dos pantallas.
2. Pruebas, navegador, manual y bitácora.
