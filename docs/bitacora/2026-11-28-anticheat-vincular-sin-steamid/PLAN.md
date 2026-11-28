# Plan: vincular el anticheat sin tener el SteamID

> Planeación original (2026-11-28). Estado: **aprobada** (reporte de un jugador, con Daniel).

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| El círculo | `ac_link_approve` deja de pedir una ficha con SteamID | Con "Anticheat obligatorio", la cola pide el agente vinculado; vincular el agente pedía el SteamID; el SteamID se vincula con `!claim` en la primera partida. Un jugador nuevo no podía hacer ninguna de las tres |
| Con qué se reconoce al jugador | Sin cambios: el equipo queda en la cuenta (`ac_devices.user_id`) | Es lo que mira la cola (`mm_state`). En el servidor, el Bridge 1.4.0 da 1 minuto para el `!claim` a quien entra con un SteamID sin vincular |
| Máquina baneada | Sigue sin poder vincularse (`blocked`) | Solo cambia el control del SteamID. Sin ficha con SteamID no hay a quién ponerle el baneo por evasión, como antes |

## 1. El flujo completo

```mermaid
sequenceDiagram
  participant J as Jugador nuevo
  participant A as Agente
  participant W as Web/API
  participant S as Servidor (Bridge)
  J->>A: Vincular con cmleague.lat
  A->>W: código
  J->>W: Aprobar (sin SteamID)
  W-->>A: equipo vinculado a la cuenta
  J->>W: Buscar partida (agente activo)
  J->>S: entra a la sala
  S-->>J: 1 minuto para !claim
  J->>S: !claim CODIGO
  S-->>J: SteamID vinculado, sigue jugando
```

## 2. Base

Replanteo `161_anticheat_vincular_sin_steamid.sql`: `ac_link_approve` igual a la de la `158`, sin el control del SteamID. Inversa en `reversas/`.

## 3. Manual

`jugador/anticheat.md`: se puede vincular el anticheat antes de tener el SteamID.

## 4. Orden de implementación

1. Replanteo, inversa y prueba en la copia local con `rollback`.
2. Manual y bitácora.
3. Producción: la `161` como `supabase_admin` (solo reemplaza una función) y la API por el manual.
