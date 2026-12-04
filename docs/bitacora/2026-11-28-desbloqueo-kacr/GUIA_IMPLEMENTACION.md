# Levantar los bloqueos de KACR por reconexión: guía de implementación

## Estado

Implementado el 2026-11-28. **Base, API y web desplegadas el 2026-11-29** (con el freno de VPN: respaldo `20261129T003604Z`, `162` probada contra producción con `rollback` y aplicada, API y web `f4ca86fa9b57`). Reporter 2.13.0 subido a #2 y #3 el 2026-11-29 (02:20 UTC) y a **#1** el 2026-11-29 (07:10 UTC); entra en el próximo cambio de mapa de cada uno. Falta confirmarlo en el log y probarlo con una persona.

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/162_bloqueos_kacr.sql` e inversa (`reversas/162_bloqueos_kacr.sql`) | Base |
| `server/addons/sourcemod/scripting/csstv/connblocks.inc` | Nuevo: anotar, poll, `removeip` y `!desbloquear` |
| `server/addons/sourcemod/scripting/csstv/bans.inc` | `OnBanIdentity` y `OnBanClient` pasan los baneos por IP a `ConnBlocks_OnIpBan` |
| `server/addons/sourcemod/scripting/csstv_reporter.sp`, `plugins/csstv_reporter.smx` | 2.13.0 (`89973e9d…`), `spcomp` 1.8.0.5963, sin avisos |
| `web/backend/src/routes/admin-conn-blocks.ts`, `src/app.ts`, `src/schemas/admin.ts`, `src/schemas/bans.ts` | API |
| `web/frontend/src/features/admin/bans/…` (`ConnBlocksPanel`, `queries.ts`, `search.ts`, `support.ts`, `AdminBansPage.tsx`), `src/api/schema.d.ts` | Web |
| `docs/manual/soporte/bloqueos-por-reconexion.md` (nueva), `moderador/comandos-en-el-servidor.md`, `docs/manual/README.md` | Manual |
| `web/frontend/src/features/legal/pages/PrivacyPage.tsx`, `terms/privacidad.html` | Privacidad |
| `pruebas/prueba_162.sql`, `pruebas/desplegar.py` | Pruebas y despliegue |

## Cambios respecto del plan

- `admin_conn_blocks` suma la columna `search` (nick, IP como la ve quien pide y SteamID) para que la API filtre en la base.
- El `check` de `support_actions` se cambia de forma dinámica (se suma `conn_block_lift` a la lista que tenga la base): la `137` dejó acciones `tierlist_*` en la API que no están en el `check` del `120`, así que no se reescribe la lista a mano.
- La lista de `!desbloquear` muestra como mucho los 20 más nuevos.
- También se engancha `OnBanClient` con `BANFLAG_IP`, por si KACR banea con `BanClient` en vez de `BanIdentity` (no está confirmado cuál usa: se ve al probarlo en el juego).
- **2.13.1 (2026-11-29):** con la 2.13.0 en el #1, Daniel hizo un `retry` (04:13 hora del servidor, `was banned for 1 minute for spam connecting` en el log) y no apareció en la web; `conn_blocks` estaba vacía (tampoco de #2 y #3). KACR (que importa `BanIdentity`, `BanClient` y `ServerCommand`) llama a `BanIdentity` sin `command`, y así SourceMod no dispara `OnBanIdentity`. Ahora se engancha el `addip` del motor con `RegServerCmd`; `OnBanIdentity`/`OnBanClient` solo marcan la IP de los baneos pedidos para no tomarlos. El nick y el SteamID salen de la última conexión de esa IP. `6437613401a2999db9d40d23b29526f9`, `spcomp` 1.8.0.5963, sin avisos.

## Pruebas

- **Base:** `prueba_162.sql` sobre la copia local, en una transacción con `rollback` y con `csstv_ban_list_clean` del `154` creada adentro (la copia local no tiene del `149` al `154`). Pasa: alta y extensión, tope de 60 minutos, permiso por SteamID, levantado desde otro servidor y desde el mismo, poll una sola vez, IP enmascarada para el soporte, `support_actions` y un usuario común sin acceso. La inversa deja el `check` como estaba. La copia quedó igual. **No se corrió contra producción**: desde esta PC la llave no entra al VPS.
- **API:** `test/unit/conn-blocks-routes.test.ts` (5) y las 724 unitarias; `pnpm typecheck`.
- **Web:** `ConnBlocksPanel.test.tsx` (3), las de Baneos y legales; `pnpm typecheck` y `pnpm lint`.
- **Plugin:** compila. **No se probó en el juego**: falta ver en el servidor local que KACR dispare `OnBanIdentity` con `source` 0 y que `removeip` deje entrar enseguida.

## Despliegue

1. **Commit** en `main` (hecho el 2026-11-28) y en `feat/frontend-fase-1` (falta) (la web y el reporter van en las dos; no en `feat/mm-claim-en-sala`, porque no es del matchmaking).
2. **Hecho el 2026-11-29.** `162` como `supabase_admin` en el VPS. Antes, `prueba_162.sql` contra producción con `rollback` (como en la guía del `154`).
3. **Hecho el 2026-11-29** (`f4ca86fa9b57`). API y web desde `main`.
4. **#2 y #3 hechos el 2026-11-29 (02:20 UTC)** con `--solo=#2,#3` (Daniel: #1 tenía un mix en vivo); en `disabled/` quedaron 2.12.1, 2.12.0 y 2.10.3. **#1 hecho el 2026-11-29 (07:10 UTC)** con `--solo=#1`, sin mix en curso (el último evento del reporter era `Resultado … enviado`); comparado (`89973e9d…`, la 2.12.1 en `disabled/`), y la limpieza borró de `disabled/` las versiones de la 2.10.2 para atrás. Sin mixes en curso, `pruebas/desplegar.py .env` (revisa que los tres tengan la 2.12.1, `877d2e02…`) y después con `--hacer`: la 2.12.1 a `plugins/disabled/csstv_reporter_2.12.1.smx` y la 2.13.0 en su lugar en **#1, #2 y #3**, comparadas. No se recarga: entra en el próximo cambio de mapa de cada uno.
5. Después del cambio de mapa de cada uno: `sm plugins info csstv_reporter.smx` (2.13.0) y probar con una persona: dos `retry` seguidos, ver el bloqueo en la web, **Levantar** y que entre; lo mismo con `!desbloquear`.
6. Publicar el `CHANGELOG_DISCORD.txt` (2.9.80: la 2.9.79 es la del anticheat, que todavía no salió; si este sale antes, se renumeran).

### 2.13.1

**Hecho el 2026-11-29 (07:21 UTC) en #1, #2 y #3**, comparados (`64376134…`, la 2.13.0 en `disabled/`; la limpieza borró la 2.10.3). Falta el paso 3.

1. Revisar que ninguno de los tres tenga un mix en curso (último evento de `csstv_reporter` en el `L*.log`). Subir no reinicia ni recarga.
2. `pruebas/desplegar_2.13.1.py .env` (revisa que los tres tengan la 2.13.0, `89973e9d…`) y después con `--hacer`: la 2.13.0 a `plugins/disabled/csstv_reporter_2.13.0.smx` y la 2.13.1 en su lugar en **#1, #2 y #3**.
3. Después del cambio de mapa: dos `retry` seguidos y buscar en el log `Bloqueo de KACR (1 min) de …: se anota en la web.`; verlo en la web (en **Vigentes** dura 1 minuto; después pasa a **Vencidos**), **Levantar** y que entre.

### 2.13.2

Con la 2.13.1 el bloqueo ya aparece en la web y **Levantar** hace `removeip` en 1 a 3 s (log del #1, 04:24 a 04:25 hora del servidor), pero al reconectar enseguida KACR vuelve a bloquear (su cuenta de 15 s es propia). La 2.13.2 frena por 60 s el `addip` de KACR para la IP recién levantada. `406756c01bb6159589a7c758605b907c`, `spcomp` 1.8.0.5963, sin avisos.

**Hecho el 2026-11-29 (07:30 UTC) en #1, #2 y #3**, comparados (`406756c0…`, la 2.13.1 en `disabled/`; la limpieza borró la 2.12.0). Falta el paso 2.

1. Sin mixes en curso: `pruebas/desplegar_2.13.2.py .env` (revisa la 2.13.1, `64376134…`) y con `--hacer` en **#1, #2 y #3** (la 2.13.1 a `disabled/`).
2. Después del cambio de mapa: `retry` hasta el bloqueo, **Levantar**, reconectar: puede salir una vez *Please wait one minute* (en el log, `Bloqueo de KACR frenado…`); el intento siguiente entra.

## Cómo revertir

`plugins/disabled/csstv_reporter_2.12.1.smx` a `csstv_reporter.smx` en los tres; la API y la web anteriores; la inversa del `162`.
