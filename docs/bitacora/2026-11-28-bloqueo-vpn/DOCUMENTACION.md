# Frenar las VPN y los proxies desde la web: documentación

## Qué hace

Un baneado vuelve con otra cuenta y, si además le banearon la IP ([`2026-11-26-baneo-por-ip`](../2026-11-26-baneo-por-ip/)), le alcanza con una VPN. Ahora la web compara la IP de cada pedido con listas públicas de **VPN**, **datacenters** (donde corren los proxies) y **relevos de privacidad** (Cloudflare WARP e iCloud Private Relay). La IP no sale del VPS: las listas se bajan una vez por día y la comparación se hace en la base.

Funciona en dos etapas, que elige un admin en Administración › Usuarios › **VPN**:

- **Marcar** (empieza así): la cuenta que usa la web desde una IP de las listas queda marcada en `account_ips`. No se frena a nadie.
- **Frenar**: desde esas IPs no se puede **crear una cuenta**, **entrar a la cola**, **unirse a un grupo** (armarlo o aceptar una invitación) ni **aceptar una partida**. Los relevos se marcan pero no se frenan, salvo que esté activo **Frenar también los relevos**.

Las fichas o cuentas con excepción pasan siempre. Los servidores de juego (#1, #2 y #3) no cambian: el freno está solo en la web, que en el matchmaking es la única puerta de entrada.

```mermaid
sequenceDiagram
    participant T as Timer del VPS
    participant L as Listas públicas
    participant U as Usuario
    participant A as API
    participant B as Base
    T->>L: Bajar rangos (09:20 UTC)
    T->>B: vpn_ranges_replace(fuente, rangos, nunca)
    U->>A: Iniciar sesión / entrar a la cola
    A->>B: account_ip_seen() con la IP del usuario
    B->>B: ip_vpn_match(): marca la fila de account_ips
    A->>B: mm_join
    B->>B: trigger mm_ip_guard → request_vpn_blocked()
    alt marcar, relevo, excepción o IP limpia
        B-->>U: Entra a la cola
    else frenar
        B-->>A: error V6501
        A->>B: vpn_block_log('queue')
        A-->>U: 403 VPN_BLOCKED "Desactiva la VPN o el proxy…"
    end
```

## Reglas

```mermaid
flowchart TD
    I[IP del pedido] --> S{¿hay IP pública?}
    S -- no: worker, timers, red interna --> OK[Pasa]
    S -- sí --> M{modo}
    M -- marcar --> OK
    M -- frenar --> R{¿cae en una lista?}
    R -- no --> OK
    R -- relevo, sin block_relays --> OK
    R -- vpn / datacenter / relevo frenado --> E{¿excepción de la ficha o la cuenta?}
    E -- sí --> OK
    E -- no --> F[Frena]
```

- **Qué lista gana.** Si la IP cae en varias, gana **relevo**, después **vpn** y después **datacenter**. iCloud Private Relay sale por rangos de Cloudflare (`104.28.x.x`) que X4BNet marca como VPN; si ganara la VPN, se frenaría a usuarios de iPhone.
- **Nunca se marcan** MVZG (`190.104.34.3`), las IPs del VPS (`VPN_NEVER`) ni los rangos del proxy de Cloudflare (`cloudflare.com/ips-v4` y `ips-v6`). Un rango que los toque no entra.
- **Una descarga mala no vacía la lista.** Si una fuente no responde, tiene más de 1 % de líneas inválidas o trae menos de 100 rangos, el timer no la toca. Si trae menos de la mitad de los rangos que tenía, la base la deja como estaba. En los dos casos, `vpn_sources.status` dice por qué.
- **La marca queda.** `account_ips.vpn_category` y `vpn_source` se ponen la primera vez que la IP cae en una lista y no se borran si la lista cambia. Se van con la fila, a los 90 días.
- **Solo frena la fila propia.** El trigger mira `new.user_id = auth.uid()`: al rechazar una sala, `mm_cancel_lobby` vuelve a poner a los demás en la cola con la sesión de quien rechazó, y eso no se frena. Sin `auth.uid()` (el worker, los servidores) no se frena nada.
- **Sin sesión no hay excepción.** Al crear una cuenta todavía no hay cuenta ni ficha.
- **Registro de intentos.** El error del trigger deshace la transacción, así que el intento lo guarda la API con `vpn_block_log()`. Solo escribe si la conexión de verdad está frenada (no se puede llenar a mano) y una vez por minuto por cuenta, IP y acción. Un pedido directo a la base se frena igual, aunque no quede registrado.

## Las listas

| Fuente (`source`) | Categoría | De dónde | Rangos (2026-11-28) |
|---|---|---|---|
| `x4b_vpn` | `vpn` | [X4BNet `lists_vpn`](https://github.com/X4BNet/lists_vpn) `output/vpn/ipv4.txt` e `ipv6.txt` (MIT, se regenera con GitHub Actions) | 11.955 |
| `x4b_datacenter` | `datacenter` | La misma, `output/datacenter/`. Incluye también las VPN | 54.658 |
| `icloud_relay` | `relevo` | `mask-api.icloud.com/egress-ip-ranges.csv` (la lista oficial de Apple). 285 mil líneas que, unidas, quedan en ~14 mil | 13.948 |
| `cloudflare_warp` | `relevo` | Fija en el código: `104.28.0.0/16` y `2a09:bac0::/29`. Cloudflare no publica los de WARP | 2 |

Todas traen IPv6. El timer une los rangos contiguos y repetidos antes de cargarlos.

## Datos y funciones (replanteo `165`)

| Objeto | Qué es |
|---|---|
| `vpn_ranges` | `source`, `cidr`, `category`, `updated_at`. Índice GiST (`inet_ops`): buscar una IP tarda ~0,25 ms con las listas reales |
| `vpn_sources` | Una fila por fuente: cuántos rangos tiene, cuándo cambió, cuándo se revisó y `status` |
| `vpn_config` | Una fila: `mode` (`marcar` o `frenar`), `block_relays`, quién y cuándo |
| `vpn_exceptions` | `player_id` o `user_id` (uno de los dos), `note`, quién y cuándo |
| `vpn_block_log` | `user_id` (null al registrarse), `ip`, `action` (`signup`, `queue`, `party`, `accept`), `category`, `source`. 90 días |
| `account_ips.vpn_category`, `vpn_source` | La marca "usó VPN" |
| `vpn_ranges_replace(source, category, cidrs, never)` | La usa el timer (solo `service_role`) |
| `ip_vpn_match(ip)` | La categoría y la fuente, o nada |
| `vpn_blocked_for(ip, user)`, `request_vpn_blocked()` | El flujo de arriba. `request_vpn_blocked()` la puede llamar `anon` (el registro) |
| `vpn_block_log(action)` | Registra el intento y devuelve si la conexión está frenada |
| `mm_ip_guard()` | El trigger del `149` (cola, grupo y aceptar), con la VPN después de la IP baneada y el código `V6501` |
| `account_ip_seen()` | La del `149`, más la marca y la limpieza de `vpn_block_log` |
| `admin_vpn_status`, `admin_vpn_config_set`, `admin_vpn_exception_add` y `_remove`, `admin_vpn_exceptions`, `admin_vpn_accounts`, `admin_vpn_block_log`, `admin_vpn_stats` | Admin |
| `admin_ban_ip_candidates` | Suma la columna `vpn` a cada IP |

## La API

- `POST /auth/signup`: después del chequeo de la IP baneada llama a `vpn_block_log('signup')`. Si da `true`, 403 `VPN_BLOCKED`: "Desactiva la VPN o el proxy para crear una cuenta. Si crees que es un error, escríbenos por Discord."
- `POST /api/v1/mm/queue`, `/mm/lobby/accept`, `/mm/party/invites` y `/mm/party/invites/{id}/accept`: si la base responde `V6501`, registran el intento (`queue`, `accept` o `party`) y devuelven 403 `VPN_BLOCKED` con el mensaje de la base.
- `GET /api/v1/mm/state` suma `vpn_blocked`, para que Jugar apague **Buscar partida** sin tener que probar.
- Admin, solo admins: `GET`/`PUT /api/v1/admin/vpn/config`, `GET /api/v1/admin/vpn/stats`, `GET`/`POST /api/v1/admin/vpn/exceptions`, `DELETE /api/v1/admin/vpn/exceptions/{id}`, `GET /api/v1/admin/vpn/accounts` (filtros `q`, `category`, `excepted`, `from`) y `GET /api/v1/admin/vpn/blocks` (`q`, `action`, `category`, `from`). Los listados paginan, filtran y ordenan en la base.

## Las pantallas

- **Administración › Usuarios › VPN:** el estado (modo, relevos, los números de 7 y 14 días y cada lista), **Cuentas marcadas** (con **Dar excepción**), **Excepciones** (con **Quitar**) e **Intentos frenados**.
- **Baneos › IPs y rangos:** cada IP lleva la marca **VPN**, **Datacenter** o **Relevo (WARP o iCloud)**.
- **Jugar:** con la conexión frenada, **Buscar partida** queda apagado con "Desactiva la VPN o el proxy para buscar partida…".
- **Registro, cola, grupo y aceptar:** el error `VPN_BLOCKED` muestra el mismo texto.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Con el freno activo, no puede crear la cuenta ni buscar partida desde una VPN, un proxy o un datacenter (los relevos sí). Ve qué hacer | [`jugador/crear-cuenta.md`](../../manual/jugador/crear-cuenta.md), [`jugador/buscar-partida.md`](../../manual/jugador/buscar-partida.md) |
| Soporte | Qué contestarle a quien no puede jugar por la VPN | [`soporte/banear-jugador.md`](../../manual/soporte/banear-jugador.md) |
| Moderador | Lo mismo, y la marca en las IPs (la ve el admin) | [`moderador/banear-jugador.md`](../../manual/moderador/banear-jugador.md) |
| Admin | La pestaña **VPN**: etapas, relevos, excepciones, números e intentos | [`admin/vpn.md`](../../manual/admin/vpn.md) (nueva), [`admin/usuarios-y-fichas.md`](../../manual/admin/usuarios-y-fichas.md) |
| Capitán, organizador, streamer y dueño de un servidor externo | Nada | — |

Ningún comando del servidor cambia.

## Términos y privacidad

- **`/privacidad`:** la IP con la que se usa la web se compara con listas públicas de VPN, proxies y datacenters, dentro de nuestro servidor y sin mandarla a nadie; si coincide, la cuenta queda marcada (solo admins) y la marca se borra con la IP. Se guarda el intento frenado (cuenta, IP, qué intentó y la lista), solo admins, 90 días. Dos filas nuevas en la tabla de plazos. Rige desde el despliegue, porque la etapa "marcar" ya guarda la marca.
- **`/terminos`:** no se puede crear una cuenta ni usar el matchmaking desde una VPN, un proxy o un servidor en la nube, salvo excepción; los relevos sí. Lleva **En preparación** mientras el modo sea "marcar"; se le quita al pasar a "frenar".

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Base | `supabase/replanteo/165_bloqueo_vpn.sql`; inversa `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/165_bloqueo_vpn.sql` |
| Timer | `web/backend/src/jobs/vpn-ranges.ts`, `web/backend/scripts/vpn-tick.mts` (`pnpm vpn:tick`; `dist/vpn-tick.mjs`), `deploy/vps/cmleague-vpn.service` y `.timer`, `VPN_NEVER` en `/etc/cmleague/season.env` |
| API | `web/backend/src/routes/admin-vpn.ts`, `src/schemas/vpn.ts`, `src/routes/auth.ts` (registro), `src/routes/mm.ts` (`vpnLogged`, `vpn_blocked`), `src/lib/errors.ts` (`V6501` → `VPN_BLOCKED`) |
| Web | `web/frontend/src/features/admin/users/components/VpnTab.tsx`, `features/admin/users/api/vpn.ts`, `features/admin/lib/vpn.ts`, `features/admin/bans/components/BanIpsSection.tsx`, `features/matchmaking/PlayBar.tsx`, `src/api/errors.ts` |
| Manual | `docs/manual/admin/vpn.md` y las páginas de la tabla de roles |
| Legales | `web/frontend/src/features/legal/pages/PrivacyPage.tsx` y `TermsPage.tsx`, `terms/privacidad.html` y `terms/terminos.html` |
