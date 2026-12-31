# Arreglos de las primeras partidas de CS:GO: documentación

## Qué hace

Corrige lo que se vio en las primeras partidas del CS:GO #1 (2026-12-31) y suma lo que pidieron los jugadores.

```mermaid
flowchart TD
  A[El juego da o vende una P2000 o una M4A4] --> B{¿Eligió la otra?}
  B -- Sí --> C[cml_skins la cambia, con su skin]
  B -- No --> D[Queda igual]
  C --> E[csstv_sell anota lo que costó]
  D --> E
```

## Los colores de los compañeros

El servidor ya estaba en competitivo. Los colores salen de `m_iCompTeammateColor`, que en nuestros servidores queda en -1. `csstv_qol` 1.6.1-juegos le da a cada jugador un color distinto dentro de su equipo, y lo conserva al cambiar de lado. Con más de 5 por equipo, los que sobran quedan sin color.

Hace falta `sv_competitive_official_5v5 1` (en `gamemode_competitive*_server.cfg`): el juego solo los muestra en un servidor de 10 lugares o menos, y hay 12. Efecto aparte: quien está en el **equipo de espectadores** ve a los jugadores a través de las paredes. Los muertos no (comprobado en el juego).

## El TAB

- **Bajas y muertes:** en CS:GO son siempre las de las estadísticas del reporter, las mismas de la web. Se revisan cada segundo y cada corrección queda en el log como `[TAB]` (60 por partida como máximo). Por eso una baja a un compañero ya no resta en el TAB.
- **Asistencias, MVP y puntos:** los cuenta el juego. Se guardan y se devuelven después de cada reinicio (cambio de lado, prórroga, `!rr`) o si el jugador se reconecta.

## Tiempos

| Qué | Antes | Ahora | Oficial de CS:GO |
|---|---|---|---|
| Ronda, 5 vs 5 | 1:45 | **1:55** | 1:55 |
| Ronda, 2 vs 2 | 1:30 | 1:30 | 1:30 |
| Compra después del freezetime | 0,25 s | **20 s** | 20 s |
| Freezetime / bomba | 15 s / 40 s | igual | 15 s / 40 s |

`mp_buytime` va en minutos en v34 y en **segundos** en CS:GO.

## USP-S o P2000, M4A1-S o M4A4

- `!usp`, `!p2000`, `!m4a1` y `!m4a4`, para todos. **Solo en el calentamiento y en la primera ronda de cada mitad**, también en la prórroga (`csstv_first_round`, que publica el reporter); fuera de eso, el chat lo avisa.
- La pistola se cambia al aparecer, al comprarla y, durante el freezetime, en el momento. La M4, al comprarla y, en el calentamiento, en el momento.
- **El menú del juego sigue mostrando la P2000 y la M4A4.** Sale del inventario de Valve, y desde el servidor no se puede cambiar.
- **Precio:** `CS_OnGetWeaponPrice` cobra lo de la que te toca (M4A1-S 2900, M4A4 3100).
- **`!m4`** compra la M4A1-S con $2900, solo con `!m4a1` elegido: con menos de 3100 el menú no deja. Pasa por la compra del juego, que revisa la zona, el tiempo y la ronda de cuchillo.
- Un arma levantada del piso o de otro jugador no se cambia.
- Se guarda en el servidor (`clientprefs`, cookies `cml_pistola` y `cml_m4`), no en la base. Con más de un servidor de CS:GO habría que pasarlo a la base.

## La skin es del primer dueño (`cml_skins` 1.4.1)

Un arma queda con la skin de quien la tuvo primero, o sin skin si no tenía, aunque pase a otro jugador, la suelte o cambie la ronda. Sirve para pasarle una skin a un compañero. El StatTrak de un arma ajena no cuenta. Un arma pedida con la R llega con la skin de quien la pidió.

## Reemplazos en CS:GO

`!callreplace` está en CS:GO. Quien no vinculó su cuenta de Steam no puede entrar de reemplazo: lo rechazan `mm_replace_take` y `mm_replace_reason` desde el replanteo `190` (comprobado en producción el 2026-12-31). No hubo que cambiar nada.

## `!sell` y pedir un arma con la R

Las reglas son las de v34 ([`2026-10-18-plugin-sell`](../2026-10-18-plugin-sell/) y [`2026-11-02-qol-tanda-3`](../2026-11-02-qol-tanda-3/)), con las 34 armas de CS:GO. `!sell` también vende el Zeus, la molotov o incendiaria y el señuelo.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | `!usp`, `!p2000`, `!m4a1`, `!m4a4`, `!sell` y la R en CS:GO; colores; tiempos | `jugador/comandos-en-el-servidor.md`, `jugador/jugar-en-csgo.md` |

## Términos y privacidad

`/privacidad`: el servidor guarda qué pistola y qué M4 elegiste, con tu SteamID. Términos, sin cambios (solo la fecha, que es la misma para los dos).

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Colores | `csgo_port/scripting/csstv_qol.sp` (`Colors_Assign`, `OnResourceThink`) |
| TAB | `csgo_port/scripting/csstv/qol.inc` (`Board_SyncGO`) |
| Variantes | `csgo_port/scripting/cml_skins.sp` (`Cmd_Variant`, `Prefer`) |
| Venta y pedidos | `csgo_port/scripting/csstv_sell.sp`, `csstv_pedir.sp` |
| Tiempos | `csgo_port/servidor/csgo/cfg/` (`csstv/live.cfg`, `csstv/warmup.cfg`, `gamemode_competitive*_server.cfg`) |
