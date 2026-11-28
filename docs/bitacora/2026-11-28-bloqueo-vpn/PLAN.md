# Plan: frenar las VPN y los proxies desde la web

> Planeación original. Estado: **propuesta**, pendiente de aprobación.

Un baneado vuelve con otra cuenta, y si además le banearon la IP ([`2026-11-26-baneo-por-ip`](../2026-11-26-baneo-por-ip/)), le basta una VPN para saltearlo. Propuesto por Kyan el 2026-11-28 y ajustado con Daniel el mismo día: frenar las VPN, los proxies y los datacenters **solo en la web**, que en el matchmaking es la única puerta de entrada. Cada sala tiene su propia contraseña en el servidor, así que para jugar hay que pasar por la cola.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Dónde se frena | **Solo en la web**: la base (triggers) y la API (registro). No toca el reporter ni los servidores #1, #2 y #3 | Kyan. En el matchmaking, la cola es la única puerta de entrada. No hay despliegue a los servidores ni riesgo de cortar un mix |
| Qué frena | **Crear una cuenta**, **entrar a la cola**, **unirse a un grupo** y **aceptar una partida**. Son los mismos lugares que el baneo por IP | Kyan. El registro es lo que más importa contra los baneados que vuelven con otra cuenta |
| De dónde sale la lista | **Listas públicas** de rangos de VPN y de datacenters, que **un timer del VPS baja una vez por día** a la base. Ningún servicio externo consulta la IP en el momento | Kyan. La IP del jugador no sale del VPS. proxycheck.io (o parecido) queda para más adelante, con su propio plan y su cambio en `/privacidad` |
| Las dos etapas | **1) Marcar:** se marcan las cuentas y no se frena a nadie. **2) Frenar:** lo activa Daniel con un interruptor en Administración, cuando lo marcado muestre pocos errores. Se sugieren dos semanas de marcar | Daniel, 2026-11-28. Las listas se equivocan: hay que medir cuántas cuentas legítimas agarran antes de frenar a nadie |
| Relevos de privacidad | **Cloudflare WARP** (la app 1.1.1.1) e **iCloud Private Relay** van en su propia categoría, **"relevo"**, que **se marca pero no se frena** aunque el interruptor esté en "frenar". Hay un segundo interruptor para frenarlos | Son muy usados en LatAm por gente que no busca esconderse. Con WARP, la IP que llega en `CF-Connecting-IP` es una de Cloudflare |
| Marca "usó VPN" | Al registrar la IP de la cuenta (`account_ip_seen`), si cae en un rango de la lista, se guarda la categoría y la fuente en esa fila de `account_ips`. Se borra a los 90 días, con la fila | Kyan. Sirve para encontrar cuentas duplicadas aunque no se frene |
| Excepciones | Por **ficha** o por **cuenta**, como las del baneo por IP. Sin sesión (al registrarse) no hay excepción posible | Igual que en `2026-11-26-baneo-por-ip` |
| Quién las administra | **Solo admins**, en una pestaña nueva, **Administración › VPN** | Son los únicos que ven las IPs |
| Registro de intentos | Cada intento frenado queda guardado (cuenta, IP, acción, categoría y fuente). 90 días, solo admins | Para medir el efecto y atender reclamos |
| IPv6 | Las listas tienen que traer rangos IPv6. Si la fuente elegida no los trae, se suma otra que sí, o los rangos IPv6 de los ASN de datacenters | El baneo por IP ya se quedó corto con IPv6 |
| Mensaje | Distinto al del baneo por IP: "Desactiva la VPN o el proxy para buscar partida. Si crees que es un error, escríbenos por Discord." En el registro: "… para crear una cuenta" | Para que la persona sepa qué hacer |
| Ramas | El replanteo, la API y el timer van en `main`, `feat/frontend-fase-1` y `feat/mm-claim-en-sala`. La web, en `main` y `feat/frontend-fase-1` | CLAUDE.md: todo lo desplegado va en `main`, y lo del matchmaking también en sus dos ramas |
| Registro directo a Supabase Auth | **Último paso**: Caddy corta `/auth/v1/signup` para todo lo que no venga de `127.0.0.1` (la API) | Daniel, 2026-11-28. Hoy, con la clave anónima, se puede crear una cuenta con un `POST` directo a `db.cmleague.lat/auth/v1/signup`, sin pasar por la API. Así se esquiva el control de la IP baneada, y se esquivaría el de VPN |

### Lo que no cubre

- **Los servidores no se enteran.** No hay control para quien entre a un servidor sin pasar por la cola: un mix libre, o un servidor sin contraseña, como el #3 del 2026-11-21 al 2026-11-22. Si hace falta, va en un plan aparte, en el reporter.
- **Sacar la cuenta desde otra conexión.** La persona puede crear la cuenta y entrar a la cola desde los datos del celular, y después jugar desde donde quiera. Pasa igual con cualquier bloqueo por IP.
- **VPN que no están en la lista.** Las VPN residenciales y las que estrenan rangos no aparecen hasta que la lista se actualiza, y algunas nunca.

## 1. El flujo completo

```mermaid
sequenceDiagram
    participant T as Timer del VPS
    participant L as Listas públicas
    participant U as Usuario
    participant A as API
    participant B as Base
    T->>L: Bajar rangos (1 vez por día)
    T->>B: vpn_ranges_replace(fuente, rangos)
    U->>A: Iniciar sesión / entrar a la cola
    A->>B: account_ip_seen() con X-Forwarded-For
    B->>B: ¿la IP cae en vpn_ranges?<br/>marca la fila de account_ips
    A->>B: mm_join
    B->>B: trigger: request_vpn_blocked()
    alt modo "marcar", excepción o relevo
        B-->>U: Entra a la cola
    else modo "frenar"
        B-->>A: error vpn_blocked
        A->>B: vpn_block_log(...)
        A-->>U: Desactiva la VPN o el proxy…
    end
```

```mermaid
flowchart TD
    I[IP del pedido] --> R{¿cae en vpn_ranges?}
    R -- no --> OK[Pasa]
    R -- sí --> M{modo}
    M -- marcar --> OK
    M -- frenar --> C{categoría}
    C -- relevo y no se frenan relevos --> OK
    C -- vpn / datacenter / relevo frenado --> E{¿excepción para la ficha o la cuenta?}
    E -- sí --> OK
    E -- no --> F[Frena]
```

## 2. Las listas

- **Fuente:** [X4BNet `lists_vpn`](https://github.com/X4BNet/lists_vpn) (aprobada por Daniel el 2026-11-28): rangos de proveedores de VPN (categoría `vpn`) y de datacenters (categoría `datacenter`). Antes de implementar hay que confirmar la licencia, la frecuencia de actualización y si trae IPv6. Si no trae IPv6, se suma otra fuente para esos rangos.
- **Relevos:** los rangos de salida de Cloudflare WARP y la lista oficial de egress de iCloud Private Relay (`mask-api.icloud.com/egress-ip-ranges.csv`), con la categoría `relevo`.
- **Nuestras IPs, nunca:** se excluyen siempre MVZG (`190.104.34.3`), el VPS y los rangos de Cloudflare que no son de WARP (los que usa para su proxy), para que nada nuestro quede marcado.
- **Si una fuente falla** (no responde o trae muchos menos rangos que la vez anterior), el timer deja los rangos de esa fuente como estaban y lo anota en el log. Una descarga mala no puede vaciar la lista.

## 3. La base (replanteo `165`)

Revisado el 2026-11-28. En `origin/main` están desplegados hasta el `161` y el `163` (a quién se le exige el anticheat). El `162` es el de los bloqueos de KACR, sin commit en `main`, y el `164` es "la IP no frena en los servidores", sin commit en `v34frag-anticheat`. El `165` está libre; si antes de commitear aparece otro, se corre al siguiente.

- **`vpn_ranges`:** `cidr` (`cidr`), `category` (`vpn`, `datacenter` o `relevo`), `source` y `updated_at`, con un índice GiST (`inet_ops`) para preguntar `cidr >>= ip` rápido.
- **`vpn_ranges_replace(source, category, cidrs[])`:** reemplaza en una transacción los rangos de una fuente. Solo `service_role` (el timer).
- **`vpn_config`** (una fila): `mode` (`marcar` o `frenar`, empieza en `marcar`), `block_relays` (empieza en `false`), `updated_by` y `updated_at`. Sigue el patrón de `ac_config` y `mm_config`.
- **`vpn_exceptions`:** `player_id` o `user_id` (uno de los dos), `note`, `created_by` y `created_at`. Como `ban_ip_exceptions`.
- **`vpn_block_log`:** `user_id` (o null en el registro), `ip`, `action` (`signup`, `queue`, `party` o `accept`), `category`, `source` y `created_at`. 90 días, solo admins.
- **`account_ips`:** suma `vpn_category` y `vpn_source`. Las llena `account_ip_seen()` cuando la IP cae en un rango, y quedan aunque la lista cambie después.
- **`ip_vpn_match(ip)`:** devuelve la categoría y la fuente del rango, o null.
- **`request_vpn_blocked()`:** aplica el flujo de arriba con `request_ip()` y `auth.uid()`. Si no hay IP (timers, conexiones internas), da `false`.
- **Triggers:** los de `mm_queue`, `mm_party_members` y `mm_lobby_players` del replanteo `149` (`*_ip_guard`) suman, después del chequeo del baneo por IP, el de VPN, con su propio mensaje y un código de error propio (`vpn_blocked`) que la API reconoce. Como en el `149`, solo frenan pedidos de una persona (`auth.uid()`). El worker y los servidores no se frenan.
- **El registro de intentos no se puede escribir desde el trigger**, porque el error deshace la transacción. Lo escribe la API con `vpn_block_log()` cuando recibe `vpn_blocked`. Un pedido directo a la base se frena igual, aunque no quede registrado.
- **`mm_my_state`** informa si la conexión está frenada, para que Jugar lo muestre sin tener que probar.
- **Admin:** `admin_vpn_config_set`, `admin_vpn_exception_add` y `_remove`, `admin_vpn_accounts` (cuentas marcadas, con filtro por categoría y fecha, paginado y ordenable) y `admin_vpn_block_log` (paginado, filtrable y ordenable). También `admin_vpn_stats`, con cuántas cuentas marcó cada categoría en los últimos 7 y 14 días, para decidir el paso a "frenar".
- **Limpieza:** `vpn_block_log` de más de 90 días se borra en la misma limpieza que `account_ips` (`account_ips_purge()`).
- La inversa va en `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/165_bloqueo_vpn.sql`.

## 4. El timer del VPS

- **`vpn-tick.mjs`**, en el build de la API, como `notify-tick.mjs`: baja cada fuente, la valida (formato y cantidad mínima), saca nuestras IPs y llama a `vpn_ranges_replace`.
- **`deploy/vps/cmleague-vpn.service`** y **`.timer`**: una vez por día, con `Persistent=true` y el mismo endurecimiento que `cmleague-notify.service`. Necesita salida a internet (HTTPS) hacia las fuentes; el firewall del VPS (`solo-cloudflare.sh`) solo filtra lo que entra, así que no hace falta tocarlo.

## 5. La API

- **Registro** (`routes/auth.ts`): después del chequeo de la IP baneada, `request_vpn_blocked()`. Si da `true`, se registra el intento y devuelve 403 con el mensaje de VPN.
- **Cola, grupo y aceptar** (`routes/mm.ts`): si la base devuelve `vpn_blocked`, se registra el intento y devuelve 403 con el mensaje.
- **Admin** (`routes/admin-vpn.ts`):
  - `GET` y `PUT /api/v1/admin/vpn/config`
  - `GET`, `POST` y `DELETE /api/v1/admin/vpn/exceptions`
  - `GET /api/v1/admin/vpn/accounts`
  - `GET /api/v1/admin/vpn/blocks`
  - `GET /api/v1/admin/vpn/stats`

  Los `GET` de listas paginan, filtran y ordenan en el servidor.
- Pruebas unitarias de las rutas, como `conn-blocks-routes.test.ts`.

## 6. La web

- **Administración › VPN** (solo admins):
  - **Estado:** el interruptor "marcar / frenar", el de los relevos, la última actualización de cada fuente y los números de `admin_vpn_stats`.
  - **Cuentas marcadas:** cuenta, ficha, IP, categoría, fuente y última vez, con un botón para darle una excepción.
  - **Excepciones:** con quitar.
  - **Intentos frenados:** el registro.
- **Usuarios y fichas:** en el detalle, la marca "usó VPN" junto a las IPs de la cuenta.
- **Jugar:** con la conexión frenada, el mensaje en lugar de **Buscar partida**, como con la IP baneada.
- **Registro:** el error de VPN.

## 7. Manual

- **Nueva `admin/vpn.md`:** las dos etapas, los relevos, las excepciones, cómo leer los números antes de pasar a "frenar" y lo que no cubre.
- **`admin/usuarios-y-fichas.md`:** la marca "usó VPN".
- **`soporte/banear-jugador.md`** y **`moderador/banear-jugador.md`:** qué contestar a alguien frenado por VPN (que la desactive, y si no usa una, que pase el caso a un admin).
- **`jugador/buscar-partida.md`** y **`jugador/crear-cuenta.md`:** el mensaje y qué hacer.

Ningún comando del servidor cambia.

## 8. Términos y privacidad

- **`/privacidad`:** la IP de la cuenta se compara con listas públicas de VPN, proxies y datacenters **dentro de nuestro servidor, sin mandarla a nadie**. Si coincide, la cuenta queda marcada (solo la ven los admins, 90 días), y se guarda el registro de intentos frenados (90 días).
- **`/terminos`:** no se puede crear una cuenta ni usar el matchmaking desde una VPN, un proxy o un datacenter, salvo excepción. Lleva "En preparación" (`Wip` / `<span class="pending">`) mientras el interruptor esté en "marcar", y se le quita al pasar a "frenar".
- Se actualizan las dos páginas (`web/frontend/src/features/legal/pages/`) y sus `.html` de `terms/`, en el mismo commit.

## 9. Requisitos antes de empezar

- Aprobación de Daniel de este plan, en especial las dos etapas y los relevos.
- Confirmar la licencia y la cobertura IPv6 de las listas (paso 1 del orden).
- Acceso al VPS (`ubuntu`/`deploy`) para instalar el timer.

## 10. Despliegue

1. Respaldo y prueba del `165` contra producción con `rollback`.
2. `165`.
3. API (con `vpn-tick.mjs`) y web, cuando no haya salas.
4. Timer: copiar `cmleague-vpn.service` y `.timer`, `systemctl enable --now cmleague-vpn.timer`, una corrida a mano y revisar cuántos rangos bajó cada fuente.
5. Probar en modo "marcar": iniciar sesión desde una VPN y ver la marca en Administración.
6. Probar en modo "frenar" con una cuenta de prueba, y volver a "marcar": cola, grupo, aceptar y registro desde una VPN, con WARP (tiene que pasar), con una excepción (tiene que pasar) y con `mm_join` directo a la base con un JWT (tiene que frenar igual).
7. Dos semanas en "marcar". Después, Daniel decide si pasa a "frenar" y se le quita "En preparación" a `/terminos`.
8. **Último:** Caddy (ver el orden).

## 11. Orden de implementación

1. Elegir y verificar las fuentes (licencia, IPv6, formato).
2. Replanteo `165`, inversa y pruebas.
3. `vpn-tick.mjs` y el timer.
4. API (con pruebas).
5. Web (con pruebas).
6. Manual y legales.
7. Despliegue en modo "marcar" y documentación.
8. **Caddy:** en `deploy/vps/Caddyfile`, antes de `@publico` de `db.cmleague.lat`, responder 403 a `path /auth/v1/signup` cuando `not remote_ip 127.0.0.1 ::1`. Es `remote_ip` y no `client_ip`, porque tiene que mirar la conexión real y no el header. La web nueva se registra solo por la API (`/auth/signup`). La web vieja (`index.html` de la raíz) sí llama a `signUp` directo, pero no está publicada:
  - `cmleague.lat` sirve la web nueva (`/srv/cmleague/web/current`), y en el repo no hay ningún flujo que publique la vieja.
  - Además, dejó de funcionar con la base de producción en el corte del 2026-11-03 (`docs/PENDIENTES.md`).

  Falta descartar que siga publicada en algún hosting fuera del repo, como GitHub Pages: no se pudo revisar, porque en la PC no está `gh`. Validar, `caddy reload` (no corta conexiones) y probar que el registro por la web sigue andando y que el `POST` directo da 403.
