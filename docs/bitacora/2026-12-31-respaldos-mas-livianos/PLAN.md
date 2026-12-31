# Plan: respaldos más livianos

> Planeación original. Aprobado por Daniel el 2026-12-31.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Evidencia del anticheat | Los archivos de `ac-evidence` salen del respaldo: eran el 70 % de cada copia, duran pocos días y quedaban guardados más de lo que dice `/privacidad` |
| Plazo en R2 | De 14 a 7 días (Daniel) |
| En el VPS | Siguen los últimos 7 |

## 1. El flujo completo

```mermaid
flowchart LR
  A[Base] --> C[Respaldo diario]
  B[Archivos, sin ac-evidence] --> C
  C --> D[VPS: últimos 7]
  C --> E[R2: 7 días]
```

## 2. Orden de implementación

1. `respaldar.sh` y `restaurar.sh`, instalarlos en el VPS.
2. Un respaldo a mano, verificado y subido a R2.
3. Recién entonces, la regla de 7 días en `cmleague-respaldos`.
