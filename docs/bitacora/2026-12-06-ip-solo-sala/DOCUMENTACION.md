# La dirección de los servidores solo para la sala y el staff: documentación

## Qué es

Hasta el 2026-12-06, cualquiera sacaba la IP de los servidores de la web sin iniciar sesión: el estado del inicio (`/api/v1/servers/status`), la vista `game_servers_public` y la columna `matches.server_ip` por REST con la anon key, el detalle de cualquier partida y el SourceTV de los mixes en vivo. En el #4 (Garrys Host) hubo cortes de red en pleno mix, y una IP pública es lo primero que necesita quien quiere tirar un servidor.

Ahora la dirección solo la ven los que juegan la partida o la sala, los moderadores y los admins. El SourceTV, que muestra la misma IP, solo el staff (soporte, moderador y admin) y los streamers.

```mermaid
flowchart TD
  Q[Pedido a la web o a la base] --> M{¿moderador o admin?}
  M -->|sí| D[Dirección y SourceTV]
  M -->|no| J{¿juega esa partida o sala?}
  J -->|sí| DIR[Dirección]
  J -->|no| X[null]
  Q --> T{¿soporte o streamer activo?}
  T -->|sí| TV[SourceTV]
  T -->|no| X2[sin Ver en TV]
```

## Quién ve qué

| Dato | Sin sesión | Jugador común | Jugador de la partida o la sala | Organizador | Soporte | Streamer | Moderador y admin |
|---|---|---|---|---|---|---|---|
| Dirección en el inicio | No | No | No | No | No | No | No (está en Administración) |
| Dirección de una partida (`GET /api/v1/matches/{id}`) | No | No | Sí | No | No | No | Sí |
| Conexión de torneo o PCW (`match_booking`) | No | No | Sí (planteles) | **Ya no** | No | **Ya no** | Sí |
| Sala del matchmaking (`mm_lobby_json`) | | | Sí (sin cambios) | | | | |
| Servidores para una PCW (`GET /api/v1/servers`) | | | | Sin dirección | | | Con dirección |
| SourceTV (`tv` de `/mixes`, `/mixes/live`) | No | No | No | No | Sí | Sí | Sí |

## La base (replanteo 177)

| Objeto | Qué hace |
|---|---|
| `can_watch_tv()` | `is_support()` (soporte, moderador o admin) o streamer activo en `hud_streamers` |
| `can_see_match_server(p_match)` | `is_moderator()`, `match_my_side(p_match) > 0`, la cuenta está en `match_player_stats` de esa partida (por su ficha) o en `mm_lobby_players` de su sala |
| `game_servers_public` | `connect_address` y `tv_port` en `null`, salvo para `service_role` (la API) o `is_moderator()` |
| `mix_list` | `tv_host` y `tv_port` solo con `can_watch_tv()` |
| `match_can_connect` | Planteles, moderador y admin. Antes también el organizador del torneo y los streamers |
| `matches.server_ip` | Vacía. Era una copia de `connect_address` que se escribía junto con `server_id`. El trigger `matches_sin_server_ip` la deja en `null`. Lo que tenía quedó en `matches_server_ip_respaldo` (RLS sin políticas: solo `postgres`) |

La firma de ninguna función cambia: la API desplegada antes de la 177 sigue andando, solo que deja de recibir direcciones.

## La API

- `GET /api/v1/servers/status`: sin `address` ni `tv_address`. La consulta UDP sigue usando la dirección, que la API lee con el cliente de servicio (`SUPABASE_SERVICE_KEY`). Sin esa clave, como en una máquina sin configurar, los servidores salen apagados.
- `GET /api/v1/mixes/live` y `/mixes/live/{uid}`: `tv` solo si `can_watch_tv()`. La dirección se lee con el cliente de servicio.
- `GET /api/v1/matches/{id}`: `server.address` solo si `can_see_match_server()`. `server` es `null` si la partida no tiene `server_id` (antes salía con `server_ip`).
- `GET /api/v1/servers` (PCW): la vista ya devuelve `null` al organizador; solo cambió la descripción.

## La web

- Se borró `claimServer` (en `features/public/lib/format.ts`), que nadie usaba.
- El inicio ya no mostraba **Conectar**. Los botones **Conectar** y **Ver en TV** de las otras pantallas ya salían solo si llegaba la dirección o el `tv`: no hubo que tocarlos.

## Lo que no tapa

- Los jugadores de una sala ven la IP: alguien puede entrar a una partida para sacarla.
- Mientras el servidor esté en la lista maestra, sale en "Buscar servidores" del juego (`setmaster disable` es aparte).
- Las IP que ya circularon no se pueden esconder. Si el host da otra, se cambia en Administración › Servidores.

## Qué cambia para cada rol

- **Jugador y capitán:** el inicio no muestra la IP y no ven **Ver en TV**. En la sala de su partida, todo sigue igual. Manual: `jugador/para-ti.md` (ya no habla del botón **TV**).
- **Organizador:** ya no ve la conexión de las partidas de su torneo, ni la dirección en la lista de servidores para una PCW.
- **Soporte:** ve **Ver en TV**, pero no la dirección de las partidas que no juega.
- **Streamer:** sigue viendo **Ver en TV** y su panel del HUD; ya no ve la conexión de las partidas de torneo y PCW.
- **Moderador y admin:** sin cambios. Manual: `admin/servidores.md` (quién ve la dirección y la SourceTV).

## Términos y privacidad

Sin cambios: la dirección de los servidores no es un dato personal, y los legales no dicen quién la ve.
