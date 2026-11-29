# Levantar los bloqueos de KACR por reconexión: guía de implementación

## Estado

Implementado el 2026-11-28. **Base, API y web desplegadas el 2026-11-29** (con el freno de VPN: respaldo `20261129T003604Z`, `162` probada contra producción con `rollback` y aplicada, API y web `f4ca86fa9b57`). Falta el reporter 2.13.0 en **#1, #2 y #3**: hasta entonces, la sección **Bloqueos por reconexión** queda vacía.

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

## Pruebas

- **Base:** `prueba_162.sql` sobre la copia local, en una transacción con `rollback` y con `csstv_ban_list_clean` del `154` creada adentro (la copia local no tiene del `149` al `154`). Pasa: alta y extensión, tope de 60 minutos, permiso por SteamID, levantado desde otro servidor y desde el mismo, poll una sola vez, IP enmascarada para el soporte, `support_actions` y un usuario común sin acceso. La inversa deja el `check` como estaba. La copia quedó igual. **No se corrió contra producción**: desde esta PC la llave no entra al VPS.
- **API:** `test/unit/conn-blocks-routes.test.ts` (5) y las 724 unitarias; `pnpm typecheck`.
- **Web:** `ConnBlocksPanel.test.tsx` (3), las de Baneos y legales; `pnpm typecheck` y `pnpm lint`.
- **Plugin:** compila. **No se probó en el juego**: falta ver en el servidor local que KACR dispare `OnBanIdentity` con `source` 0 y que `removeip` deje entrar enseguida.

## Despliegue

1. **Commit** en `main` (hecho el 2026-11-28) y en `feat/frontend-fase-1` (falta) (la web y el reporter van en las dos; no en `feat/mm-claim-en-sala`, porque no es del matchmaking).
2. **Hecho el 2026-11-29.** `162` como `supabase_admin` en el VPS. Antes, `prueba_162.sql` contra producción con `rollback` (como en la guía del `154`).
3. **Hecho el 2026-11-29** (`f4ca86fa9b57`). API y web desde `main`.
4. **#2 y #3 hechos el 2026-11-29 (02:20 UTC)** con `--solo=#2,#3` (Daniel: #1 tenía un mix en vivo); en `disabled/` quedaron 2.12.1, 2.12.0 y 2.10.3. **Falta #1** con `--solo=#1`. Sin mixes en curso, `pruebas/desplegar.py .env` (revisa que los tres tengan la 2.12.1, `877d2e02…`) y después con `--hacer`: la 2.12.1 a `plugins/disabled/csstv_reporter_2.12.1.smx` y la 2.13.0 en su lugar en **#1, #2 y #3**, comparadas. No se recarga: entra en el próximo cambio de mapa de cada uno.
5. Después del cambio de mapa de cada uno: `sm plugins info csstv_reporter.smx` (2.13.0) y probar con una persona: dos `retry` seguidos, ver el bloqueo en la web, **Levantar** y que entre; lo mismo con `!desbloquear`.
6. Publicar el `CHANGELOG_DISCORD.txt` (2.9.80: la 2.9.79 es la del anticheat, que todavía no salió; si este sale antes, se renumeran).

## Cómo revertir

`plugins/disabled/csstv_reporter_2.12.1.smx` a `csstv_reporter.smx` en los tres; la API y la web anteriores; la inversa del `162`.
