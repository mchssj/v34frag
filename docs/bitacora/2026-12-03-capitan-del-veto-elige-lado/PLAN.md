# Plan: el capitán del veto elige el lado tras el cuchillo

> Planeación original. Estado: **propuesta**, pendiente de aprobación.

Reportado por Daniel el 2026-12-03: en una sala del matchmaking, el que elige el lado al ganar la ronda de cuchillo es otro jugador, no el capitán que vetó los mapas en la web.

## Causa

- La web elige un capitán por equipo al armar el veto (`mm_start_veto`: el de más ELO; si empatan, el que más esperó) y lo marca en `mm_lobby_players.is_captain`. Ese capitán veta y le da nombre al equipo (`team_<nick>`).
- El plugin no recibe ese dato. Al empezar la partida, `PickTeamNames()` elige un capitán **al azar** de cada lado (`g_iCaptain`). En una sala, `Match_ApplyTeamNames()` pisa el nombre con el de la web, pero el capitán sigue siendo el del azar. Ese es el que elige el lado (`Knife_Captain`) y el que pide `!rr`.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| De dónde sale el capitán | La base lo manda en el poll de la sala: `cap1=` y `cap2=`, con todos los SteamID de la ficha del capitán | Una ficha puede tener varios SteamID; el plantel (`t1`/`t2`) ya va así desde el replanteo `58` |
| Capitán reemplazado | Si al capitán lo reemplazaron (`mm_replace_out`), no se manda y queda el del azar | El reemplazado ya no juega |
| Capitán que no está al empezar | Queda el del azar, como hoy | No se traba la partida |
| Capitán que se reconecta | Al volver, vuelve a ser el capitán | Su `userid` cambia al reconectar |
| Base vieja (sin `cap1`/`cap2`) | El plugin sigue con el del azar | Se puede subir el plugin antes o después de la base |
| Reservas de torneo y PCW | Fuera de este cambio | El pedido es del matchmaking; ahí el veto lo hace el capitán del equipo (`teams.captain_id`) y se puede sumar después igual |
| `!rr` | Usa el mismo capitán | Ya lee `g_iCaptain` |

## 1. El flujo completo

```mermaid
sequenceDiagram
    participant W as Web (sala)
    participant B as Base
    participant S as Servidor (plugin)
    W->>B: mm_start_veto: is_captain = el de más ELO
    Note over W,B: El capitán veta los mapas
    S->>B: csstv_mm_poll
    B-->>S: t1, t2, ... cap1, cap2 (SteamID del capitán)
    S->>S: StartMatch: PickTeamNames (azar)<br/>y después Mm_ApplyCaptains (el de la web)
    S->>S: Cuchillo: elige el lado g_iCaptain[ganador]
```

## 2. Base: replanteo `172`

- `csstv_mm_poll(text, text, text)`: suma `cap1=` y `cap2=` antes de `forfeit=` (con `pg_temp.reemplazar`, como el `75`), con `string_agg` de `csstv_steam2` sobre `player_steam_all` del `is_captain` de cada equipo que no esté reemplazado.
- Su inversa en `supabase/replanteo/inversas/` (si existe la carpeta), que saca las dos líneas.

## 3. Plugin: reporter 2.13.3

- `csstv/mm.inc`: `g_sMmCaptain[2][256]` (`,STEAM_0:X:Y,…,`), que se lee en `Mm_Take` y en cada poll del calentamiento (`Mm_UpdateRoster`) y se borra en `Mm_Forget`.
- `Mm_CaptainClient(k)`: el jugador conectado del equipo `k` de la sala cuyo SteamID está en `cap<k>`.
- `Mm_ApplyCaptains()`: se llama en `StartMatch` después de `Match_ApplyTeamNames()` y pone en `g_iCaptain[t]` al capitán de la web si está en su lado.
- `Mm_OnClientJoin`: con la partida empezada, si entra el capitán de la web, vuelve a ser `g_iCaptain`.
- El aviso del cuchillo ya nombra al capitán (`%N`): no cambia.

## 4. Manual, legales y changelog

- Manual: la página del jugador que explica la ronda de cuchillo en el matchmaking dice que elige el capitán del veto.
- Términos y privacidad: sin cambios (el SteamID ya va al servidor en `t1`/`t2`).
- `CHANGELOG_DISCORD.txt`.

## 5. Requisitos antes de empezar

- Docker con la copia local para probar el `172` con `rollback`.
- `spcomp` 1.8.0.5963 del servidor local.

## 6. Orden de implementación

1. Replanteo `172` y su inversa; probar con `rollback` sobre la copia local.
2. Plugin 2.13.3 (sobre la 2.13.2, que está subida y sin commit) y compilarlo.
3. Manual, bitácora y changelog.
4. Desplegar (con el visto bueno de Daniel): base primero o después, da igual; el plugin a #1, #2 y #3 en la misma tanda, sin mix en curso, y entra en el próximo cambio de mapa.
5. Commit en `main`, `feat/frontend-fase-1` y `feat/mm-claim-en-sala` cuando Daniel lo pida.
