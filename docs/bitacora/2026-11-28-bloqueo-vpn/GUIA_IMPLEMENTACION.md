# Frenar las VPN y los proxies desde la web: guía de implementación

## Estado

En `main` desde el 2026-11-28 (`d866f4f4`), **sin desplegar**. Falta: el `165` en producción, la API y la web, el timer, y el último paso (Caddy).

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/165_bloqueo_vpn.sql` | Nuevo: listas, configuración, excepciones, registro, marca en `account_ips`, freno en `mm_ip_guard`, admin |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/165_bloqueo_vpn.sql` | Nuevo: la inversa |
| `docs/bitacora/2026-11-28-bloqueo-vpn/pruebas/prueba_165.sql` | Nuevo: prueba de la base con `rollback` |
| `web/backend/src/jobs/vpn-ranges.ts`, `scripts/vpn-tick.mts` | Nuevos: el timer |
| `web/backend/scripts/build.mjs`, `package.json` | `vpn-tick.mjs` en el build y `pnpm vpn:tick` |
| `web/backend/src/routes/admin-vpn.ts`, `src/schemas/vpn.ts` | Nuevos: rutas de admin |
| `web/backend/src/app.ts` | Registra `adminVpn` |
| `web/backend/src/routes/auth.ts` | Registro: `vpn_block_log('signup')` |
| `web/backend/src/routes/mm.ts` | `vpnLogged` en cola, aceptar, invitar y aceptar invitación; `vpn_blocked` en el estado |
| `web/backend/src/lib/errors.ts` | `V6501` → 403 `VPN_BLOCKED` |
| `web/backend/src/schemas/admin.ts` | `IpCandidate.vpn` |
| `web/backend/test/unit/vpn-ranges.test.ts`, `vpn-routes.test.ts` | Nuevas |
| `web/backend/test/unit/auth-routes.test.ts` | Caso de registro frenado |
| `deploy/vps/cmleague-vpn.service`, `.timer` | Nuevos |
| `deploy/vps/desplegar.sh`, `preparar.sh`, `README.md`, `season.env.example` | El timer y `VPN_NEVER`. En `preparar.sh` se corrigió de paso un `\n` literal en la lista de unidades (instalaba un archivo `n` en vez de las del vigía) |
| `web/frontend/src/api/schema.d.ts` | Regenerado (solo agregados) |
| `web/frontend/src/api/errors.ts` y su prueba | `VPN_BLOCKED` |
| `web/frontend/src/features/admin/users/components/VpnTab.tsx` y su prueba, `api/vpn.ts`, `pages/AdminUsersPage.tsx`, `features/admin/lib/vpn.ts` | Pestaña **VPN** |
| `web/frontend/src/features/admin/bans/components/BanIpsSection.tsx` | Marca de VPN en las IPs |
| `web/frontend/src/features/matchmaking/PlayBar.tsx`, `types.ts`, `demo.ts`, `PlayPage.test.tsx`, `src/routes/demo.matchmaking.tsx` | Jugar con la conexión frenada (y su flag en la demo) |
| `web/frontend/src/features/legal/pages/PrivacyPage.tsx`, `TermsPage.tsx`, `terms/privacidad.html`, `terms/terminos.html` | Legales |
| `docs/manual/admin/vpn.md` (nueva), `admin/usuarios-y-fichas.md`, `soporte/banear-jugador.md`, `moderador/banear-jugador.md`, `jugador/buscar-partida.md`, `jugador/crear-cuenta.md` | Manual |

## Despliegue (pendiente)

1. **Commit** en `main`: hecho el 2026-11-28 (`d866f4f4`). El plan pedía también `feat/frontend-fase-1` y `feat/mm-claim-en-sala`, pero ninguna de las dos tiene el baneo por IP (`149`, `150`, `routes/admin-ban-ips.ts`), del que depende todo esto: como la `163`, no se puede llevar sola. Si antes aparece otro replanteo `165`, se corre al siguiente.
2. **Base:** respaldo, y la prueba contra producción con `rollback` (como supabase_admin):
   ```bash
   { echo 'begin;'; grep -vE '^(begin|commit);' supabase/replanteo/165_bloqueo_vpn.sql; grep -v '^rollback;' docs/bitacora/2026-11-28-bloqueo-vpn/pruebas/prueba_165.sql; echo 'rollback;'; } | psql …
   ```
   Después, `165_bloqueo_vpn.sql` de verdad. Queda en **marcar**: no frena a nadie.
3. **API y web**, sin salas en curso: `deploy/vps/desplegar.sh api` y `web`.
4. **Timer** en el VPS:
   ```bash
   sudo install -m 644 deploy/vps/cmleague-vpn.service deploy/vps/cmleague-vpn.timer /etc/systemd/system/
   # en /etc/cmleague/season.env: VPN_NEVER=<IPv4 del VPS>,<IPv6 del VPS>
   sudo systemctl daemon-reload && sudo systemctl enable --now cmleague-vpn.timer
   sudo systemctl start cmleague-vpn.service && journalctl -u cmleague-vpn -n 20
   ```
   Tiene que decir `ok` y la cantidad de rangos de las cuatro fuentes (ver la tabla de `DOCUMENTACION.md`).
5. **Probar en marcar:** iniciar sesión desde una VPN y ver la marca en Usuarios › VPN.
6. **Probar en frenar** con una cuenta de prueba, y volver a **marcar**: cola, grupo, aceptar y registro desde una VPN (frena), con WARP (pasa), con excepción (pasa) y `mm_join` directo a la base con un JWT (frena).
7. **Dos semanas en marcar.** Después, Daniel decide si pasa a frenar; ese día se le quita "En preparación" a `/terminos` (página y `.html`).
8. **Último, Caddy.** El cambio ya está en `deploy/vps/Caddyfile` (bloque `db.cmleague.lat`, `@alta_directa`, antes de `@publico`): 403 a `/auth/v1/signup`, `/auth/v1/otp` y `/auth/v1/magiclink` para todo lo que no venga de `127.0.0.1` o `::1`. El plan nombraba solo `/signup`, pero con el registro por correo prendido (`ENABLE_EMAIL_SIGNUP=true`), GoTrue también crea la cuenta en `/otp` y `/magiclink` si el correo no existe; ni la web ni la API los usan. No hay login con OAuth. La web vieja no está publicada: Daniel revisó el 2026-11-28 `mchssj.github.io/v34frag` y los despliegues del repo, y no hay sitio de GitHub Pages. En el VPS:
   ```bash
   sudo cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.anterior
   sudo install -m 644 deploy/vps/Caddyfile /etc/caddy/Caddyfile
   sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile && sudo systemctl reload caddy
   curl -s -o /dev/null -w '%{http_code}\n' -X POST https://db.cmleague.lat/auth/v1/signup   # desde la PC: 403
   ```
   Después, crear una cuenta de prueba desde la web (tiene que andar) y borrarla. Si algo falla: `Caddyfile.anterior` en su lugar y `reload` (no corta conexiones).

## Pruebas

### Base (`pruebas/prueba_165.sql`)

Contra la copia local de producción (`supabase_db_v34frag-api`), en una sola transacción con `rollback`: se le cargaron los replanteos que le faltan (`147` a `155`, `161` y `163`), el `165`, la prueba, la inversa y otra vez el `165`. Pasó todo:

1. Cargar fuentes: un rango que toca una IP "nunca" no entra; menos de la mitad no cambia nada; un rango mal escrito aborta.
2. Prioridad relevo › vpn › datacenter, e IPv6.
3. **Marcar:** marca la cuenta y no frena ni registra.
4. **Frenar:** frena vpn y datacenter; no frena relevos, IPs limpias ni pedidos sin IP; frena el registro y lo registra una vez por minuto.
5. Trigger: frena la fila propia con `V6501`; no frena la fila de otro ni al worker.
6. `block_relays` y excepciones por ficha y por cuenta.
7. Admin: estado, cuentas marcadas, excepciones, intentos, números y la marca en `admin_ban_ip_candidates`.
8. Permisos (`anon` y `authenticated` no ven `vpn_ranges` ni cargan listas; un no-admin no cambia la configuración).

Inversa: deja `account_ips` sin las columnas y sin las tablas, y el `165` se vuelve a aplicar limpio.

**Con las listas reales** (bajadas el 2026-11-28): la carga completa tarda ~1 s en la base y ~1,3 s en el timer; una segunda carga igual no cambia nada; `ip_vpn_match` usa el índice GiST (~0,25 ms). `104.28.28.80` sale como relevo (iCloud), `104.16.1.1` (proxy de Cloudflare) y `190.104.34.3` (MVZG) no salen. `8.8.8.8` sale como datacenter.

### API

750 pruebas unitarias (55 archivos), typecheck y build. Nuevas: `vpn-ranges.test.ts` (14: formato, unión de rangos, una lista del tamaño de la de iCloud, fuentes caídas, Cloudflare caído, `VPN_NEVER` inválido) y `vpn-routes.test.ts` (16: solo admins, modo, listados con filtros y orden en la base, excepciones, las cuatro acciones del matchmaking con `VPN_BLOCKED` y su registro, `vpn_blocked` en el estado). En `auth-routes.test.ts`, el registro frenado.

### Web

920 pruebas (153 archivos), typecheck y lint. Nuevas: `VpnTab.test.tsx` (modo, números y listas, confirmar antes de frenar, excepción por ficha, filtro por lista, intentos del registro), Jugar con la conexión frenada en `PlayPage.test.tsx` y `VPN_BLOCKED` en `errors.test.ts`.

### Manual

Validado con el build de la API (79 páginas).

## En qué se apartó del plan

- **Caddy** cierra también `/auth/v1/otp` y `/auth/v1/magiclink`, no solo `/signup`: con el registro por correo prendido, también crean cuentas.
- **Ramas:** solo `main` (ver el paso 1 del despliegue): `feat/frontend-fase-1` y `feat/mm-claim-en-sala` no tienen el `149` ni el `150`.
- **La pestaña** es Administración › **Usuarios** › **VPN**, junto a **Correos bloqueados** (que también frena el registro), y no una sección nueva de Administración.
- **`mm_my_state` no cambia:** `vpn_blocked` lo suma la API al estado completo (`GET /mm/state`), con `request_vpn_blocked()` en paralelo. Redefinir `mm_my_state` (la función más grande del matchmaking) para un booleano era más riesgo que beneficio.
- **No existe `account_ips_purge()`:** la limpieza de `account_ips` está dentro de `account_ip_seen()` (replanteo `149`), y ahí va también la de `vpn_block_log`.
- **El trigger solo frena la fila propia** (`new.user_id = auth.uid()`), para no romper el rechazo de una sala (`mm_cancel_lobby` vuelve a encolar a los demás con la sesión de quien rechaza). El chequeo de la IP baneada del `149` queda como estaba.
- **"Unirse a un grupo"** frena también **invitar**, porque `mm_party_invite` mete al líder en el grupo.
- **Registro:** en vez de `request_vpn_blocked()` y después `vpn_block_log()`, la API llama solo a `vpn_block_log('signup')`, que chequea, registra y devuelve si frenó.
- **WARP:** Cloudflare no publica sus rangos de salida; van fijos en el código (`104.28.0.0/16` y `2a09:bac0::/29`), marcados como `shortcut:` para revisar.
- **Error propio:** el código de la base es `V6501` (como los otros `V…` de la API), y la API responde `VPN_BLOCKED`.
- **Lo que no cubre, además del plan:** **tomar un reemplazo** (`mm_replace_take`) mete al jugador en una sala sin pasar por los triggers. Pasa igual con la IP baneada del `149`. Quedó anotado en el manual de admin. Daniel decidió el 2026-11-28 dejarlo así.

## Cómo revertir

1. Pasar a **marcar** desde Usuarios › VPN alcanza para que no se frene a nadie.
2. Timer: `sudo systemctl disable --now cmleague-vpn.timer`.
3. Base: `reversas/165_bloqueo_vpn.sql` (borra las listas, la marca de `account_ips`, las excepciones y el registro, y vuelve a las funciones del `149`).
4. API y web: revert del commit y `desplegar.sh api` / `web`. La API vieja no conoce `vpn_block_log` ni `V6501`; con la base revertida no hace falta nada más.
