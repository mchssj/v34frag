# El capitán del veto elige el lado tras el cuchillo: documentación

## Qué hace

En una partida del matchmaking, el capitán de cada equipo en el servidor es el mismo que vetó los mapas en la web: elige el lado si su equipo gana la ronda de cuchillo (menú, `!stay` o `!switch`) y es el que pide `!rr`.

Antes, la web elegía al capitán del veto (el de más ELO del equipo) y le daba su nombre al equipo (`team_<nick>`), pero el servidor elegía otro capitán al azar al empezar la partida. El nombre del equipo era el de la web y el que elegía el lado, cualquiera.

```mermaid
sequenceDiagram
    participant W as Web (sala)
    participant B as Base
    participant S as Servidor (reporter 2.13.3)
    W->>B: mm_start_veto: is_captain = el de más ELO
    Note over W,B: El capitán veta los mapas
    S->>B: csstv_mm_poll
    B-->>S: ... cap1, cap2 (SteamID de cada capitán)
    S->>S: StartMatch: capitán al azar (PickTeamNames)<br/>y después el de la web (Mm_ApplyCaptains)
    S->>S: Ronda de cuchillo: elige el lado el capitán
```

## El capitán en el servidor

```mermaid
flowchart TD
    A[Empieza la partida] --> B{¿Es una sala del matchmaking<br/>y la base mandó cap1/cap2?}
    B -- No --> R[Capitán al azar, como antes]
    B -- Sí --> C{¿El capitán de la web está<br/>en el lado de su equipo?}
    C -- No --> R
    C -- Sí --> W[Capitán = el de la web]
    W --> D{¿Se va y vuelve?}
    D -- Sí --> W
```

- **De dónde sale:** `mm_lobby_players.is_captain`, que marca `mm_start_veto` (el de más ELO de cada equipo; si empatan, el que más esperó).
- **Qué manda la base:** `csstv_mm_poll` suma `cap1=` y `cap2=` con todos los SteamID de la ficha del capitán (`player_steam_all`), separados por comas. Si al capitán lo reemplazaron (`mm_replace_out`), va vacío.
- **Qué hace el plugin:** guarda `cap1`/`cap2` al tomar la sala y en cada poll del calentamiento (`g_sMmCaptain`). En `StartMatch`, después de nombrar los equipos, `Mm_ApplyCaptains()` pone en `g_iCaptain` al capitán de la web si está en el lado de su equipo.
- **Si no está o se va:** queda el del azar, y si el capitán no está en el servidor, cualquiera de su equipo puede elegir (como antes).
- **Si se reconecta:** con la partida empezada, al volver (`Mm_OnClientJoin`) vuelve a ser el capitán.
- **Compatibilidad:** con una base sin el `172` el plugin no recibe `cap1`/`cap2` y sigue con el azar; un plugin anterior ignora los campos.
- **Reservas de torneo y PCW:** no cambian (capitán al azar en el servidor).

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | En el matchmaking, el capitán del veto también elige el lado tras el cuchillo | [`jugador/buscar-partida.md`](../../manual/jugador/buscar-partida.md) |
| Capitán | En el matchmaking, el capitán del servidor es el que vetó, también si se reconecta | [`capitan/comandos-en-el-servidor.md`](../../manual/capitan/comandos-en-el-servidor.md) |

Ningún comando nuevo ni cambiado: `!stay`, `!switch` y `!rr` son los mismos.

## Términos y privacidad

Sin cambios. El SteamID de los jugadores de la sala ya le llegaba al servidor en el plantel (`t1`/`t2`).

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| `cap1`/`cap2` en el poll | `supabase/replanteo/172_mm_capitan_en_el_servidor.sql` |
| Inversa | `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/172_mm_capitan_en_el_servidor.sql` |
| Lectura y capitán en el plugin | `server/addons/sourcemod/scripting/csstv/mm.inc` (`Mm_ReadCaptains`, `Mm_IsCaptain`, `Mm_ApplyCaptains`, `Mm_OnClientJoin`) |
| Llamada al empezar | `server/addons/sourcemod/scripting/csstv_reporter.sp` (`StartMatch`) |
| Quién elige el lado | `server/addons/sourcemod/scripting/csstv/knife.inc` (`Knife_Captain`, sin cambios) |
