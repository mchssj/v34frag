# Plan: Aceptar la partida a mano (contra las extensiones de auto-aceptar)

> Planeación original. Estado: **propuesta**. Lo planteó Kyan el 2026-11-29 y Daniel dijo "haz lo que te parezca mejor".

Hoy cualquier extensión del navegador puede aceptar la partida sola: el botón **Aceptar** responde a un `button.click()` hecho por código, y `mm_accept()` solo comprueba que la sala esté en `accepting` y dentro del plazo. Además del problema de juego limpio, el auto-aceptar es una función VIP (`PUT /mm/auto-accept`, replanteo `89`) que una extensión regala.

Desde la web no se puede saber qué extensiones tiene el jugador. Lo que sí se puede hacer es no aceptar los clics que no hizo una persona y medir cuánto tarda cada uno en aceptar.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Clics hechos por código | El botón **Aceptar** del aviso (`AcceptDialog`) y el de la tarjeta de pendientes del inicio (`PendingCard`) ignoran los eventos con `isTrusted === false` | Es lo que hacen casi todas las extensiones (`click()` o `dispatchEvent`). Un clic real, Enter o espacio llegan con `isTrusted === true`. Para saltarlo, la extensión tiene que usar `chrome.debugger`, y el navegador avisa con una barra arriba |
| "Aceptar partida" de la bandeja del launcher | Sin cambios | Lo dispara el menú nativo (Tauri), no la página, y en la ventana del launcher no corren extensiones |
| Tiempo mínimo en la base | `mm_accept()` no cuenta una aceptación que llega antes de **800 ms** desde que se armó la sala | En la copia local de producción (al 2026-11-20) hay 3.440 aceptaciones con el botón y la más rápida tardó 1,25 s. La mediana es 6,3 s y el 5 % más rápido, 2,2 s. Con 800 ms no le pega a nadie que acepte a mano |
| Qué pasa si llega antes | No da error: no la cuenta, suma 1 a `accept_too_fast` del jugador en esa sala y devuelve el estado como siempre | Con un error, la transacción se deshace y el intento no queda anotado. Si fue una persona (no debería pasar), el botón vuelve a estar habilitado y lo toca otra vez. Si fue un script que no vuelve a probar, no acepta y la sala se cancela como con cualquiera que no acepta (con la sanción de siempre) |
| Desde cuándo se mide | Desde `mm_lobbies.created_at` | La sala nace en `accepting` y nunca vuelve a ese estado (`48`, `default 'accepting'`), así que `created_at` ya es "cuándo empezó a aceptarse". No hace falta otra columna. Calcularlo desde `accept_deadline` menos 20 s se rompe si cambia `accept_seconds` (hubo salas con 60 s) |
| Qué se guarda | `mm_lobby_players.accept_ms` (ms desde que se armó la sala hasta que aceptó con el botón) y `accept_too_fast` (cuántas veces llegó antes de 800 ms) | Es lo que le sirve a moderación para ver patrones. `accept_ms` queda en `null` para el VIP que se acepta solo (el trigger del `89` pone `accepted_at` igual a `created_at`) y para los reemplazos (`75`), que no pasan por el aviso |
| Historia | Se rellena `accept_ms` de las salas anteriores con `accepted_at - created_at`, solo las aceptadas después de crearse la sala, dentro del plazo y sin `replaces_user_id` | Así la vista tiene datos desde el primer día. Con esas reglas quedan fuera el VIP automático (diferencia exacta de 0) y los reemplazos |
| Vista para moderación | Nueva pestaña **Aceptaciones** en Administración › Matchmaking, solo admin (como el resto de esa página): por jugador, cuántas aceptó, mediana, la más rápida, dispersión, cuántas bajo 1,5 s y cuántas antes de 800 ms, en 7, 30 o 90 días | Una persona tarda distinto cada vez; un script cae siempre en el mismo rango o muy rápido |
| Señales | `muy_rapido` (alguna antes de 800 ms), `rapido` (mediana bajo 1,5 s, con al menos 3) y `parejo` (al menos 5 y dispersión bajo 500 ms). Filtro **Solo con señales** | En la copia local nadie tiene mediana bajo 3 s ni dispersión bajo 3,6 s. Son avisos para mirar; no sancionan solos |
| Sanción automática | No hay | El que decide es el staff, con las herramientas que ya tiene (exclusión del matchmaking, baneo) |
| La pestaña visible (`visibilityState`) | No se manda | Se pensó como señal, pero no sirve: un clic real siempre ocurre con la pestaña a la vista y un script que llama a la API no lo manda o lo inventa |
| API del aceptar | Sin cambios (`POST /api/v1/mm/lobby/accept`, sin cuerpo) | Todo pasa adentro de `mm_accept()` |
| Listado | `GET /api/v1/admin/mm/accept-times` con `page`, `per`, `sort`, `order`, `days`, `q` y `signals` | Convención de listados (paginan, filtran y ordenan en la base) |
| Ramas | Base (replanteo `169`) en `main`, `feat/frontend-fase-1` y `feat/mm-claim-en-sala`. API y web en `main` y `feat/frontend-fase-1` | Regla del matchmaking en dos ramas (`CLAUDE.md`); la web no va en `feat/mm-claim-en-sala` |

## 1. El flujo completo

```mermaid
sequenceDiagram
  participant J as Jugador o extensión
  participant W as Web (AcceptDialog)
  participant A as API
  participant B as mm_accept()
  J->>W: clic en Aceptar
  alt isTrusted = false (click() por código)
    W-->>J: no hace nada
  else clic real, Enter o espacio
    W->>A: POST /mm/lobby/accept
    A->>B: rpc
    alt menos de 800 ms desde que se armó la sala
      B->>B: accept_too_fast + 1, no acepta
    else
      B->>B: accepted_at = now(), accept_ms
    end
    A-->>W: estado
  end
  Note over J,B: Un script que llama a la API directo<br/>pasa solo por el tiempo mínimo
```

## 2. Base de datos (replanteo `169_mm_aceptar_a_mano.sql`)

- `mm_lobby_players.accept_ms integer` y `accept_too_fast smallint not null default 0`, con su `comment`.
- Relleno de `accept_ms` para la historia (las reglas de la tabla de arriba).
- `mm_accept()` reemplazada con `pg_temp.reemplazar` (como el `64`), sin cambiar su firma ni sus permisos:
  - Calcula `v_ms` desde `l.created_at`.
  - Si el jugador todavía no aceptó y `v_ms < 800`: `accept_too_fast + 1` y `return`.
  - Si no: `accepted_at = coalesce(accepted_at, now())` y `accept_ms = coalesce(accept_ms, v_ms)` en el mismo `update`.
- `mm_admin_accept_times(p_days int)` (`security definer`, solo `is_admin()`), que devuelve una fila por jugador con al menos una aceptación con `accept_ms` o un `accept_too_fast` en el período: `user_id`, `player_id`, `nick`, `accepts`, `median_ms`, `min_ms`, `spread_ms`, `fast`, `too_fast`, `last_at`, `signals text[]`, `has_signals boolean` y `search`.
- `revoke` a `public` y `anon`, `grant` a `authenticated` (la función vuelve a validar el rol).

## 3. API

- `web/backend/src/routes/admin-mm-accepts.ts`: `GET /api/v1/admin/mm/accept-times` (`requireUser`, `requireAdmin`), con el patrón de `admin-conn-blocks.ts` (`runList` y `envelope`).
- Esquemas `AcceptTimeQuery`, `AcceptTime` y `AcceptTimeList` en `schemas/admin.ts`.
- `db/types.ts` y el `schema.d.ts` de la web, regenerados.

## 4. Web

- `features/matchmaking/humanClick.ts`: `onlyHuman(fn)`, que llama a `fn` solo si `e.isTrusted`. Lo usan `AcceptDialog` y `PendingCard`.
- En las pruebas (`src/test/setup.ts`) se reemplaza por uno que deja pasar todo, porque los eventos de Testing Library no son de confianza. Tiene su propia prueba con el original.
- `features/matchmaking/admin/AcceptTimesPanel.tsx`: la pestaña **Aceptaciones**, con buscador, período, **Solo con señales**, orden por columna y páginas. Va por `MmSource` (`adminAcceptTimes`), con su versión en `demo.ts`.

## 5. Manual, legales y changelog

- Manual: `jugador/` (la página donde se explica aceptar la partida: que la extensión de auto-aceptar no funciona y que el VIP es la forma de aceptar solo) y `admin/` (la página del matchmaking: la pestaña **Aceptaciones**).
- `/privacidad` y su `.html`: se guarda cuánto tardaste en aceptar cada partida y si aceptaste antes de tiempo, solo lo ve el staff y se borra con la sala (no se borra aparte).
- `/terminos` y su `.html`: no se pueden usar extensiones ni programas que acepten la partida solos. Una aceptación que llega antes de que una persona pueda reaccionar no cuenta.
- `CHANGELOG_DISCORD.txt`: CMLeague 2.9.88.

## 6. Requisitos antes de empezar

- La base local (`supabase_db_v34frag-api`) para probar el `169` con `rollback`.
- Nada nuevo para instalar.

## 7. Orden de implementación

1. Replanteo `169` y su prueba con `rollback` sobre la copia local.
2. API: el listado y sus pruebas; regenerar tipos.
3. Web: `onlyHuman`, la pestaña y sus pruebas.
4. Manual, legales, changelog, `DOCUMENTACION.md`, `GUIA_IMPLEMENTACION.md`, fila en el índice y `docs/PENDIENTES.md`.
5. Commits en las tres ramas y despliegue, cuando Daniel lo pida.
