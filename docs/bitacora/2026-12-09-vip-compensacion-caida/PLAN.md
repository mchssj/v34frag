# Plan: devolver el VIP de los días de la caída de MVZG

> Planeación original. Estado: **aprobada por Daniel el 2026-12-09**.

Los servidores #1, #2 y #3 (MVZG) estuvieron caídos desde la tarde del 2026-12-05 hasta la mañana del 2026-12-09 (hora de Colombia). El último mix en MVZG se guardó el 2026-12-05 a las 03:27; en ese tiempo solo hubo 2 mixes en el #4 (Garrys Host), el 2026-12-06. Daniel pidió devolverles esos días a los jugadores que tenían VIP.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Cuánto | **4 días** a cada VIP con fecha de fin | La caída fue de unos 3 días y 17 horas; se redondea a favor del jugador y es fácil de anunciar (Daniel). |
| Quién | Toda cuenta con un período sin revocar que estuviera vigente en algún momento de la caída (2026-12-05 12:00 a 2026-12-09 08:00, Colombia) | Es quien pagó VIP y no lo pudo usar. |
| Lifetime | Nada | No pierden días. |
| VIP vencido durante la caída (JESHO, código de 3 días, venció el 2026-12-07) | **3 días desde que se aplica** | Decisión de Daniel. |
| Cómo | Un período nuevo en `vip_memberships` por cuenta (`source = 'manual'`, nota fija), que empieza donde termina el último período sin revocar (o ahora, si ya venció) | Igual que `admin_vip_grant` al extender: no se reescribe la historia, queda a la vista quién recibió la compensación y se puede revocar sola. |
| Aviso | **Ninguno** en la web | Daniel avisa por Discord. |
| Repetir | El script no hace nada a quien ya tenga un período con la nota de la compensación | Se puede correr dos veces sin duplicar. |

## 1. El flujo

```mermaid
flowchart TD
  A[Cuentas con VIP sin revocar] --> B{¿Vigente en algún momento de la caída?}
  B -- No --> X[Nada]
  B -- Sí --> C{¿Lifetime?}
  C -- Sí --> X
  C -- No --> D{¿Ya tiene la compensación?}
  D -- Sí --> X
  D -- No --> E{¿Su último período sigue vigente?}
  E -- Sí --> F[Período nuevo de 4 días desde el fin del último]
  E -- No --> G[Período nuevo de 3 días desde ahora]
```

## 2. Base de datos

Sin cambios de esquema. Un script de datos, `pruebas/compensacion_vip.sql`, que:

1. Abre una transacción con `lock_timeout`.
2. Arma la lista de cuentas y la muestra (cuenta, fin actual, fin nuevo).
3. Inserta un período por cuenta con la nota `Compensación por la caída de MVZG (2026-12-05 al 2026-12-09)`, sin `granted_by` (no hay sesión).
4. Termina en `rollback`: para aplicarlo de verdad se cambia por `commit`.

Al insertar corren los disparadores de `vip_memberships` (el ranking de clips de la `136`), igual que con cualquier VIP nuevo. El aviso `vip_expiring` ya mira si hay un período que sigue al que vence, así que no avisa de más.

## 3. Requisitos

- Túnel a la base de producción (`PG_*` del `.env`).
- La confirmación de Daniel justo antes del `commit`.

## 4. Orden

1. Correr el script con `rollback` contra producción y revisar la lista con Daniel.
2. Con su visto bueno, correrlo con `commit`.
3. Verificar con `vip_status` que cada cuenta tenga su fin nuevo.
4. `DOCUMENTACION.md`, `GUIA_IMPLEMENTACION.md` y la fila del índice.
