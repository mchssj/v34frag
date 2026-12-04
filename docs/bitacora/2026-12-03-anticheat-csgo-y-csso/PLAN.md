# Plan: el anticheat en CS:GO y CSSO

> Planeación. Estado: **propuesta**, pendiente de aprobación. Pedido por Kyan el 2026-12-03, junto con los ports a CS:GO ([`csgo_port/`](../../../csgo_port/)) y CSSO ([`2026-12-03-csso`](../2026-12-03-csso/)). Replanteo `171`, después del `168` (varios juegos). Nota: este plan se escribió el 2026-12-04, después del código, para dejar registrado lo que se decidió el 2026-12-03.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Qué reconoce el agente | Además de ClientMod (`CMLauncher.exe`): `csgo.exe` y `csso_win64.exe` o `csso_win32.exe` | Los ejecutables de cada juego |
| Un programa renombrado | Cuenta solo si el ejecutable está junto a la carpeta de su juego (`csgo\` o `csso\`), como en Steam | Que no alcance con renombrar cualquier programa |
| Qué exige el servidor | El juego del servidor (`game_servers.game`): en CS:GO tiene que estar abierto CS:GO, en CSSO, CSSO | Un jugador no entra a CS:GO con el agente viendo solo ClientMod |
| hl2.exe y el EAC de ClientMod | Solo cuentan en v34 | Son de ClientMod: en CS:GO y CSSO no tienen sentido |
| Agente viejo | Uno anterior a 0.7.0 no manda `csgo` ni `csso`: en esos servidores, `game_not_seen` | Se sube `agent_min_version` a 0.7.0 al publicarlo |
| Bridge | 1.7.0 vuelve a exigir el agente en CS:GO y CSSO (la 1.5.0 no lo exigía) | Ya lo reconoce |

## 1. El flujo

```mermaid
sequenceDiagram
  participant A as Agente 0.7.0
  participant API as API
  participant B as Base
  participant S as Bridge 1.7.0 (servidor CS:GO o CSSO)
  A->>API: latido con game.csgo / game.csso
  API->>B: ac_heartbeat (p_game)
  B->>B: ac_devices.game_csgo, game_csso
  S->>B: ac_bridge_player (al entrar)
  B-->>S: ok si está abierto el juego del servidor; si no, game_not_seen
```

## 2. Qué se hace

- **Agente 0.7.0** (`csgo_port/agent/agente_0.7.0_juegos.patch`): `GameScan` reconoce los tres juegos; el latido suma `csgo` y `csso`.
- **Base, replanteo 171** (`csgo_port/supabase/171_anticheat_juegos.sql` y su inversa): `ac_devices.game_csgo` y `game_csso`; `ac_heartbeat` los guarda; `ac_bridge_player` mira el juego del servidor.
- **API** (`csgo_port/web/171_anticheat_juegos.patch`): el esquema del latido acepta `csgo` y `csso`.
- **Bridge 1.7.0** en `csgo_port/` y `csso_port/`.

## 3. Orden

1. Agente y prueba con el juego abierto.
2. Replanteo 171, su inversa y su prueba en la copia local.
3. API y su prueba.
4. Bridge.
5. Documentación.
