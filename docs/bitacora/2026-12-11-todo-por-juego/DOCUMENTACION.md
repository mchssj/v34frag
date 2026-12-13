# Todo separado por juego: documentación

> Esta versión cubre la **etapa 1**: baneos, sanciones y equipos. Las etapas 2 (ranking de jugadores, perfil, historial, temporadas y medallas) y 3 (torneos, PCW y el resto de Administración) están en el [`PLAN.md`](PLAN.md).

## Qué hace

El selector de juego de la barra de arriba (CS:S v34 o CS:GO) manda también en Administración y en los equipos. Las pantallas y las opciones son las mismas en los dos juegos; cambian los datos. Un baneo puesto en v34 no aparece ni vale en CS:GO, y cada juego tiene sus equipos.

Al banear, la casilla **Banear en todos los juegos** (apagada por defecto) hace que el baneo valga y se vea en los dos. Todo lo que ya existía quedó como de v34.

```mermaid
flowchart TD
  S[Selector de arriba] --> W[La web pide y guarda con ese juego]
  W --> B{Banear en todos los juegos}
  B -- no --> J[Vale en la cola y los servidores de ese juego]
  B -- sí --> T[Vale en todos]
  W --> E[Equipos, ranking de equipos y sanciones de ese juego]
  V[Servidor] -- su token dice qué juego es --> J
```

## Baneos

| Caso | Qué pasa |
|---|---|
| Baneo en un juego | Frena la cola y los servidores de ese juego. Reemplaza al activo de ese mismo juego |
| Baneo en todos | Frena en los dos. Reemplaza también a los de cada juego que venzan antes o a la vez; los más largos quedan. El formulario avisa cuáles va a levantar |
| Baneo en un juego a quien ya tiene uno en todos | Quedan los dos activos, y el formulario avisa |
| `!ban`, `!addban` y `!banip` | Valen en el juego del servidor |
| `!unban` | Levanta el que frena a la persona en ese servidor, aunque sea de todos los juegos |
| Baneo del anticheat | En todos los juegos. El de evasión vale donde valía el baneo evadido |
| IPs de un baneo | Siguen al baneo. Las sueltas tienen su propio juego |
| Torneos y draft | Cuentan los baneos de v34 y los de todos |
| Comentar perfiles y canjear códigos | Cerrados con un baneo en cualquier juego: el perfil y los puntos son comunes |
| Cupo del soporte | Se cuenta por persona, sumando los dos juegos |

El juego de un baneo no se cambia: hay que levantarlo y poner otro.

## Sanciones y reportes del matchmaking

Cada juego tiene su sanción, su escalón y sus exclusiones. Un reporte es del juego de la partida o la sala; uno del chat del grupo, que no tiene partida, es de v34. **Mis sanciones** y los avisos de Jugar muestran los del juego elegido.

## Equipos

- Cada equipo es de un juego, fijo desde que se crea.
- El nombre, la sigla, el tope de capitanías, el equipo principal y la posición en el ranking son por juego.
- Un equipo abierto por link se ve aunque sea del otro juego, con su juego al lado. Las invitaciones se ven todas, con su juego.
- Un equipo de CS:GO no entra a torneos ni a PCW hasta la etapa 3.

## Lo que sigue siendo común

La cuenta, el SteamID, los roles, los puntos, las monedas VIP, el VIP, los amigos, los bloqueos, las notificaciones, las denuncias de comentarios, tierlists e imágenes, la actividad del soporte y las reglas de los equipos.

## Datos

| Tabla | Cambio |
|---|---|
| `bans.game` | El juego; `null` es en todos |
| `ban_ips.game` | Solo para las IP sueltas |
| `mm_bans.game`, `mm_penalties.game`, `mm_penalty_log.game` | El juego. `mm_penalties` pasa a una fila por persona y juego |
| `teams.game` | El juego del equipo |
| `player_primary_teams` | Nueva: el equipo principal de cada persona en cada juego |

`mm_my_live()` agrega `by_game`, con el bloqueo de cada juego.

## API

`game` es un filtro opcional en los baneos, las IP, los bloqueos por reconexión, los reportes y sanciones de la cola y los equipos. Sin `game` vienen los de todos, salvo en el ranking de equipos, que es el de v34. Al banear o crear un equipo, sin `game` es v34; al banear, `null` es en todos.

`PlayerDetail` suma `bans[]` (todos los activos) y conserva `ban`. `team_lead.led` pasa a ser un número por juego. `ServerStatusItem` suma `game`.

## Permisos de `ban_insert`

La función interna que crea baneos quedó abierta a `anon` y `authenticated` desde el replanteo `170`: con la clave pública de la web, cualquiera podía banear a cualquiera. El `183` la cierra. **En producción sigue como la dejó el `170`** hasta que se aplique esto o se cierre aparte (ver la guía).

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Equipos, sanciones y baneos por juego | `jugador/equipo.md`, `jugador/baneos-y-sanciones.md`, `jugador/jugar-en-csgo.md` |
| Soporte | Banea y levanta sanciones en el juego elegido; casilla de todos los juegos | `soporte/banear-jugador.md`, `soporte/sanciones-matchmaking.md` |
| Moderador | Baneos, equipos, reportes y sanciones del juego elegido; `!ban` vale en el juego del servidor | `moderador/banear-jugador.md`, `moderar-equipos.md`, `sanciones-matchmaking.md`, `reportes-de-jugadores.md`, `comandos-en-el-servidor.md` |
| Admin | Lo mismo, con las IPs y el tope de equipos por líder en cada juego | `admin/equipos.md`, `admin/reportes-matchmaking.md`, `admin/comandos-en-el-servidor.md` |
| Capitán, organizador, streamer y dueño de un servidor externo | Nada más que lo del jugador | — |

## Términos y privacidad

- **Términos, sección 7:** un baneo vale en el juego donde se pone, o en todos si el staff lo decide; los del anticheat, en todos; las sanciones del matchmaking son de cada juego.
- **Términos, comentarios:** un baneo en cualquier juego cierra los comentarios y los votos.
- **Privacidad:** sin cambios. No se guarda ni se publica un dato personal nuevo.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Base y su inversa | `csgo_port/supabase/183_todo_por_juego.sql` y `csgo_port/supabase/reversas/183_todo_por_juego.sql` |
| API, web, manual y términos | `csgo_port/web/183_todo_por_juego.patch` |
| El juego elegido y sus ayudas (`useGame`, `inGame`, `teamsOf`, `scopeLabel`) | `web/frontend/src/features/shell/lib/game.ts` |
| La casilla | `web/frontend/src/features/admin/bans/components/AllGamesCheck.tsx` |
| Pruebas de la base | `pruebas/prueba_todo_por_juego.sql` |
