# QA admin: recálculo del ELO en segundo plano (2026-12-13)

Cuenta: `daniloev` (admin). Para los 403: `aciart` (moderador), `"colapinto peek"` (usuario), y las primeras cuentas de soporte y organizador. Probé la web local (http://localhost:5173) y la API (http://localhost:8787), servidas desde el worktree `E:\Css V34 Web\v34frag-elofondo` (rama `feat/recalculo-elo-fondo`). La base local ya tenía el replanteo 187.

Recorrido:
- `GET /api/v1/admin/elo/recompute` con cada rol, y las funciones de la base con `authenticated` y `anon`.
- Administración › Servidores y ELO, pestañas Reglas del ELO y Ajustes manuales: "Fijar en" y "Sumar o restar", deshacer, toast, aviso, recarga, cambio de pestaña, sondeo cada 15 s, celular y la tarea `pnpm elo:tick` (tres veces).
- El aviso de fallo y la notificación `admin_elo_recompute_failed`, simulados.
- El manual de admin y el de jugador.

Lo que no se pudo probar:
- El `!claim` desde el juego: no se toca ningún servidor. Solo comprobé que `claim_with_code` en la base tenga el texto nuevo.
- Un fallo real del recálculo: no sé provocarlo sin tocar código. El estado de error y la notificación los simulé con una fila y una notificación de prueba, y después las borré.

Lo que funciona bien:
- El endpoint responde 200 al admin, 403 a moderador, soporte, organizador y usuario, y 401 sin sesión.
- En la base, `authenticated` y `anon` no pueden ejecutar `elo_recompute_request`, `_take` ni `_run`, ni leer la tabla. `elo_recompute_status()` rechaza a un usuario común con "Solo un admin ve el estado del recálculo".
- Deshacer un "fijar" responde en unos 0,1 s y deja un pedido. El ELO del jugador no cambia hasta correr la tarea. Después, el jugador (1030/1030) y la tabla `player_elo` entera (187 filas: elo, pico, mu, sigma y mixes) quedan iguales a la foto de antes.
- Los pedidos se juntan: otro "deshacer un ajuste" no agrega una fila ni repite el motivo, y un motivo distinto se suma a `reasons`. La pantalla muestra "Por: deshacer un ajuste, QA prueba: otro motivo."
- Toasts: "Ajuste deshecho. El ELO de todos se recalcula en uno o dos minutos." cuando queda un pedido, y "Ajuste deshecho." al deshacer un "sumar" sin pedido.
- El aviso aparece en las dos pestañas, sigue ahí después de recargar y pasa de "pedido" a "Recalculando…" y a "Último recálculo…" sin recargar. Mientras hay pedido se vuelve a pedir el estado cada 15 s; sin pedido, no. Pedido y corriendo usan `role="status"` y el fallo `role="alert"`. En celular (390 px) se ve bien. No hubo errores de consola ni 4xx/5xx.
- La notificación de la campana tiene título y texto, y su botón lleva a `/admin/servers?tab=elo`.

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|
| 1 | medio | `elo_recompute_run` y `elo_recompute_take` (replanteo 187) | **Si el recálculo se corta por tiempo o porque murió el proceso, a los admins nunca les llega el aviso.** El `exception when others` de `elo_recompute_run` no atrapa `query_canceled` (Postgres lo deja afuera de `OTHERS` a propósito), que es lo que lanza el `statement_timeout` de 10 min de `elo_worker`. Tampoco atrapa que se caiga la conexión o el VPS. En esos casos la transacción entera se aborta y el pedido queda "corriendo" (el `started_at` ya lo confirmó `take`). La pantalla dice "Recalculando… Empezó hace 14 minutos" y a los 15 minutos `take` lo marca "Se cortó sin terminar" y suma un intento, **pero sin notificar**: `notify(...)` solo está en el `exception` de `run`, y solo con `attempts = 3`. Un recálculo que siempre pasa de 10 min se reintenta para siempre sin aviso, contra lo que dice el manual ("Al tercer fallo seguido, a los admins les llega un aviso"). | Leyendo el código: `supabase/replanteo/187_recalculo_elo_en_segundo_plano.sql`, `elo_recompute_take` (línea ~70) y `elo_recompute_run` (líneas ~90-105). No lo forcé porque haría falta un recálculo de más de 10 min. | Que el tercer fallo avise también cuando lo cuenta `take` (o avisar con `attempts >= 3` la primera vez), y quizás atrapar `query_canceled` explícitamente. | Código del replanteo 187 |
| 2 | bajo | `elo_recompute_run` → "Último recálculo" | `finished_at` (y `error_at`) se guardan con `now()`, que es la hora en que **empezó** la transacción de `run`, no la de fin. En la base, `finished_at - started_at` da 6 ms, mientras `duration_ms` dice 31 573. Apenas termina, la pantalla dice "Último recálculo del ELO de todos: hace 38 segundos", cuando terminó hace 5. También deja mal ordenado "el último" si dos terminan cerca. | Correr `pnpm elo:tick` con un pedido y mirar `select started_at, finished_at, duration_ms from elo_recompute_requests`, o la pantalla justo después. Pasó las tres veces (pedidos 2 y 4: 6 ms contra ~30 s). | `finished_at = clock_timestamp()` (y lo mismo en `error_at`). | Filas 1, 2 y 4 de `elo_recompute_requests`. Captura `e2e/qa/capturas/admin/elo-12-estado-5.png` |
| 3 | medio (ya existía, no es de este requerimiento) | Inicio › Pendientes, botón "Ver" | El "Ver" de la tarjeta Pendientes ignora el `search` del link de la notificación: la nueva `admin_elo_recompute_failed` lleva a `/admin/servers` (pestaña Servidores, donde no se ve el aviso) y no a `?tab=elo`. Desde la campana sí va bien. Les pasa lo mismo a las otras 6 notificaciones de `model.ts` que tienen `search`. | Con una `admin_elo_recompute_failed` sin leer: /home › Pendientes › Ver. Pasó dos veces. | Pasar `search={d.link.search}` como hace la campana. | `web/frontend/src/features/home/components/PendingCard.tsx:339-341` |
| 4 | bajo | Aviso "Recálculo del ELO pedido", manual y diálogo | "Hasta entonces se ve el ELO de antes" es ambiguo justo en el caso principal. Después de deshacer un "fijar", el admin espera ver el ELO de antes del ajuste, pero lo que se ve es el valor fijado (1200), que además ya no aparece en el historial de ajustes porque se borró. Si encima fija otro valor y lo deshace, queda en ese valor (1100) hasta el recálculo. Puede creer que deshacer no funcionó. | Fijar a un jugador en 1200 y deshacerlo: su ELO sigue en 1200 y su fila del historial ya no está. Pasó dos veces. | Algo como "Hasta que termine, el ELO de los jugadores no cambia (incluido el del ajuste que deshiciste)". | `elo-06-deshecho.png`, `RecomputeStatus.tsx`, `docs/manual/admin/elo-y-mixes.md` línea 50 |
| 5 | bajo | Aviso "El recálculo del ELO falló" y notificación | El error de Postgres se muestra en crudo y en inglés: "Intento 3, hace 16 segundos: canceling statement due to lock timeout." Para el admin está bien que lo vea, pero no se entiende y no dice qué hacer (el manual dice "avísale a Daniel"). | Simulado con una fila de prueba (ya borrada). | Un texto en español para los casos conocidos (`lock timeout`, `statement timeout`) y el error crudo aparte. | `e2e/qa/capturas/admin/elo-20-fallo.png` |
| 6 | bajo (ya existía) | `elo_remove_adjustment`, deshacer un "sumar o restar" | Deshacer un "sumar" resta el cambio pero **no baja el pico**: Mvpuj9hup (1030/1030) con +20 y deshecho queda 1030/**1050**. El pico inflado se corrige recién en el próximo recálculo de todos. | Sumar +20 a un jugador con elo = pico y deshacerlo. | Que el pico vuelva, o que el manual avise que el pico se corrige en el próximo recálculo. | Base: `player_elo` de `76561199055492801` (ya restaurado) |

## Lo que quedó creado

Nada abierto. Al terminar, `select count(*) from elo_recompute_requests where finished_at is null` da 0.

- Ajustes de prueba sobre Mvpuj9hup (`76561199055492801`, ficha sin cuenta, así que no recibió notificaciones): "fijar 1200" (UI), "fijar 1100" (ajuste 97, por API) y "+20" (UI). Los deshice todos. Quedan 0 ajustes con motivo `QA%`. El jugador quedó en 1030/1030 y `player_elo` es idéntica a la foto de antes.
- En `elo_recompute_requests` quedaron los pedidos 2 (motivos "deshacer un ajuste" y "QA prueba: otro motivo") y 4 ("QA prueba: restaurar el pico"), los dos terminados. Son el historial de los recálculos que corrí. El 4 lo pedí para que el pico volviera a 1030 (hallazgo 6).
- Borré la fila 3 de `elo_recompute_requests` (fallo simulado) y la notificación 27679 (`admin_elo_recompute_failed` simulada).
- Borré las pruebas `_qa-admin-elo*.tmp.spec.ts` y `test-results/qa-admin`. Las capturas siguen en `E:\Css V34 Web\v34frag-elofondo\web\frontend\e2e\qa\capturas\admin\elo-*.png` (git las ignora).

## Ideas (no son bugs)

- Sin pedido, el aviso no se vuelve a pedir: si otro admin o un `!claim` piden un recálculo mientras tienes la pestaña abierta, no aparece hasta que vuelvas a la ventana o cambies de pestaña. Un sondeo lento (cada 60 s) en las dos pestañas lo resolvería.
- Si llega un pedido mientras otro corre, se crea una fila nueva, pero el estado solo muestra la que corre. Al terminar pasa a "pedido" sin explicar por qué. Se podría mostrar "y hay otro pedido después".
- El estado "pedido" usa el ícono que gira, igual que "corriendo". Un reloj quieto distinguiría mejor "en cola" de "trabajando".
- En la copia local no hay timer, así que "Empieza en menos de un minuto" nunca se cumple solo. Es esperable, pero conviene recordarlo en la guía de implementación.
- El manual no nombra el motivo "reglas del ELO" (`elo_set_config` con recálculo). Desde la web no se puede pedir, pero si alguien lo corre desde el SQL Editor aparece en el aviso.
