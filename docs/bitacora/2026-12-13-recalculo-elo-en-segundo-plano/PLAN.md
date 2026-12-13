# Plan: el recálculo del ELO en segundo plano

> Planeación original. Estado: **aprobado por Daniel** (2026-12-13).

## El problema

`elo_recompute_all()` vuelve a calcular el ELO de todos desde el primer mix. Borra `player_elo` y aplica en orden los mixes, los ajustes y los cierres de temporada. Tarda:

- **39 s** en la copia local (1272 partidas), medido el 2026-12-13 en una transacción con `rollback`.
- En producción hay más partidas (1311) y no se midió, porque mientras corre bloquea `player_elo`.

Pero se llama **dentro del pedido** de quien hace la acción, y la base corta antes:

| Quién | Corte (`statement_timeout`) |
|---|---|
| La web y la API (`authenticated`, `authenticator`) | 8 s |
| El plugin (clave `anon`) | 3 s |

Cuando se corta, se deshace todo lo que hizo esa llamada. Hoy llegan al recálculo de todos:

| Función | Cuándo | Quién la llama | Qué pasa hoy |
|---|---|---|---|
| `elo_remove_adjustment` | Deshacer un "Fijar en", o un ajuste anterior a un cierre o inicio de temporada | Admin (web) | "El servidor está ocupado" y no se deshace (lo vio la QA del 2026-12-13) |
| `claim_with_code` (`!claim`) | Vincular con código un SteamID que ya tiene ELO o ajustes | Plugin | Se cortaría a los 3 s: el `!claim` falla |
| `elo_apply_match_base` | Llega un mix jugado antes de un cierre o inicio de temporada (un envío atrasado) | Plugin | Se cortaría a los 3 s. El plugin reintenta hasta 15 min entre intentos, y el mix no entraría nunca |
| `elo_pcw_link` (trigger) | Un mix se vincula a una PCW, o se desvincula | API | Se cortaría a los 8 s |
| `steam_make_primary` | Cambiar el SteamID principal a uno que ya tiene ELO | Jugador o admin (`set_my_primary_steam`, `admin_set_primary_steam`) | Se cortaría a los 8 s |
| `elo_set_config(..., p_recompute => true)` | Guardar las reglas y recalcular | Solo desde SQL (la web manda `false`) | Sin problema hoy |

En los registros de producción no aparece ningún corte: estos casos son raros. Por ejemplo, hay un solo "Fijar en" entre 81 ajustes. Pero cuando pasan, fallan siempre.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Qué cambia | Ninguna de esas funciones recalcula: **piden** un recálculo (`elo_recompute_request`) y terminan al instante | Lo que hizo el usuario queda guardado aunque el recálculo tarde |
| Quién recalcula | Una tarea del VPS (`cmleague-elo.timer`, cada minuto), como medallas, temporadas o avisos | Es el mismo esquema que ya usan las otras tareas, y no depende de que la API esté arriba |
| Cómo se conecta | Directo a Postgres, con un rol propio (`elo_worker`) que solo puede ejecutar el recálculo, con su propio corte de 10 min | Las otras tareas van por PostgREST, que corta a los 8 s. Es lo mismo que `mm_listener` en el socket del matchmaking |
| Varios pedidos | Se juntan: si hay uno pendiente, no se crea otro. Si llega uno mientras corre, se hace otra vuelta después | Recalcular dos veces seguidas no cambia nada, y un pedido que llegó durante la vuelta puede no estar incluido |
| Mientras tanto | El ELO que se ve es el de antes, hasta que termina (hasta ~2 min: el minuto del timer más lo que tarda) | Es lo que pasa hoy con las medallas. La web avisa que se está recalculando |
| Los envíos del plugin durante el recálculo | Siguen esperando el bloqueo de `player_elo`, como hoy. Si se cortan, el plugin los reintenta solo | No cambia: ya pasa con un recálculo desde SQL |
| Si falla | Queda anotado el error, el pedido sigue pendiente y se reintenta en la próxima vuelta. Después de 3 fallos seguidos, se avisa a los admins (`admin_elo_recompute_failed`) | Para que no falle en silencio |
| Lo que se ve | En Administración › Servidores y ELO, arriba: "Recalculando el ELO…", "Recalculado hace X (tardó Y s)" o "El último recálculo falló: …". Deshacer un ajuste dice "Deshecho. El ELO se recalcula en uno o dos minutos" | El admin sabe por qué el ELO todavía no cambió |
| Recalcular a mano | **No** se agrega un botón | Nadie lo pidió. `elo_set_config(..., true)` desde SQL pasa a pedirlo como los demás |
| Hacerlo más rápido | Fuera de este requerimiento. Se mide en qué se va el tiempo y se anota | Con el recálculo en segundo plano deja de ser urgente |
| Número del replanteo | `187` | `178` a `186` son del port de CS:GO, todavía sin aplicar |

## 1. El flujo completo

```mermaid
sequenceDiagram
  participant U as Admin, jugador o plugin
  participant DB as Base
  participant T as cmleague-elo (cada minuto)
  U->>DB: deshacer ajuste, !claim, mix atrasado…
  DB->>DB: guarda el cambio
  DB->>DB: elo_recompute_request(motivo)
  DB-->>U: listo (al instante)
  T->>DB: elo_recompute_run() (rol elo_worker, corte de 10 min)
  alt hay un pedido pendiente
    DB->>DB: elo_recompute_all()
    DB->>DB: anota cuándo terminó y cuánto tardó
  else no hay pedidos
    DB-->>T: nada que hacer
  end
```

```mermaid
stateDiagram-v2
  [*] --> Pendiente: elo_recompute_request
  Pendiente --> Corriendo: la tarea lo toma
  Corriendo --> Hecho: terminó
  Corriendo --> Pendiente: falló (se reintenta)
  Pendiente --> Pendiente: llega otro pedido (se junta)
  Hecho --> [*]
```

## 2. Base de datos (replanteo `187_recalculo_elo_en_segundo_plano.sql` y su inversa)

- **Tabla `elo_recompute_requests`:**
  - columnas `id`, `reasons text[]` (los motivos juntados), `requested_at`, `requested_by`, `started_at`, `finished_at`, `duration_ms`, `matches`, `attempts`, `error`;
  - con RLS; la lee solo el admin, por una vista o una función.
- **`elo_recompute_request(p_reason text)`:**
  - si hay un pedido sin empezar, le suma el motivo;
  - si no, crea uno.
  - No espera ni bloquea nada.
- **`elo_recompute_run()`:**
  - Solo la ejecuta `elo_worker`.
  - Toma el pedido pendiente más viejo con `for update skip locked`, para que dos vueltas del timer no corran juntas.
  - Lo marca como empezado, llama a `elo_recompute_all()` y anota el resultado.
  - Si `elo_recompute_all()` falla, guarda el error y deja el pedido pendiente (en un bloque `exception`, así no se pierde lo anotado).
  - Al tercer fallo seguido avisa a los admins.
- **Las seis funciones** cambian `perform elo_recompute_all()` por `perform elo_recompute_request('<motivo>')`:
  - `elo_remove_adjustment`, `claim_with_code`, `elo_apply_match_base`, `elo_pcw_link`, `steam_make_primary` y `elo_set_config`.
  - En `elo_apply_match_base` sigue el `return`: ese mix lo aplica el recálculo.
  - En `steam_make_primary` se queda el bloqueo de `player_elo` del cambio de clave.
- **`elo_recompute_all()`** no cambia. Desde el SQL Editor se sigue pudiendo llamar directo.
- **El rol `elo_worker`:**
  - `login noinherit`, con su contraseña en `/etc/cmleague/elo.env` del VPS.
  - Solo `execute` sobre `elo_recompute_run()`.
  - `statement_timeout = '10min'` y `lock_timeout = '2min'`.
  - Se crea fuera del replanteo, como `mm_listener`, en `deploy/supabase/`, y se suma a `permisos.sql`.
- **Compatibilidad con el port de CS:GO:**
  - El `186` cambia `elo_remove_adjustment` y `admin_delete_mix` buscando texto. El `187` solo toca la línea del recálculo, para no romper esa búsqueda.
  - Después de aplicar el `187` en la copia, se vuelve a correr el ciclo del `186` y, si hace falta, se ajusta el port en `feat/csgo-port`.

## 3. La tarea del VPS

- `web/backend/scripts/elo-tick.mts`, que se arma como `elo-tick.mjs` junto a las otras.
  - Se conecta con `ELO_WORKER_URL`, con `postgres` como el socket del matchmaking, y llama a `elo_recompute_run()` una vez.
  - Escribe una línea solo si recalculó (cuántos mixes y cuánto tardó) o si falló.
- `deploy/vps/cmleague-elo.service` y `cmleague-elo.timer`: cada minuto, `Persistent=true` y `TimeoutStartSec=15min`, con el mismo endurecimiento que `cmleague-medals.service`.
- `deploy/vps/desplegar.sh` y `preparar.sh`: el script nuevo, la unidad y el `elo.env` de ejemplo.

## 4. API

- `GET /api/v1/admin/elo/recompute`: el estado (pendiente, corriendo, el último terminado y su duración, y el último error). Es un solo objeto, no una lista.
- `DELETE /admin/elo/adjustments/{id}` responde igual (204): ahora termina siempre al instante.
- Pruebas unitarias del endpoint y de que deshacer ya no espera.

## 5. Web

- **Administración › Servidores y ELO:** el estado del recálculo arriba, en Reglas del ELO y en Ajustes manuales. Mientras está pendiente o corriendo, se vuelve a pedir cada 15 s.
- **Ajustes manuales:** al deshacer, "Deshecho. El ELO se recalcula en uno o dos minutos".
- **`!claim` y "Mi perfil › Vinculación":** si el SteamID ya tenía ELO, "Tu ELO se junta en uno o dos minutos".
- Pruebas de los textos y del estado.

## 6. Manual, términos y changelog

- **Manual:**
  - `admin/elo-y-mixes.md`: deshacer y el estado del recálculo.
  - `jugador/vincular-steamid.md`: el ELO se junta en uno o dos minutos.
  - No cambian los comandos del servidor (`!claim` responde igual).
- **Términos y privacidad:** sin cambios. No se guardan datos nuevos de nadie: solo cuándo se recalculó y quién lo pidió, que lo ve el admin.
- **Changelog para Discord:** una línea ("Vincular un SteamID que ya tenía ELO ya no falla").

## 7. Pruebas

- **SQL (`pruebas/prueba_recalculo_en_segundo_plano.sql`, con `begin` y `rollback`):**
  - cada una de las seis funciones pide el recálculo y no lo hace;
  - dos pedidos se juntan;
  - `elo_recompute_run()` recalcula, anota la duración y deja el ELO igual que `elo_recompute_all()` directo (mismo `md5` de `player_elo`);
  - un fallo queda anotado y el pedido sigue pendiente;
  - otro rol no puede ejecutar `elo_recompute_run()`.
- **Con la base real de la copia:** deshacer un "Fijar en" desde la web responde al instante, y en el próximo minuto el ELO queda como con el recálculo directo.
- **API y web:** las pruebas de siempre más las nuevas. QA con `qa-admin` sobre Servidores y ELO.
- **Medir:** cuánto tarda el recálculo en la copia y en qué se va el tiempo, para un requerimiento aparte si hace falta.

## 8. Requisitos antes de empezar

- La contraseña de `elo_worker` (la genero y la guardo en el `.env` de la raíz y en `/etc/cmleague/elo.env`; no se muestra).
- El OK de Daniel a este plan y a crear el rol en producción.
- El túnel a la base de producción para la prueba con `rollback`: un pedido, sin correr el recálculo.

## 9. Orden de implementación

1. Replanteo `187` y su inversa, la prueba SQL y el ciclo en una copia de la base local (aplicar, probar, inversa y comparar el esquema, aplicar).
2. El ciclo del `186` del port sobre la copia con el `187`, para ver que sigue entrando.
3. `elo-tick.mts`, el rol `elo_worker` en la base local y una vuelta a mano.
4. API: el estado del recálculo y sus pruebas.
5. Web: el estado, los textos y sus pruebas.
6. Manual y changelog.
7. Recorrido en el navegador y QA con `qa-admin`, con los arreglos.
8. `DOCUMENTACION.md`, `GUIA_IMPLEMENTACION.md` y la fila en la bitácora.
9. Despliegue, con el OK de Daniel. Sin mixes en curso:
   - respaldo;
   - el rol `elo_worker`, el `187` y API y web juntas desde `main`;
   - la unidad y el timer;
   - comprobar que `elo_recompute_run()` corre en el VPS (sin pedidos no hace nada).

Va en `main` (rama `feat/recalculo-elo-fondo`). No es del matchmaking, así que no va a `feat/frontend-fase-1` ni a `feat/mm-claim-en-sala`. Ningún paso reinicia los servidores de juego ni toca el plugin.
