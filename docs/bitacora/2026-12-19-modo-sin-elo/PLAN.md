# Plan: un modo sin ELO no mueve el ELO

> Planeación original. Estado: **propuesta**, pendiente de aprobación para producción.

Pedido por Daniel el 2026-12-19: por ahora, el 2 vs 2 de CS:GO no tiene ELO.

## Problema

"Afecta al ELO" (`mm_mode_settings.affects_elo`) ya está apagado en el 2 vs 2, pero solo esconde los puntos en juego de la sala. `elo_apply_match` no lo mira: al llegar el resultado movería el ELO de CS:GO, que es el del 5 vs 5. No pasó nunca: no hubo salas de un modo sin ELO.

## Solución

Replanteo `195`: `elo_apply_match_base` no aplica nada si la partida es de una sala con `affects_elo = false`, igual que ya hace con los mapas de una PCW. Vale para cualquier juego y también al recalcular. La sala guarda el valor al crearse, así que cambiar el ajuste después no toca las partidas ya jugadas.

```mermaid
flowchart LR
  R[Resultado] --> S{¿Sala con ELO?}
  S -->|sí| E[Suma o resta ELO]
  S -->|no| G[Guarda la partida y sus estadísticas]
```

## Fuera de alcance

- El 2 vs 2 sigue usando el ELO de CS:GO para emparejar y armar los equipos.
- Un ELO propio del 2 vs 2, para más adelante.

## Pruebas y despliegue

Prueba en local con `rollback`; en producción, ensayo con `rollback` y aplicación. Solo la base. Se revierte con `reversas/195_modo_sin_elo.sql`.
