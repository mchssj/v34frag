# Plan: el estado de Jugar cuenta las partidas de una cuenta sin leer las de todos

> Planeación original. Estado: **aprobada** por Daniel (2026-12-31) para prepararla y probarla en local. El despliegue se confirma aparte.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Causa | `ac_user_matches` saca un número de `player_overview`, que agrupa las estadísticas de todos los jugadores. `mm_my_live` pasa por ahí 3 veces por pedido |
| Medido en producción | 16 de los 30 ms de `mm_my_live` sin sala (12 cuentas, sin carga, 2026-12-31) |
| Arreglo | Replanteo `207`: contar directo las partidas terminadas de v34 de esa ficha, con el índice que ya existe. El mismo número |
| No calcular el número cuando se le exige a todos | No: la función devuelve ese dato, y con el arreglo cuesta casi nada |
| Llamarla una vez y no tres | No por ahora: obliga a cambiar `mm_block_reason` y sus otros usos para ganar muy poco |

## 1. El flujo completo

```mermaid
flowchart LR
  J[Jugar abierto] --> L[mm_my_live]
  L -->|3 veces| U[ac_user_matches]
  U -->|hoy| T[Estadísticas de todos]
  U ==>|después| P[Partidas de esa ficha]
```

La usan también la entrada a la cola (`mm_join`), el Bridge del anticheat y Administración › Anticheat.

## 2. Requisitos antes de empezar

La Supabase local.

## 3. Orden de implementación

1. Replanteo `207` y su inversa.
2. Prueba en local, con `rollback`: el mismo número para todas las cuentas, los mismos permisos, la inversa y el tiempo.
3. Despliegue solo de la base, cuando Daniel lo confirme. No reinicia nada.
