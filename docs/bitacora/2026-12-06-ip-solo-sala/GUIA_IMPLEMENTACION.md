# La dirección de los servidores solo para la sala y el staff: guía de implementación

## Estado

**Desplegado el 2026-12-07 (02:35 UTC).** Commit `4a57c1e2` en `main` (desde la rama `feat/ip-solo-sala`, worktree `v34frag-ipsala`); `9fc745f6` en `feat/frontend-fase-1` y `8c73d39f` en `feat/mm-claim-en-sala` (solo base y API, con `serviceClient`, que esa rama no tenía). La 177 está en producción y en la base local.

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/177_ip_solo_sala.sql` | La migración (ver `DOCUMENTACION.md`) |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/177_ip_solo_sala.sql` | La inversa: devuelve `server_ip` desde el respaldo |
| `pruebas/prueba_177.sql` | 12 casos, en una transacción con `rollback` |
| `web/backend/src/services/servers.ts`, `routes/servers.ts` | Estado sin `address` ni `tv_address`, leído con el cliente de servicio; se borró `tvAddress` |
| `web/backend/src/services/live.ts`, `routes/live.ts` | `serverTvs(sb, config, ids)`: vacío si no `can_watch_tv()` |
| `web/backend/src/routes/matches.ts`, `schemas/matches.ts` | `server.address` según `can_see_match_server()`; ya no lee `server_ip` |
| `web/backend/src/schemas/pcw.ts`, `schemas/live.ts` | Descripciones |
| `web/backend/src/db/types.ts` | `can_see_match_server` y `can_watch_tv`, a mano |
| `web/backend/test/unit/servers-status.test.ts`, `mixes-perfil.test.ts` | Sin los campos quitados; comprueba que la dirección no sale |
| `web/backend/test/integration/mixes-perfil-ranking.test.ts` | La TV solo con el admin; `null` sin sesión y con un usuario |
| `web/frontend/src/api/schema.d.ts` | A mano: sin `address` ni `tv_address` en `ServerStatusItem`, y descripciones |
| `web/frontend/src/features/public/lib/format.ts` y su prueba | Sin `claimServer` |
| `web/frontend/src/features/landing/components/ServersSection.test.tsx` | Sin los campos quitados |
| `docs/manual/admin/servidores.md`, `docs/manual/jugador/para-ti.md` | Quién ve la dirección y **Ver en TV** |

## Pruebas

### Base (local)

`prueba_177.sql` sobre la 177 sin `commit`: 12 de 12. La inversa se probó también (vuelven las 5 `server_ip` de la copia local y `mix_list` queda como antes).

### API

- `pnpm typecheck` sin errores y `pnpm test`: 770 de 770. La de integración que se cambió no se corrió (las de integración no se corren contra la copia local).
- Con la API del worktree en el puerto 8797 y la 177 aplicada en local:
  - `GET /servers/status` sin sesión: ni `address` ni `tv_address`.
  - `GET /matches/e39a99cf-…` (mix del #3): sin sesión y con un jugador ajeno `address: null`; con uno que lo jugó y con un moderador, `190.104.34.3:27031`.
  - `GET /servers`: el organizador recibe `address: null`; el moderador, la dirección; el soporte, `403` como antes.
  - No había mixes en vivo en local para probar el `tv` por la API: lo cubren `prueba_177.sql` y la prueba de integración.

### Web

`pnpm typecheck` y `pnpm lint` sin errores. `pnpm test`: 931 de 932. Falló `BanDialog.test.tsx` por tiempo (5 s) con toda la suite; sola, pasa 5 de 5.

## Despliegue

1. ~~Commits~~ Hechos en las tres ramas (ver "Estado").
2. ~~Producción~~ `177_ip_solo_sala.sql` aplicada el 2026-12-07 con `lock_timeout` de 3 s, al primer intento.
3. ~~`desplegar.sh api` y `web`~~ Hechos desde `main`: `4a57c1e2a694`, `/api/health` al día. Este despliegue también lleva la carpeta por servidor de la tarea de demos (`f167e550`), que en el VPS estaba instalada en caliente.
4. **Comprobado sin sesión en producción:**
   - `/api/v1/servers/status` no trae ninguna IP. Sigue consultando los servidores: el #4 sale en línea (`de_dust2_ob`). El #1, el #2 y el #3 salen apagados porque MVZG sigue caído.
   - `game_servers_public` devuelve `connect_address` y `tv_port` en `null` en los cinco servidores.
   - `matches?server_ip=not.is.null` y `mix_list?tv_host=not.is.null` vuelven vacíos.
   - `GET /api/v1/matches/{id}` del último mix devuelve `address: null`.
   - Falta verlo con sesión en producción: un jugador en su sala y un streamer con **Ver en TV**.

## En qué se apartó del plan

- La web casi no cambió: el inicio ya no tenía **Conectar** (lo había sacado el replanteo del inicio), y los demás botones ya salían solo si llegaba la dirección. Se borró `claimServer`, que no se usaba.
- `GET /api/v1/servers` (PCW) no necesitó código: la vista ya devuelve `null` al organizador.
- La conexión de torneo y PCW también se le sacó al streamer: el plan solo nombraba al organizador.

## Cómo revertir

- **Base:** `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/177_ip_solo_sala.sql`.
- **API y web:** desplegar el commit anterior. La API nueva con la base vieja funciona; la base nueva con la API vieja también, sin direcciones.
