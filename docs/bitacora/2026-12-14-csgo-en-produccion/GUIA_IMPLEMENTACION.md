# CS:GO en producción (CMLeague 3.0.0): guía de implementación

**Desplegado el 2026-12-14** (17:19 a 17:22 UTC): replanteos 178 a 189 (sin el 187, que ya estaba) en la base de producción; API y web `0c7610b0` desde `main`. **CS:GO quedó deshabilitado** y no se avisó a nadie. Respaldo previo: `20261214T171523Z` (también en R2, `cmleague-respaldos/`).

## Qué se hizo

1. **Rama `feat/csgo-a-produccion`** (worktree `v34frag-csgomain`) desde `origin/main` (`f7851668`), con los 19 parches de `csgo_port/web` en el orden del README del port (`git apply --3way`). Conflictos con el recálculo del ELO en segundo plano (187), resueltos a mano:
   - `web/backend/src/db/types.ts`: las funciones de los dos (`elo_recompute_player_base` del port y `elo_recompute_request`, `_run`, `_status` y `_take` del 187).
   - `web/frontend/src/features/admin/players/components/FichasTab.tsx`: los dos imports.
   - `web/frontend/src/features/admin/servers/api/queries.ts`: las claves por juego del port y `recompute` del 187.
   - `web/frontend/src/features/admin/servers/pages/AdminServersPage.tsx`: `DemosTab key={game}` y `RecomputeStatus`.
   - `docs/manual/admin/elo-y-mixes.md`: el texto del 187 más la frase del ELO de CS:GO.
2. **Imágenes de la tienda de CS:GO desde el R2:** `itemImage` y `weaponImage` (`features/shop/csgo.ts`) usan `https://descargas.cmleague.lat/csgo` en producción, `/csgo` en desarrollo y en las pruebas, o `VITE_CSGO_IMG_URL` si se define.
3. **Commits:** `7ddee0b4` (los parches) y `0c7610b0` (merge de `feat/csgo-port`: `csgo_port/`, la bitácora del port y los agentes de QA de CS:GO). Push a `main` (avance directo). `feat/csgo-port` sumó `3acb190b` (CS:GO deshabilitado y sin aviso) y `27d08dd7` (sin `\r`, ver abajo).
4. **Base**, con `pruebas/generar_sql.py`: un solo archivo con los 13 SQL en orden (`178`, `179`, `catalogo_csgo`, `180`, `181`, `182`, `catalogo_stickers`, `183` a `186`, `188` y `189`), sin sus `begin` y `commit`, en una transacción. Se corre en el VPS como `supabase_admin` dentro del contenedor (`sudo docker exec -i supabase-db psql -U supabase_admin …`).
5. **API y web:** `deploy/vps/desplegar.sh api --sin-pruebas` y `web --sin-pruebas` desde el worktree, con las pruebas ya corridas en ese mismo árbol (el merge solo sumó `csgo_port/` y documentación). `/api/health` dio `0c7610b0581f`.

## Lo que mostró el ensayo en producción (y cómo se resolvió)

| Problema | Arreglo |
|---|---|
| **Bloqueo mutuo** en el 181 con el latido del anticheat: PostgREST actualiza `ac_devices` y después lee `game_servers`, que el 178 ya tenía bloqueada | El archivo toma al principio, en un solo orden, `access exclusive` sobre las 26 tablas que cambian los replanteos (empieza por `ac_devices`). Se toman en milisegundos y se sueltan al terminar (unos 2 s) |
| **`must be owner of function ac_heartbeat`** (y `ac_evasion_ban` en el 183): 111 funciones y 18 tablas de `public` son de `supabase_admin` (anticheat, draft y reportes de nombres) | Corre como `supabase_admin`. Esos objetos pasan a `postgres` al empezar, los replanteos corren con `set role postgres` (los objetos nuevos quedan de `postgres`, como en la copia local) y al final vuelven a `supabase_admin`. Cuatro funciones del anticheat que el 181 o el 183 cambian de firma quedaron de `postgres` (quedan 107 de `supabase_admin`) |
| **`replanteo 186: en tierlist_create no se encontró`**: en producción hay funciones con saltos de línea CRLF y los patrones de varias líneas no las encontraban | Los ayudantes de los replanteos 178 a 186 le sacan los `\r` al cuerpo antes de buscar (el 189 ya lo hacía). Commit `27d08dd7` en `feat/csgo-port` |
| La prueba del 188 falló con "CS:GO está deshabilitado" | Es lo esperado: el 189 lo deshabilita. En el ensayo, la prueba lo habilita antes (dentro de su `savepoint`) |

## Pruebas

| Qué | Resultado |
|---|---|
| API `pnpm test` y `tsc` sobre `main` con el port | 834 pasaron (64 archivos) |
| Web `tsc -b`, `eslint .` y `vitest run` | Limpio; 976 pasaron (164 archivos) |
| Ensayo en producción (`rollback`) | Los 13 SQL y las pruebas del 188 y el 189 sin errores inesperados (`pruebas/salida_ensayo.txt`). En el 189, la cola de CS:GO ya da "Ese modo no está habilitado": en producción sus modos están apagados |
| Aplicación (`commit`, sin salas abiertas) | 1,5 s, sin errores (`pruebas/salida_aplicacion.txt`): `v34=true csso=true csgo=false`, 0 avisos de juego, 1341 partidas y 8 servidores en v34, 8587 artículos de CS:GO en la tienda |
| Después del despliegue | `GET /api/v1/games` da CS:GO con `enabled: false`; la web responde 200. Sin sesión, la web pide iniciar sesión: el selector y la pestaña Juegos los revisa Daniel |

## Falta

1. ~~Las imágenes de la tienda en el R2~~ **Hecho el 2026-12-15:** 8640 archivos (66 952 350 bytes) de `v34frag-csgoweb/web/frontend/public/csgo/` a `cmleague-descargas/csgo/`, con `aws s3 sync`, `Content-Type: image/webp` y `Cache-Control: public, max-age=604800, stale-while-revalidate=86400`. Coinciden la cantidad y el tamaño, y 42 bajadas de la dirección pública tienen el mismo hash. Ojo: el bucket está en la cuenta de Cloudflare de Agus (`fedc1b83…`, la de `cloudflare/demo-worker/wrangler.toml`), no en la de `CF_ACCOUNT_ID_CLIPS`: con esa cuenta R2 responde `AccessDenied` aunque la llave `*_R2_APP_DOWNLOAD` esté bien.
2. **El relay del HUD** (`hud_armas_csgo`, nombres de las armas de CS:GO) quedó en `main` sin desplegar: `desplegar.sh hud`, sin mixes en curso. No cambia nada para v34.
3. **El cambio de `deploy/vps/Caddyfile`** (caché para `/csgo/*`) quedó en `main` y no se copió al VPS: con las imágenes en R2 ya no hace falta.
4. **Para jugar CS:GO** (otra tanda): un servidor de CS:GO con sus plugins, prender sus modos en Administración › Matchmaking, el agente del anticheat 0.7.3 y el Bridge con juegos, el launcher y los clips. Ver "Falta" en `csgo_port/README.md`.
5. **Habilitar CS:GO** desde Administración › Servidores y ELO › Juegos (eso sí avisa a todos) y publicar `CHANGELOG_DISCORD.txt` (3.0.0).
6. Las ramas del matchmaking (`feat/frontend-fase-1` y `feat/mm-claim-en-sala`) no tienen el port (decisión de Daniel).

## Volver atrás

1. API y web: `desplegar.sh` desde `aa0a9f73` (la versión anterior sigue en `releases/`).
2. Base: las inversas de `csgo_port/supabase/reversas/`, de la 189 a la 178, en orden. O restaurar el respaldo `20261214T171523Z` (pierde lo escrito después).
