# Plan: levantar los bloqueos de KACR por reconexión

> Planeación original. Pedido por Daniel el 2026-11-28: "a veces el servidor banea temporalmente por IP a los jugadores al hacer retry muchas veces, necesito una manera fácil de poder desbanearlos tanto desde la página como dentro del servidor". Y después: "Helpers, mods y admins pueden quitar esos baneos del KACR".

## Lo que pasa hoy

El bloqueo no es de los baneos de CMLeague: es de **KACR** (`kigen-ac_redux_legacy.smx`), con `kacr_client_antispamconnect "15"`. Si una IP vuelve a conectar antes de 15 s, KACR llama a `BanIdentity(ip, 1, BANFLAG_IP, …)`. El motor guarda el bloqueo en memoria (`addip`), por **1 minuto**, y no queda nada en `banned_ip.cfg`. En el `KACR.log` del 2026-11-28 había 48 casos en el #1, 13 en el #2 y 8 en el #3, casi todos con `STEAM_ID_PENDING`.

El reporter 2.12 deja pasar al motor los baneos con `BANFLAG_IP` (`OnBanIdentity`). `!unban` y `!unbanip` solo tocan la lista de la web, nunca el `removeip` del motor, así que hoy nada levanta el bloqueo salvo `sm_rcon removeip <IP>`, que exige saber la IP.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Quién levanta | Soporte, moderador y admin (`is_support()`), en la web y en el juego | Pedido por Daniel |
| Permiso en el juego | `!desbloquear` sin flag: la base decide por el SteamID de quien lo escribe (rol de la web ≥ soporte). Con la base caída, solo quien tiene el flag `b` y solo los bloqueos de ese servidor | El soporte no tiene grupo de SourceMod |
| Qué se guarda | Cada bloqueo de KACR (IP, nick, SteamID si ya lo tenía, servidor, desde y hasta cuándo, quién lo levantó y por dónde) en `conn_blocks`, durante 30 días | Para listarlos en la web y en el juego |
| Cómo llega el levantamiento al servidor | Por la base. Mientras el servidor tiene un bloqueo vigente, pregunta cada 5 s (`csstv_conn_block_poll`) y hace `removeip` de lo levantado | No hace falta poner la API key del panel en la API, y el pedido sale solo durante el minuto que dura un bloqueo |
| Qué bloqueos toma el reporter | `OnBanIdentity` con `BANFLAG_IP`, una IP exacta, de 1 a 60 minutos y sin cliente que lo pida (`source` 0) | Así se toma lo de KACR (y lo de otro antiflood parecido) y no un `!banip` de un admin, que sigue yendo a la web |
| IP a la vista | La web muestra la IP enmascarada (`181.21.x.x`) al soporte y entera a moderadores y admins. En el juego no se muestra | Para distinguir dos bloqueos sin exponer la IP de nadie al soporte |
| Lugar en la web | Administración › Baneos, pestaña nueva **Bloqueos por reconexión** | El soporte ya entra a Baneos, y a Servidores no |
| Registro | Lo que levanta el soporte va a `support_actions` (`conn_block_lift`) | Como el resto de lo que hace el soporte |
| Lo que no cambia | `kacr_client_antispamconnect` sigue en 15 en los tres | Daniel eligió levantar, no quitar la protección |
| Versión | Reporter **2.13.0**, a #1, #2 y #3 en la misma tanda; replanteo **`162`** | |

## 1. El flujo completo

```mermaid
sequenceDiagram
    participant J as Jugador
    participant K as KACR
    participant R as Reporter
    participant B as Base
    participant S as Soporte o moderador
    J->>K: retry antes de 15 s
    K->>R: BanIdentity(IP, 1 min, BANFLAG_IP)
    R->>B: csstv_conn_block_add (IP, nick, SteamID)
    Note over R: el motor hace addip 1 IP
    S->>B: Levantar (web) o !desbloquear 2 (juego)
    loop cada 5 s mientras haya un bloqueo vigente
        R->>B: csstv_conn_block_poll
        B-->>R: IPs levantadas
    end
    R->>R: removeip IP
    R->>B: marcadas como aplicadas
    J->>R: connect (entra)
```

Si quien levanta está en el mismo servidor del bloqueo, el reporter hace el `removeip` en el acto, sin esperar el poll.

## 2. Base (replanteo `162`)

- Tabla `conn_blocks`: `id`, `server_id` (fk `game_servers`), `ip inet`, `nick`, `steam_id` (o nulo), `blocked_at`, `expires_at`, `lifted_at`, `lifted_by` (uuid o nulo), `lifted_by_name`, `lifted_via` (`web` o `server`), `applied_at`. Índices por `(server_id, expires_at)` y `blocked_at desc`. RLS sin políticas: se lee por funciones.
- `csstv_conn_block_add(p_token, p_ip, p_nick, p_steam, p_minutes)`: anota el bloqueo del servidor del token y borra lo de más de 30 días. Si la misma IP ya tiene uno vigente en ese servidor, lo extiende en vez de duplicarlo.
- `csstv_conn_block_poll(p_token)`: texto con las IPs levantadas sin aplicar de ese servidor (`;` entre ellas), y las marca como aplicadas.
- `csstv_conn_block_list(p_token, p_steam)`: si el SteamID es de una cuenta con rol ≥ soporte, los bloqueos vigentes de los tres servidores en texto compacto (`id|servidor|nick|vence`); si no, error `42501`.
- `csstv_conn_block_lift(p_token, p_steam, p_id)`: lo mismo con el permiso. Levanta y, si es del mismo servidor, lo deja aplicado (el plugin hace el `removeip` en el acto). Lo del soporte va a `support_actions`.
- Para la web: `conn_blocks_list(p_status, p_server, p_q, p_sort, p_limit, p_offset)` (paginada, filtros y orden en la base, con la IP enmascarada para el soporte) y `conn_block_lift(p_id)`, las dos con `is_support()`.

## 3. Reporter 2.13.0 (`csstv/connblocks.inc`)

- `OnBanIdentity`: con `BANFLAG_IP`, IP exacta, 1 a 60 min y `source` 0, busca al cliente que está conectando con esa IP (nick y SteamID, si ya lo tenía), lo guarda en memoria y lo manda a `csstv_conn_block_add`. Sigue devolviendo `Plugin_Continue`: el bloqueo lo pone el motor igual que hoy.
- Timer de 5 s que solo pregunta a la base si hay un bloqueo vigente en memoria, y hace `removeip` de lo que llega.
- `!desbloquear` (`sm_desbloquear`) sin número: lista en el chat los bloqueos vigentes de los tres servidores, numerados (nick, servidor y cuánto falta). `!desbloquear <número>` lo levanta. Con la base caída: la lista local, solo con el flag `b`.
- Sin otra acción sobre los baneos de la web.

## 4. API y web

- `GET /admin/conn-blocks` (`requireSupport`): paginado, con filtros (estado `active`/`lifted`/`expired`/`all`, servidor, texto) y orden (`recent`, `soon`).
- `POST /admin/conn-blocks/:id/lift` (`requireSupport`).
- Pestaña **Bloqueos por reconexión** en Administración › Baneos: tabla con nick, servidor, IP (enmascarada para el soporte), desde, hasta, estado y **Levantar** en los vigentes. Se actualiza sola cada 10 s mientras la pestaña está abierta.

## 5. Manual, términos y privacidad

- Manual: `soporte/` (página nueva de comandos en el servidor y la de baneos), `moderador/comandos-en-el-servidor.md` y `admin/comandos-en-el-servidor.md`.
- Privacidad: una fila nueva de conservación ("Bloqueos por reconexión rápida: IP, nick y servidor", 30 días), en la página y en `terms/`.

## 6. Requisitos antes de empezar

- Nada nuevo: `spcomp` 1.8.0.5963 del servidor local, la API key del panel para subir el `.smx`, y acceso a la base por el túnel.

## 7. Orden de implementación

1. Replanteo `162` e inversa, con una prueba con `rollback`.
2. Reporter 2.13.0, compilado y probado en el servidor local (`csstv_send 0` salvo la prueba controlada).
3. API con pruebas.
4. Web con pruebas.
5. Manual, privacidad, `DOCUMENTACION.md`, `GUIA_IMPLEMENTACION.md`, `CHANGELOG_DISCORD.txt` y `docs/PENDIENTES.md`.
6. Despliegue (con el visto bueno de Daniel): `162`, API y web, y el `.smx` a #1, #2 y #3 en la misma tanda, sin recargar el plugin (entra en el próximo cambio de mapa).
