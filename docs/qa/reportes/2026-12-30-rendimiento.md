# Rendimiento (2026-12-30)

**Ventana:** 12 h, de 09:51 a 21:51 UTC, y una segunda medición de 1 h (hasta 21:54 UTC). Las estadísticas de la base cuentan desde las 06:23 UTC (15,5 h).

**Finales de partida:** 3 (19:50, 20:31 y 21:44 UTC), solo los que tienen el Bridge del anticheat.

**Lo que no se pudo medir:**
- **`EXPLAIN` en local:** Docker estaba apagado. Las causas salen de leer el código y de cruzar mediciones; cada una dice qué falta comprobar.
- **La hora pico entera** (20:00 a 06:00 UTC): la ventana solo agarró sus dos primeras horas.
- **Qué rutas esperan en el primer minuto de un final:** `medir.py` da el total, no el detalle por ruta.
- **Qué parte de `mm_my_live` y `mm_tick` se lleva cada paso:** la base solo guarda el total de la llamada (`pg_stat_statements.track=top`).

## En una línea

La base trabaja poco (6 % de un núcleo de media) y la máquina tiene margen: **lo que se espera es Auth**, que la API consulta en cada pedido con sesión y que suma cerca del 90 % del tiempo de las rutas de la web. Primero, darle a Auth un pool de conexiones; después, guardar 30 s en la API el token ya verificado.

## Comparación con el reporte anterior

Es el primero. Como contexto, la medición de 6 h del mismo día y los finales de antes del replanteo `202`:

| Medida | Antes | Ahora |
|---|---|---|
| Primer minuto de un final, 10 % más lento | 7,54 s (37 finales, antes del `202`) | 4,35 s (3 finales) |
| Primer minuto de un final, mitad | 0,50 s | 0,16 s |
| Errores 5xx en ese minuto | 503 en 294 de 714 `GET /players/{id}` | 0 |
| `/auth/v1/user`, mitad y 10 % más lento | 0,155 y 0,774 s (6 h) | 0,146 y 0,780 s |
| `PGRST003` | 0 (6 h) | 0 |

Apunta a que el `202` sirvió, pero **3 finales no alcanzan para afirmarlo**, y el del 21:44 dio 5,92 s.

## Cuellos de botella

| # | Impacto | Dónde | Medición | Causa (archivo:línea) | Propuesta | Mejora esperada | Esfuerzo | Riesgo |
|---|---|---|---|---|---|---|---|---|
| 1 | **alto** | Auth abre conexiones nuevas a Postgres | `/auth/v1/user`: mitad 0,146 s, máximo 7,97 s. Su consulta: 0,3 ms | `deploy/supabase/cmleague.yml:47` no configura el pool (detalle abajo) | `GOTRUE_DB_MAX_POOL_SIZE` y `GOTRUE_DB_MAX_IDLE_POOL_SIZE` en `10` | De ~150 ms a unas decenas por pedido. Suposición: es lo que tardan las demás rutas por el mismo camino | Chico: dos líneas | Reiniciar Auth corta la API con sesión unos segundos |
| 2 | **alto** | La API pregunta a Auth en cada pedido | 40.411 llamadas, 13.683 s | `web/backend/src/lib/auth.ts:54` y tokens HS256 (detalle abajo) | Guardar 30 s en memoria el token verificado | 80 % menos llamadas (cálculo abajo) | Chico: un archivo y su prueba | Una sesión cerrada sigue valiendo hasta 30 s |
| 3 | **alto** | `mm_my_live`, el estado de Jugar | 251 ms de media, 27,7 % de la base. La ruta: 0,34 s, y 1,29 s el 10 % más lento | `ac_user_matches`, en `supabase/replanteo/163_anticheat_por_riesgo.sql:65` (detalle abajo). **Sin comprobar** | Contar las partidas de esa ficha directo en las tablas | Hasta 160 de los 251 ms. Suposición a partir de `ac_bridge_player` | Chico: un replanteo de una función | Tiene que dar el mismo número |
| 4 | medio | `/play` repite el ranking y mis partidas cada 30 s | `/ranking/players` 2.990, `/me/matches` 2.987 y `/mixes/live` 2.986 pedidos. La consulta del ranking es el 9,8 % de la base | `feedOptions` en `web/frontend/src/features/matchmaking/queries.ts:598` y `feed` en `source.ts:220` | Cada 30 s solo "en vivo". Ranking y mapas cada 5 min; mis partidas, también al cambiar `last_lobby_ref` | ~400 s de base (12 %) y hasta 5.400 llamadas a Auth (13 %) | Chico: solo la web | El top 5 se vería hasta 5 min viejo |
| 5 | bajo | `mm_tick`, cada 2 s | 26,9 ms de media, 23 % de la base, pero **1,3 % de un núcleo** | Borra registros viejos leyendo `mm_queue_log` entera en cada vuelta y arma salas aunque no haya gente (detalle abajo) | Borrar una vez por hora y no probar el armado si no hay jugadores para una sala | Unos ms por vuelta. Sin medir | Chico: un replanteo | Bajo. No cambiar los 2 s |
| 6 | bajo | El contador "en vivo" del menú pide 4 conteos de más | 11.803 conteos, 3,5 % de la base | `web/backend/src/routes/matches.ts:287`: siempre cuenta por tipo; el menú usa solo `total`, cada 20 s | Que la API cuente por tipo solo si se lo piden, y que lo pida `/matches` | Casi todo ese 3,5 % | Chico: API y web | Desplegar la web antes o dejar los contadores por defecto |

### 1 y 2. Auth

**Quién la llama.** El middleware de sesión (`authenticate`, en `lib/auth.ts:52`) usa `getClaims`, y el socket del matchmaking también (`mm/socket.ts:210`). Los comentarios dicen que la firma se valida en local, y era así con la nube, que firmaba con ES256. Desde el paso al VPS (2026-11-03) los tokens son HS256 (`deploy/supabase/README.md:40`), y con HS256 `getClaims` llama a `getUser`: se ve en el código de `auth-js` 2.117.2 instalado. **Nadie lo decidió: es un efecto de la migración.**

**Cuánto pesa.** Las rutas principales de la API, sin las del anticheat, suman 15.050 s. Auth suma 13.683 s, y cada pedido la espera antes de empezar.

**Por qué tarda.** No es la red ni Kong: `notifications_unread` tarda 4 ms por el mismo camino. La explicación:
- **Leído en el código de GoTrue v2.197.0** (`internal/storage/dial.go`): sin configurar el pool, aplica `SetMaxIdleConns(0)`. En Go, eso cierra cada conexión al terminar y abre otra para la siguiente consulta, y no hay tope de conexiones a la vez.
- **El compose oficial** del commit que usa `instalar.sh` no lo configura, y `cmleague.yml` tampoco.
- **Medido:** en las dos fotos de conexiones no hay ninguna de `supabase_auth_admin`, y sí 11 de PostgREST y de 3 a 9 de Storage.
- **Medido en una sola foto con tráfico:** Auth usaba el 47 % de un núcleo y la base el 73 %, aunque sus consultas suman poco.

**Falta confirmar** la configuración real del VPS (ver "Cómo comprobar").

**Cálculo del 80 %.** Cada pestaña pide el contador de avisos cada 30 s, y hubo 5.874. Con el token guardado 30 s quedaría más o menos una llamada por cada uno: unas 6.000 a 8.000 en vez de 40.411.

**Qué pasa con la caché de 30 s:**

| Caso | Cuánto tarda en notarse |
|---|---|
| Cambio de rol | Al instante: la API lee `profiles.role` en cada pedido |
| Baneo | Igual que hoy: no cierra la sesión, y lo revisa la base al buscar partida o entrar al servidor |
| Cerrar sesión | Hasta 30 s para ese token. Se evita borrándolo de la caché en `/auth/logout` |
| Admin que cierra las sesiones de una cuenta | Hasta 30 s |
| Token vencido | Al instante, si se guarda como mucho hasta su `exp` |

La base ya acepta ese token hasta que vence, porque PostgREST no consulta las sesiones. Condiciones: no guardar errores, poner un tope de entradas y compartir la verificación entre pedidos simultáneos.

**Descartado por ahora: verificar en local**, con el secreto o con claves ES256. Ahorra todas las llamadas, pero una sesión cerrada valdría en la API hasta que venza el token (1 h según `supabase.env.example`).

### 3. `mm_my_live`

- `ac_user_matches` lee **un número** (`maps`) de `player_overview`. Esa vista agrupa las estadísticas de los jugadores y, por cómo está unida (por la cuenta, no por la ficha), Postgres tendría que agrupar las de **todos** antes de quedarse con una.
- `mm_my_live` llega ahí de dos a tres veces: una por `v_ac` (`163:254`) y una por cada juego con cola, en `mm_block_reason` (`mm_game_blocks`, `csgo_port/supabase/183_todo_por_juego.sql:387`).
- `ac_bridge_player` pasa **una** vez por el mismo cálculo y tarda 81 ms de media. De ahí sale el "hasta 160 ms": es un techo, porque esa función hace otras cosas.
- Entre las dos mediciones (3 minutos), `match_player_stats` se leyó el equivalente a 518 veces entera. No se sabe qué parte es de esto.
- La misma función la usan `mm_join` (211 ms, una vez por integrante del grupo) y el Bridge: mejorarían también.

Reemplazo: contar en `match_player_stats` y `matches` las partidas terminadas de v34 de esa ficha. Ya hay un índice por jugador (`match_player_stats_player_idx`).

### 5. `mm_tick`

- **Medido:** en 3 minutos hubo 91 vueltas y 93 lecturas enteras de `mm_queue_log` (15.887 filas). Es el `delete … where left_at < now() - 180 días` (`48_matchmaking.sql:863`), que no tiene un índice que le sirva: el del `202` es solo de `matched`. `mm_block_log` se lee entera igual, pero tiene 594 filas.
- **Sin comprobar:** el resto se iría en `mm_try_build`, que recorre la cola una vez por cada grupo que busca. En la última hora, el 10 % más lento fue 0,134 s, contra 0,065 s en las 12 h.
- **No espaciar los 2 s:** de esa vuelta dependen los plazos de aceptar, el veto y la conexión.

### El primer minuto de un final

- Hay unas 3 veces más pedidos por minuto (781 contra 251).
- **Lo que más espera, en la hora del final de las 21:44:** `/mm/queue` (10 % más lento, 9,69 s) y `/mm/last-lobby` (9,28 s). Hay máximos de 8 a 10 s en casi todas las rutas, incluso `/games` y `/pcw/posts`.
- **Dónde se espera:** Auth llegó a 7,97 s; las funciones del matchmaking, a 2,58 s como mucho; y no hubo `PGRST003`. Los 10,17 s de `/mm/last-lobby` son casi la suma de los máximos de Auth y de su consulta. **Todo indica que la ráfaga se traba en Auth**, pero falta el detalle por ruta de ese minuto.
- **Lo que queda en la base:** `mm_lobby_match` (955 ms de media), `mm_my_state` (593 ms) y `mm_my_last_lobby` (423 ms). Son pocos pedidos: conviene volver a medir después del 1 y el 2 antes de tocarlos.

## Cómo comprobar cada arreglo

1. **Pool de Auth.** Antes, en el VPS: `sudo docker logs supabase-auth 2>&1 | grep "connection limits"`. Si dice `limit_max_idle_conns: 0`, queda confirmado. Mirar también `show max_connections`. Aplicarlo sin salas abiertas. Después, en `medir.sh`, tienen que aparecer conexiones de `supabase_auth_admin` y bajar la mitad de `/auth/v1/user`.
2. **Caché del token.** Prueba unitaria: dos pedidos seguidos hacen una sola verificación, un token vencido da 401 y cerrar sesión lo borra. Después, comparar los pedidos de `/auth/v1/user` con los de `notifications_unread`.
3. **`ac_user_matches`.** En local, como `postgres` porque la función es `security definer`: `explain (analyze, buffers)` de la consulta de hoy y de la nueva, y el mismo resultado para todas las cuentas. Si no baja mucho, la causa es otra. Después, comparar las medias de `mm_my_live` y `ac_bridge_player`.
4. **`/play`.** En Red del navegador, en 2 minutos: un solo pedido a `/ranking/players`. Al terminar una partida, "Mis partidas" se actualiza.
5. **`mm_tick`.** `mm_queue_log` deja de sumar una lectura entera por vuelta. Una sala se arma igual con la cantidad justa de jugadores.
6. **Conteos.** `/matches` sigue mostrando los números por tipo y el menú hace una sola consulta.

**Para el próximo reporte**, a `medir.py` le falta separar por ruta el primer minuto de un final y no mezclar los `OPTIONS` del navegador: `/notifications/unread-count` muestra 11.764 pedidos y a la base llegaron 5.874.

## Lo que está bien y no hay que tocar

- **Los servidores de juego:** `csstv_mm_poll` tarda 1,5 ms en la base y 7 ms por HTTP, en MVZG y en Garrys. No hay motivo para espaciarlo.
- **El anticheat:** `ac_heartbeat`, 5 ms, y `ac_device_key`, 0,6 ms.
- **El ranking de clips (`136`)** ya no aparece entre lo más pesado.
- **PostgREST:** sin esperas de conexión en 12 h. No hace falta agrandar su pool.
- **Las tareas programadas:** como mucho 5,4 s, y la mitad en menos de 1 s.
- **Tablas chicas leídas enteras** (`mm_lobbies`, `ac_machine_ids`, `mm_block_log`): es normal.

**Visto y sin investigar:** `ac_bridge_end` tarda 0,46 s de media y 2,3 s como máximo al terminar (32 llamadas), y `/servers/status` tarda siempre cerca de 1,5 s (27 pedidos en una hora).

## ¿Alcanza el VPS?

**Sí.** En las horas más cargadas de la ventana (20 y 21 UTC) usó el 27 % de media y el 35 % en el peor tramo de 10 minutos: queda libre cerca del 65 % de los 3 núcleos. Hay 3,4 de 5,9 GB de memoria disponibles y el proveedor no quita CPU (steal 0). Falta medir el resto de la hora pico.

Más máquina no arregla la espera de Auth. Habría que pensarlo si, **con el 1 y el 2 hechos**, pasa algo de esto:
- CPU por encima del 70 % en tramos de 10 minutos, varios días;
- vuelve a aparecer `PGRST003`;
- menos de 1 GB de memoria disponible, o steal por encima del 5 %.
