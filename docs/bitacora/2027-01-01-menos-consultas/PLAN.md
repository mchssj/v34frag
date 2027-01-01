# Plan: menos consultas a la base desde el menú, Jugar y el matchmaking

> Planeación original. Estado: **aprobada** por Daniel (2027-01-01) para implementarla y probarla en local. El despliegue se confirma aparte.

Son los puntos 4, 5 y 6 del [reporte de rendimiento](../../qa/reportes/2026-12-30-rendimiento.md).

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Contadores por tipo de `GET /matches` | Se quitan. Ninguna pantalla los usa (los chips van sin número desde el 2026-10-30) y cada pedido hacía 4 conteos para calcularlos |
| Panel de Jugar | "En vivo" sigue cada 30 s. Ranking y mis partidas, cada 5 minutos y al terminar una partida propia |
| Imágenes de los mapas en "En vivo" | El catálogo se pide solo si hay algo en vivo |
| `mm_tick` | Sigue cada 2 s: de ahí salen los plazos de aceptar, del veto y de la conexión. Solo la limpieza de registros viejos pasa a una vez por hora. Necesita la base local |

## 1. El flujo completo

```mermaid
flowchart LR
  J[Jugar abierto] -->|30 s| V[En vivo]
  J -->|5 min o al terminar una partida| R[Ranking y mis partidas]
  M[Menú] --> P[GET /matches: una consulta y no cinco]
```

## 2. Orden de implementación

1. API: quitar los contadores.
2. Web: separar el panel de Jugar.
3. Base: la limpieza de `mm_tick`, con la base local encendida.
