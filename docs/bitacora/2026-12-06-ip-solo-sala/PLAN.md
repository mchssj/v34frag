# Plan: la dirección de los servidores solo para la sala y el staff

> Planeación original. Estado: **aprobado** por Daniel el 2026-12-06 en el chat ("Hagamos esto"), con las decisiones de la tabla. El motivo: en el #4 (Garrys Host) hubo cortes de red en pleno mix, y hoy cualquiera saca la IP de los servidores desde el inicio de la web, sin sesión.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Quién ve la dirección (`host:puerto`) | Los jugadores de la sala o de la partida, más admin y moderador | Son los que entran al servidor. El soporte, el organizador y el streamer no tienen comandos en el juego |
| "Ver en TV" (SourceTV) | Admin, moderador, soporte y streamers con el HUD activo | El SourceTV usa la misma IP: si es público, la IP también. Los demás siguen viendo el mix en vivo en la web, sin el botón |
| Inicio de la web | Estado sin IP ni **Conectar**: nombre, prendido o no, mapa, jugadores y mixes en vivo | Todos los servidores toman salas del matchmaking; no hace falta entrar desde ahí |
| `matches.server_ip` | Se vacía (con respaldo que solo ve `postgres`) y un trigger lo deja siempre vacío | Solo se escribía copiando `connect_address` junto con `server_id`: no aporta nada y se leía por REST sin sesión |
| Esconderlo de "Buscar servidores" (`setmaster disable`) | Fuera de este plan | Es un cambio de configuración de los servidores, aparte |

## 1. Dónde sale hoy la dirección

| # | Lugar | Quién la ve hoy | Cambio |
|---|---|---|---|
| 1 | `GET /api/v1/servers/status` (inicio) | Cualquiera, sin sesión: `address` y `tv_address` | Se quitan los dos campos. La API sigue consultando por UDP con la dirección, que lee con el cliente de servicio |
| 2 | Vista `game_servers_public` por REST | Cualquiera con la anon key: `connect_address` y `tv_port` | `null` salvo para admin, moderador o `service_role` |
| 3 | Vista `mix_list` (`tv_host`, `tv_port`) y `GET /api/v1/mixes` | Cualquiera, en los mixes en vivo | `null` salvo para quien puede ver el SourceTV (`can_watch_tv()`) |
| 4 | `GET /api/v1/live` y `/live/{uid}` (`tv`) | Cualquiera | Solo con `can_watch_tv()` |
| 5 | `matches.server_ip` por REST y `GET /api/v1/matches/{id}` (`server.address`) | Cualquiera | `server_ip` se vacía. `server.address` solo para los jugadores de la partida, admin y moderador (`can_see_match_server()`) |
| 6 | `match_booking` (torneo y PCW, `connection`) | Planteles, moderador, organizador del torneo y streamers (`match_can_connect`) | Solo planteles, admin y moderador |
| 7 | `GET` de servidores de PCW (`pcw-play`) | Organizador, moderador y admin | `address` `null` para el organizador |
| 8 | `mm_lobby_json` (sala del matchmaking) | Los de la sala | Sin cambios |

## 2. Base (replanteo 177)

```mermaid
flowchart LR
  U[Quien pide] --> A{¿admin o moderador?}
  A -->|sí| D[Dirección]
  A -->|no| P{¿juega esa partida o sala?}
  P -->|sí| D
  P -->|no| N[null]
  U --> T{¿staff o streamer?}
  T -->|sí| TV[SourceTV]
  T -->|no| N2[sin Ver en TV]
```

- `can_watch_tv()`: `is_moderator()`, `is_support()` o streamer activo (`hud_streamers` sin `revoked_at`).
- `can_see_match_server(p_match)`: `is_moderator()`, un lado de la partida (`match_my_side`) o, en un mix, estar en su sala (`mm_lobby_players`) o en sus estadísticas.
- `game_servers_public`, `mix_list` y `match_booking` con esas reglas.
- `matches.server_ip`: respaldo en `matches_server_ip_respaldo` (RLS sin políticas, sin grants), `update … set server_ip = null` y trigger `before insert or update` que lo deja en `null`.
- Prueba en `pruebas/prueba_177.sql`, con `begin;` y `rollback;`.

## 3. API y web

- `services/servers.ts`: sin `address` ni `tv_address`; la consulta de los servidores con `serviceClient`.
- `services/live.ts` y `routes/live.ts`: el `tv` solo si `can_watch_tv()`.
- `routes/matches.ts`: `server.address` según `can_see_match_server()`.
- `routes/pcw-play.ts`: `address` solo para admin y moderador.
- Web: el bloque de servidores del inicio, sin dirección ni **Conectar**. Lo demás ya muestra el botón solo si llega la dirección o el `tv`.
- Pruebas unitarias de la API y de la web que tocan esos campos.

## 4. Documentación

- Manual: `admin/servidores.md` y `streamer/panel-y-retraso.md` (quién ve "Ver en TV"), y lo que diga del inicio.
- Términos y privacidad: se revisa; no son datos personales.
- `CHANGELOG_DISCORD.txt`.

## 5. Despliegue

Replanteo 177 en producción (una transacción, `lock_timeout`), después la API y la web desde `main` (`desplegar.sh`). Antes de desplegar, comprobar sin sesión que `/servers/status`, `game_servers_public`, `mix_list` y `matches` ya no devuelven direcciones.

## Lo que esto no tapa

- Los jugadores de una sala ven la IP: alguien puede entrar a una partida para sacarla.
- Mientras el servidor esté en la lista maestra, sale en "Buscar servidores" del juego.
- Las IP que ya circularon no se recuperan. Si el host da otra, se cambia en Administración › Servidores.
