# El recálculo del ELO en segundo plano: guía de implementación

## Estado

**Desplegado el 2026-12-13** (23:10 a 23:26 UTC): replanteo `187`, rol `elo_worker`, API y web `aa0a9f73` y `cmleague-elo.timer`. Commits `49d8847f` y `13e4d032` en `feat/recalculo-elo-fondo`, con merge a `main`.

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/187_recalculo_elo_en_segundo_plano.sql` | Nuevo. Tabla `elo_recompute_requests` y las funciones `elo_recompute_request`, `_take`, `_run` y `_status`. Suma `admin_elo_recompute_failed` a `notification_category`. En las seis funciones cambia la línea del recálculo por el pedido (busca el texto exacto y falla si no está una sola vez). Agrega el aviso del `!claim` |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/187_recalculo_elo_en_segundo_plano.sql` | Nueva. No corre si hay un pedido abierto. Vuelve el texto de las seis funciones y de `notification_category`, y borra esos avisos, las funciones y la tabla. No usa una copia de respaldo, así que no pisa lo que el port de CS:GO (`186`) haya cambiado después |
| `pruebas/prueba_recalculo_en_segundo_plano.sql` | Nueva, con `begin` y `rollback`. Cinco grupos: pedidos que se juntan, las seis funciones (y el `!claim`), `take`/`run` igual al recálculo directo, fallos y pedidos colgados, y permisos y estado |
| `deploy/supabase/elo_worker.sql` | Nuevo. Crea o actualiza el rol con `-v pass`, le pone sus cortes y le da `execute` sobre `take` y `run` |
| `deploy/supabase/restaurar.sh` | Paso 2b: vuelve a crear `elo_worker` con la contraseña de `/etc/cmleague/elo.env` |
| `deploy/supabase/permisos.sql` | `elo_worker` en las listas de `revoke`, como `mm_listener` |
| `web/backend/src/jobs/elo-recompute.ts` | Nuevo. `runEloRecompute`, `summary` y `failed` |
| `web/backend/scripts/elo-tick.mts` | Nuevo. Se conecta con `ELO_WORKER_URL` (`postgres`, una conexión) y corre una vuelta |
| `web/backend/scripts/build.mjs`, `package.json` | La entrada `elo-tick` y el script `pnpm elo:tick` |
| `web/backend/src/routes/elo.ts`, `src/schemas/elo.ts`, `src/db/types.ts` | `GET /api/v1/admin/elo/recompute` y `EloRecomputeStatus`. La descripción de deshacer dice que el recálculo es en segundo plano. Los tipos se sumaron a mano (ver abajo) |
| `web/backend/test/unit/elo.test.ts`, `elo-recompute.test.ts` | Pruebas del endpoint (admin 200 y no admin 403) y de la tarea |
| `deploy/vps/cmleague-elo.service`, `.timer`, `elo.env.example` | Nuevos. Cada minuto, `TimeoutStartSec=15min`, con el endurecimiento de `cmleague-medals` |
| `deploy/vps/preparar.sh`, `desplegar.sh` | Instalan las unidades y el `elo.env`, y suben `elo-tick.mjs` |
| `web/frontend/src/api/schema.d.ts` | Regenerado con `pnpm gen:api` (solo el endpoint nuevo) |
| `features/admin/servers/components/RecomputeStatus.tsx` (+ prueba) | Nuevo: el aviso del estado |
| `features/admin/servers/pages/AdminServersPage.tsx`, `components/AdjustmentsTab.tsx`, `api/queries.ts`, `types/index.ts` | El aviso en Reglas del ELO y Ajustes manuales, `recomputeOptions` (cada 15 s mientras hay pedido), y los textos de deshacer |
| `features/admin/players/components/FichasTab.tsx` | "Hacer principal": si quedó un pedido, "El ELO se junta en uno o dos minutos" |
| `features/profile/pages/LinkSection.tsx` (+ prueba) | "Cuenta principal actualizada", con la nota del ELO |
| `features/shell/notifications/lib/model.ts` (+ prueba) | El texto de `admin_elo_recompute_failed` |
| `web/frontend/src/lib/eloRecompute.ts` (+ prueba) | Nuevo (arreglo de QA): el error del recálculo en castellano |
| `features/home/components/PendingCard.tsx` | Arreglo de QA: "Ver" pasa el `search` del link |
| `docs/manual/admin/elo-y-mixes.md`, `jugador/vincular-steamid.md` | La sección "El recálculo del ELO de todos" y la respuesta nueva del `!claim` |
| `CHANGELOG_DISCORD.txt` | CMLeague 2.9.97 |

## Despliegue (hecho el 2026-12-13)

Con el OK de Daniel. Había dos partidas de matchmaking en vivo (#1 y #2), pero ninguna sala en aceptar o vetar. Daniel confirmó que no hacía falta esperar: reiniciar la API no toca los servidores de juego, y si un mix termina mientras el ELO está bloqueado, el plugin reintenta el envío. Ningún paso reinicia los servidores de juego.

Lo que se hizo:

1. Respaldo con `cmleague-respaldo.service`, subido a R2 (`cmleague-respaldos/20261213T230950Z/`).
2. `/etc/cmleague/elo.env`, con la contraseña generada en el VPS (no salió de ahí), y el rol con `elo_worker.sql`.
3. La prueba en una transacción con `rollback`.
   - La primera vez falló sin cambiar nada: `elo_apply_match_base(uuid)` no existe en producción (ver "Incidentes").
   - Con el arreglo dio 5/5: el recálculo tardó 60 s con 586 mixes.
4. El `187`, con `lock_timeout` de 10 s. `elo_worker` quedó con sus permisos y `anon` sin los suyos.
5. `desplegar.sh api` y `web` desde `main` (`aa0a9f73`).
6. Las unidades en `/etc/systemd/system/`, `daemon-reload`, una vuelta a mano (sin pedidos: salió con 0) y `enable --now cmleague-elo.timer`.
7. `GET /api/v1/admin/elo/recompute` responde 401 sin sesión y está en `openapi.json`.

Los pasos de abajo son la referencia para repetirlo (por ejemplo, en un VPS nuevo).

1. **Respaldo** de la base (`sudo sb respaldo` o el `pg_dump` de siempre).
2. **El rol.**
   - Se genera una contraseña solo con letras y números y se guarda en `/etc/cmleague/elo.env` (`chmod 600`, `root`): `ELO_WORKER_URL=postgres://elo_worker:<contraseña>@127.0.0.1:5432/postgres`.
   - Se sube `deploy/supabase/elo_worker.sql` al VPS (por ejemplo, a `/tmp/elo_worker.sql`).
   - Se crea el rol leyendo la contraseña del archivo, para que no quede en la consola. Es lo mismo que hace el paso 2b de `restaurar.sh`:
   ```bash
   sudo bash -c 'pw=$(sed -n "s#^ELO_WORKER_URL=postgres://elo_worker:\([^@]*\)@.*#\1#p" /etc/cmleague/elo.env); \
     docker exec -i supabase-db psql -X -q -U postgres -d postgres -v ON_ERROR_STOP=1 -v pass="$pw" < /tmp/elo_worker.sql'
   rm /tmp/elo_worker.sql
   ```
3. **El replanteo `187`**, con la prueba antes en una transacción con `rollback` y `lock_timeout`. El grupo 3 recalcula todo dentro de la transacción: correrlo sin mixes en curso.
4. **API y web juntas desde `main`:** `deploy/vps/desplegar.sh api` y `web`. Sube `elo-tick.mjs`.
5. **Las unidades:**
   ```bash
   sudo install -m 644 cmleague-elo.service cmleague-elo.timer /etc/systemd/system/
   sudo systemctl daemon-reload && sudo systemctl enable --now cmleague-elo.timer
   ```
   O `preparar.sh`, que hace lo mismo y además revisa todo.
6. **Comprobar:**
   - `sudo systemctl start cmleague-elo.service && journalctl -u cmleague-elo -n 5`. Sin pedidos no escribe nada y sale con 0.
   - `GET /api/v1/admin/elo/recompute` como admin.

## Pruebas

### Base de datos

- **Ciclo en una copia de la base local** (`qa_187`, y después en `postgres`): aplicar, prueba (5/5), inversa (0 diferencias de esquema contra el respaldo) y aplicar de nuevo. Se repitió después de sumar el aviso del `!claim`: 5/5, 0 diferencias. El recálculo tardó 23 a 30 s con 543 mixes.
- **Con el port de CS:GO:**
  - Orden: inversa `187`, inversa `186`, `187` y `186`. La prueba del `186` dio 7/7 y la del `187` 5/5.
  - `elo_remove_adjustment` queda con los dos cambios.
  - La inversa del `186` sobre el `187` deja la línea del pedido.
- **Determinismo:** `elo_recompute_all()` no da exactamente los mismos `mu` dos veces (ruido de coma flotante, también sin el `187`). Por eso la prueba compara `round(mu, 6)` y `round(sigma, 6)`, sin `updated_at`.

### La tarea

- `pnpm elo:tick` con `elo_worker` contra una copia (`qa_tick`): `pedido 1: 543 mixes en 25.8 s`. La segunda vuelta, sin pedidos, no hizo nada.
- Prueba unitaria `elo-recompute.test.ts`: sin pedidos, recalculó, falló y "ya no estaba".

### API y web

- API: `tsc` y 774/774 pruebas (`pnpm test`).
- Web: `tsc`, ESLint y Prettier en lo cambiado, y 937/937 pruebas (`vitest run --maxWorkers=4`).
- **Recorrido en el navegador** (Playwright, admin, base local):
  1. Fijar a daniloev en 1500 y deshacerlo. Respondió al instante con "Ajuste deshecho. El ELO de todos se recalcula en uno o dos minutos" y el aviso "Recálculo del ELO pedido… Por: deshacer un ajuste.", en las dos pestañas.
  2. Hasta correr la tarea, el ELO siguió en 1500.
  3. Con `pnpm elo:tick` volvió a 1244 (pico 1302), como antes del ajuste. El aviso pasó a "Último recálculo del ELO de todos: hace 41 segundos (543 mixes en 30,2 s)".
- QA con `qa-admin`: ver la sección siguiente.

### QA con `qa-admin` (2026-12-13)

Reporte: [`docs/qa/reportes/2026-12-13-recalculo-elo-fondo.md`](../../qa/reportes/2026-12-13-recalculo-elo-fondo.md) (en el worktree principal). Sin hallazgos críticos ni altos.

- **Lo que funcionó:**
  - Los permisos (admin 200; moderador, soporte, organizador y usuario 403; sin sesión 401).
  - Deshacer en 0,1 s y los pedidos que se juntan.
  - El aviso: sigue al recargar y pasa de estado solo.
  - La campana y el manual.
- **Arreglados:**
  1. **Un recálculo cortado por tiempo no avisaba.** El `exception when others` no atrapa el `statement_timeout` ni una conexión caída. Ahora `elo_recompute_take()`, al volver a tomar un pedido colgado, también avisa al tercer intento. Tiene su prueba en el grupo 4.
  2. **`finished_at` y `error_at` usaban `now()`,** la hora del comienzo de la transacción, y la pantalla decía "hace 38 segundos" justo al terminar. Ahora usan `clock_timestamp()`. Con la tarea real dio `duration_ms` 33514 y fin menos inicio 33519 ms. Tiene su prueba en el grupo 3.
  3. **El "Ver" de Inicio › Pendientes no pasaba el `search` del link,** así que llevaba a la pestaña Servidores (ya existía, también en otras 6 notificaciones). Ahora `PendingCard.tsx` lo pasa, como la campana.
  4. **"Se ve el ELO de antes" confundía,** porque después de deshacer un "fijar" el jugador sigue en el valor fijado. Ahora dice que el ELO no refleja lo que pidió el recálculo, con ese ejemplo, en el aviso, la notificación y el manual.
  5. **El error salía en crudo y en inglés.** `src/lib/eloRecompute.ts` traduce los dos esperados (el bloqueo y el corte por tiempo) y marca los demás como "Error de la base: …", en el aviso y en la campana.
- **No arreglado (ya existía, fuera de este requerimiento):** deshacer un "sumar o restar" no baja el pico hasta el próximo recálculo de todos.
- **No probado:** el `!claim` desde el juego. Solo se comprobó el texto en la función de la base.
- Después de los arreglos, el ciclo del `187` en la base local dio 5/5 y 0 diferencias.

### En qué se va el tiempo

Medido en la copia local con `track_functions = 'all'`, en una transacción con `rollback`. El recálculo tardó 29,7 s con 543 mixes:

| Función | Llamadas | Total | Propio |
|---|---|---|---|
| `mm_elo_abandoned` | 143 368 | 21,7 s | 17,9 s |
| `elo_key` | 111 927 | 6,4 s | 6,4 s |
| `elo_apply_match_base` | 543 | 29,1 s | 3,0 s |
| `mm_elo_delta` | 9 149 | 3,0 s | 1,0 s |

Casi tres cuartos del tiempo se va en `mm_elo_abandoned`, que se llama unas 260 veces por mix. Si hace falta que sea más rápido, ese es el lugar, en un requerimiento aparte.

## En qué se apartó del plan

- **`take` y `run` separados.** El plan decía un solo `elo_recompute_run()`. Quedaron dos funciones: `elo_recompute_take()` marca el pedido como empezado en su propia sentencia (así el estado "corriendo" se ve mientras corre) y `elo_recompute_run(id)` lo corre. En lugar de `for update skip locked` durante todo el recálculo, un pedido empezado hace más de 15 min sin terminar se vuelve a tomar.
- **El `!claim` sí cambia su respuesta.** El plan decía que respondía igual. Para que el jugador sepa por qué su ELO todavía no se juntó, responde "Listo: sumamos este SteamID a tu ficha. Tu ELO se junta en uno o dos minutos" cuando pidió el recálculo. El plugin no cambia: muestra el mensaje que devuelve la base. La página de comandos no cambia; sí la de vincular.
- **Textos de la web.**
  - Sin pedidos, el aviso dice "Último recálculo del ELO de todos: hace X (N mixes en Y s)".
  - Al deshacer: "Ajuste deshecho. El ELO de todos se recalcula en uno o dos minutos", y solo si quedó un pedido.
  - Se sumó el aviso al hacer principal un SteamID desde Administración › Jugadores. En el perfil del jugador va como nota fija, porque el jugador no puede ver el estado.
- **Tipos de la base a mano.** No se regeneró `src/db/types.ts` con `pnpm db:types`: la base local tiene el port de CS:GO aplicado y metería tablas que `main` no tiene. Se sumaron a mano las cuatro funciones nuevas.
- **La inversa no usa respaldo.** Vuelve el texto de cada función en lugar de restaurar una copia, para no deshacer lo que el `186` cambie después.

## Incidentes durante las pruebas

- **El 187 apuntaba a una función del port de CS:GO.** Mi base local tiene aplicado el port (178 a 186), y el `178` renombra `elo_apply_match(uuid)` a `elo_apply_match_base(uuid)`. El 187 se escribió contra esa base, así que en producción, que no tiene el port, la prueba con `rollback` falló en la primera sentencia, sin cambiar nada.
  - Las otras cinco funciones estaban igual en producción: cada línea que reemplaza el 187 aparece una sola vez.
  - El arreglo (`13e4d032`): el 187, su inversa y su prueba usan la que exista (`coalesce(to_regprocedure('…_base(uuid)'), 'elo_apply_match(uuid)')`). Con el port, el `178` renombra la función ya cambiada y el cambio pasa con ella.
  - Probado en producción con `rollback` (5/5) y en local con el port (5/5, 0 diferencias).
  - Lección: antes de una prueba en producción, revisar que las funciones que toca el replanteo existan en `main` y no solo en la base local.

- El primer esquema de la web salió de la API de CS:GO, que estaba corriendo en el 8787. Se descartó, se apagaron la API y la web de ese worktree y se regeneró con la de este.
- Al sumar el aviso del `!claim`, la inversa nueva no reconocía la versión ya aplicada en la base local. Se deshizo con la inversa anterior y se repitió el ciclo completo.

## Cómo revertir

1. Esperar a que no haya un pedido abierto: `select * from elo_recompute_requests where finished_at is null` tiene que dar vacío. Si no, correr la tarea a mano o esperar.
2. `sudo systemctl disable --now cmleague-elo.timer`.
3. Correr la inversa `reversas/187_recalculo_elo_en_segundo_plano.sql`.
4. Opcional: `drop role elo_worker;` y borrar `/etc/cmleague/elo.env`.
5. Revertir el commit en `main` y volver a desplegar la API y la web.
