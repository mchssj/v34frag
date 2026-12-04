# Levantar los bloqueos de KACR por reconexión: documentación

## Qué hace

KACR (`kigen-ac_redux_legacy.smx`, con `kacr_client_antispamconnect "15"`) le bloquea la IP **1 minuto** en el motor (`addip`) a quien vuelve a conectar antes de 15 s, por ejemplo con muchos `retry`. Ese bloqueo no es un baneo de CMLeague. Antes no había forma de levantarlo sin saber la IP (`sm_rcon removeip`).

Desde el reporter **2.13.0** cada bloqueo queda anotado en la base (`conn_blocks`). El soporte, los moderadores y los admins lo levantan desde Administración › Baneos › **Bloqueos por reconexión** o con `!desbloquear` en cualquier servidor. El servidor del bloqueo hace `removeip` en menos de 5 s.

```mermaid
sequenceDiagram
    participant J as Jugador
    participant K as KACR
    participant R as Reporter 2.13.0
    participant B as Base
    participant S as Soporte o moderador
    J->>K: retry antes de 15 s
    K->>R: BanIdentity(IP, 1 min, BANFLAG_IP)
    R->>B: csstv_conn_block_add
    Note over R: el motor bloquea la IP 1 minuto
    S->>B: Levantar (web) o !desbloquear 2
    loop cada 5 s, solo mientras haya un bloqueo vigente
        R->>B: csstv_conn_block_poll
        B-->>R: IPs levantadas
    end
    R->>R: removeip IP
    J->>R: connect (entra)
```

Si `!desbloquear` se usa en el mismo servidor del bloqueo, el `removeip` es en el acto, sin esperar el poll.

## Qué bloqueos se toman

**Desde la 2.13.1** el reporter engancha el comando `addip` del motor (`RegServerCmd`, que lo deja seguir). KACR llama a `BanIdentity` **sin `command`**, y en ese caso SourceMod no dispara `OnBanIdentity` (`banning.inc`): por eso la 2.13.0, que esperaba ese aviso, no anotó ningún bloqueo (`conn_blocks` vacía el 2026-11-29). El motor sí recibe el `addip`. Se anota todo `addip` que cumple:

| Condición | Por qué |
|---|---|
| IPv4 exacta | Es lo que banea KACR; un rango es un `!banip` |
| De 1 a 60 minutos | KACR usa 1; los largos son de un admin |
| Sin un baneo pedido de esa IP en los 10 s anteriores | `OnBanIdentity` y `OnBanClient` (con `command`: `sm_banip`, `sm_addban`, `!ban`…) marcan la IP (`ConnBlocks_SkipNext`) para que su `addip` no se tome como bloqueo |

El bloqueo lo sigue poniendo el motor como antes: el reporter solo lo anota y deja en el log de SourceMod `Bloqueo de KACR (1 min) de "<nick>": se anota en la web.`. Como KACR ya rechazó la conexión, el nick y el SteamID salen de la última conexión de esa IP, que el reporter guarda al conectar y al desconectar (`g_hCbSeen`).

**Después de levantarlo (2.13.2):** KACR lleva su propia cuenta de reconexiones (15 s) y, si el jugador vuelve a conectar enseguida, lo bloquea otra vez. Durante 60 s después del `removeip`, el reporter frena el `addip` de 1 a 60 minutos de esa IP (`Plugin_Handled`, y en el log `Bloqueo de KACR frenado…`). KACR rechaza igual ese intento (*Please wait one minute*), pero no queda bloqueado: el intento siguiente entra.

## Datos (replanteo `162`)

Tabla `conn_blocks`, sin acceso directo (RLS sin políticas, todo por funciones). Se borra lo de más de 30 días en cada alta.

| Columna | Qué guarda |
|---|---|
| `server_id` | El servidor del bloqueo |
| `ip` | La IP bloqueada |
| `nick`, `steam_id` | Del cliente que conectaba (`steam_id` en SteamID64, o nulo) |
| `blocked_at`, `expires_at` | Desde y hasta cuándo (1 a 60 minutos). Si la misma IP vuelve a quedar bloqueada en el mismo servidor estando vigente, se extiende la misma fila |
| `lifted_at`, `lifted_by`, `lifted_by_name`, `lifted_via` | Quién lo levantó y por dónde (`web` o `server`) |
| `applied_at` | Cuándo el servidor hizo `removeip` |

| Función | Quién | Qué hace |
|---|---|---|
| `csstv_conn_block_add(token, ip, nick, steam, minutos)` | Reporter | Anota o extiende el bloqueo |
| `csstv_conn_block_poll(token)` | Reporter | Las IPs levantadas que ese servidor no aplicó (`;` entre ellas) y las marca aplicadas |
| `csstv_conn_block_list(token, steam)` | Reporter (`!desbloquear`) | Los 20 vigentes más nuevos de todos los servidores (`id\|servidor\|nick\|vence`). `42501` si el SteamID no es de una cuenta con rol soporte o más |
| `csstv_conn_block_lift(token, steam, id)` | Reporter (`!desbloquear N`) | Lo levanta. Devuelve la IP si es del mismo servidor (y queda aplicado) o `''` si es de otro |
| `admin_conn_blocks()` | Web (`is_support()`) | Los de los últimos 30 días con `status` (`active`, `lifted`, `expired`) y `search`. El soporte ve la IP enmascarada (`181.21.x.x`) |
| `conn_block_lift(id)` | Web (`is_support()`) | Lo levanta. `P0001` si ya no está vigente, `P0002` si no existe |
| `conn_block_staff(steam)` | Interna | La cuenta con rol soporte, moderador o admin de un SteamID (por `steam_owner`) |

Lo que levanta el soporte queda en `support_actions` con la acción `conn_block_lift` (la `162` la suma al `check`, sin pisar la lista que tenga la base).

## El comando `!desbloquear`

- Sin permiso de SourceMod: la base decide por el SteamID de quien lo escribe (rol de la web soporte, moderador o admin).
- Sin número: lista en el chat los vigentes, numerados, con nick, servidor y segundos que faltan. Con número: levanta ese.
- Con la web caída: solo con el flag `b`, la lista local de ese servidor (en memoria) y `removeip` directo.
- Desde la consola del servidor: siempre la lista local.

## API y web

- `GET /api/v1/admin/conn-blocks` (`requireSupport`): paginado, con `status` (`active` por defecto, `lifted`, `expired`, `all`), `server`, `q` (nick, IP o SteamID64) y orden por `blocked_at` o `expires_at`.
- `POST /api/v1/admin/conn-blocks/{id}/lift` (`requireSupport`): 204.
- `SUPPORT_ACTIONS` suma `conn_block_lift`.
- Web: pestaña **Bloqueos por reconexión** en Administración › Baneos (`ConnBlocksPanel`), visible para soporte, moderadores y admins, con búsqueda, estado, servidor, páginas y **Levantar**. Se pide cada 10 s. En Actividad del soporte: "Bloqueos por reconexión levantados".

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Soporte | Levanta los bloqueos desde la web y con `!desbloquear` | [`soporte/bloqueos-por-reconexion.md`](../../manual/soporte/bloqueos-por-reconexion.md) |
| Moderador | Lo mismo, con la IP entera en la web; `!desbloquear` también con la web caída | `soporte/bloqueos-por-reconexion.md` y [`moderador/comandos-en-el-servidor.md`](../../manual/moderador/comandos-en-el-servidor.md) |
| Admin | Lo mismo que el moderador | Las mismas |
| Jugador, capitán, organizador, streamer, dueño de un servidor externo | Nada (el bloqueo de KACR sigue igual) | — |

## Términos y privacidad

- **Privacidad:** fila nueva de conservación, "Bloqueos del anticheat por reconectar rápido (IP, nick, servidor y quién lo levantó); el soporte ve la IP a medias", 30 días. En `PrivacyPage.tsx` y en `terms/privacidad.html`.
- **Términos:** sin cambios.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Base | `supabase/replanteo/162_bloqueos_kacr.sql`; inversa en `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/162_bloqueos_kacr.sql` |
| Plugin | `server/addons/sourcemod/scripting/csstv/connblocks.inc`, el `addip` y la marca de los baneos pedidos en `csstv/bans.inc` (`OnBanIdentity`, `OnBanClient`) y `csstv_reporter.sp` (2.13.1) |
| API | `web/backend/src/routes/admin-conn-blocks.ts`, `ConnBlock*` en `src/schemas/admin.ts` |
| Web | `web/frontend/src/features/admin/bans/components/ConnBlocksPanel.tsx`, `api/queries.ts`, `lib/search.ts`, `lib/support.ts`, `pages/AdminBansPage.tsx` |
| Pruebas | `pruebas/prueba_162.sql`, `web/backend/test/unit/conn-blocks-routes.test.ts`, `ConnBlocksPanel.test.tsx` |
