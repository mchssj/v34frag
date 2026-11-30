# Aceptar la partida a mano: documentación

## Qué hace

Frena las extensiones del navegador y los programas que aceptan solos la partida del matchmaking, y le da a los admins una forma de ver quién los usa. Lo planteó Kyan el 2026-11-29: el auto-aceptar es una función VIP y una extensión la regalaba.

Hay dos frenos y una vista:

1. **En la web:** el botón **Aceptar** solo responde a un clic de una persona. Un `button.click()` o un `dispatchEvent` hecho por código (lo que usan casi todas las extensiones) llega con `isTrusted` en `false` y no hace nada.
2. **En la base:** `mm_accept()` no cuenta una aceptación que llega antes de 800 ms desde que se armó la sala. Es para el que se saltea el botón y llama a la API directo con su sesión.
3. **Para el staff:** Administración › Matchmaking › **Aceptaciones** muestra cuánto tarda cada jugador en aceptar, con señales de lo que no parece una persona.

```mermaid
flowchart TD
  A[Llega un Aceptar] --> B{¿Desde el botón de la web?}
  B -- sí --> C{¿isTrusted?}
  C -- no: click por código --> X[No hace nada]
  C -- sí: clic, Enter o espacio --> D[POST /mm/lobby/accept]
  B -- no: llama a la API directo --> D
  D --> E{¿Pasaron 800 ms desde que se armó la sala?}
  E -- no --> F[No cuenta: accept_too_fast + 1]
  E -- sí --> G[Aceptada: accepted_at y accept_ms]
  F --> H[(Aceptaciones, para el staff)]
  G --> H
```

## El tiempo mínimo

- Se mide desde `mm_lobbies.created_at`. La sala nace en `accepting` y nunca vuelve a ese estado, así que es el momento en que empezó a aceptarse.
- Con 800 ms no se frena a ninguna persona. En la copia local de producción (hasta el 2026-11-20) hay 3.440 aceptaciones con el botón: la más rápida tardó 1,25 s, el 5 % más rápido menos de 2,2 s y la mediana fue 6,3 s.
- Si llega antes, **no da error**: suma 1 a `accept_too_fast`, no acepta y devuelve el estado como siempre. Con un error, la transacción se deshace y el intento no quedaría anotado. Si fue una persona, el botón vuelve a habilitarse y lo toca otra vez. Si fue un script que no vuelve a probar, la partida se cancela como con cualquiera que no acepta, con la sanción de siempre.
- Si el jugador ya había aceptado, volver a tocar no cambia nada: ni el tiempo ni los intentos.
- El VIP con **Autoaceptar** no pasa por `mm_accept()`: lo acepta el trigger del replanteo `89` al armar la sala.
- La bandeja del launcher (**Aceptar partida**) sí pasa por `mm_accept()`, pero llega mucho después de los 800 ms. No pasa por el filtro de `isTrusted`, porque la dispara el menú nativo de Tauri y en la ventana del launcher no corren extensiones.

## Datos

| Columna | Qué guarda |
|---|---|
| `mm_lobby_players.accept_ms` | Ms desde que se armó la sala hasta que tocó **Aceptar**. `null` para el VIP que se acepta solo, los reemplazos y los que no aceptaron |
| `mm_lobby_players.accept_too_fast` | Cuántas veces tocó **Aceptar** antes de 800 ms en esa sala (no se contaron) |

Las salas anteriores al replanteo `169` tienen `accept_ms` rellenado con `accepted_at - created_at`, solo para los que aceptaron después de crearse la sala, dentro del plazo y sin ser reemplazo. Así quedan fuera el VIP automático (su `accepted_at` es igual a `created_at`, porque se escriben en la misma transacción) y los reemplazos (`replaces_user_id`).

## La pestaña Aceptaciones

`mm_admin_accept_times(p_days)` (solo `is_admin()`) devuelve una fila por jugador con alguna aceptación con el botón, o algún intento antes de tiempo, en el período.

| Campo | Qué es |
|---|---|
| `accepts` | Cuántas aceptó con el botón |
| `median_ms`, `min_ms` | Mediana y la más rápida |
| `spread_ms` | Desvío estándar (`null` con una sola) |
| `fast` | Cuántas aceptó en menos de 1,5 s |
| `too_fast` | Suma de `accept_too_fast` |
| `last_at` | La última |
| `signals` | `muy_rapido` (algún `too_fast`), `rapido` (mediana bajo 1,5 s, con 3 o más) y `parejo` (dispersión bajo 500 ms, con 5 o más) |

Con los datos de la copia local, **nadie tiene señales**: la mediana más baja es de 2,4 s y, entre los que tienen 5 o más, la dispersión más baja es de 3,6 s. Las señales son avisos para mirar, no sancionan: si el staff decide que alguien hace trampa, usa las sanciones de siempre.

`GET /api/v1/admin/mm/accept-times` (`requireAdmin`) lista eso con `page`, `per`, `sort` (`median_ms` por defecto, ascendente; también `min_ms`, `spread_ms`, `accepts`, `too_fast` y `last_at`), `order`, `days` (7, 30 o 90), `signals` y `q` (nick o SteamID64). La base pagina, filtra y ordena.

En la web, `AcceptTimesPanel` tiene el buscador, el período, **Solo con señales**, el orden por columna y las páginas. Va por `MmSource` (`adminAcceptTimes`), así que la demo de `/demo/matchmaking` también lo muestra.

## El filtro de clics

`onlyHuman(fn)` (`features/matchmaking/humanClick.ts`) llama a `fn` solo si `e.isTrusted`. Lo usan el **Aceptar** del aviso de partida encontrada (`AcceptDialog`, que se ve en Jugar y en toda la web) y el de la tarjeta de pendientes del inicio (`PendingCard`).

En las pruebas, `src/test/setup.ts` lo reemplaza por uno que deja pasar todo, porque los eventos de Testing Library tampoco son de confianza. `humanClick.test.ts` prueba el de verdad, también con un `button.click()` real.

Para saltarlo, una extensión tendría que usar `chrome.debugger`, y entonces el navegador muestra arriba una barra que dice que la está controlando. O tendría que llamar a la API directo, y ahí la frena el tiempo mínimo y la ve el staff.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Las extensiones que aceptan solas ya no funcionan. Una aceptación antes de tiempo no cuenta y hay que volver a tocar | [`jugador/buscar-partida.md`](../../manual/jugador/buscar-partida.md) ("Aceptar") |
| Admin | Pestaña **Aceptaciones** en Administración › Matchmaking | [`admin/matchmaking.md`](../../manual/admin/matchmaking.md) ("Aceptaciones") |
| Capitán, organizador, moderador, streamer, dueño de un servidor externo | Nada | — |

## Términos y privacidad

- **`/terminos`** (y `terms/terminos.html`), en "Mixes, matchmaking y ELO": la partida la aceptas tú; están prohibidas las extensiones, scripts o programas que la aceptan solos; una aceptación hecha por código o antes de 0,8 s no cuenta; el staff puede revisar cuánto tardas y sancionar.
- **`/privacidad`** (y `terms/privacidad.html`), en los datos de la cuenta: cuánto tardas en aceptar cada partida y cuántas veces aceptaste antes de tiempo. Se guarda con la sala, solo lo ven los admins y no se publica.
- La fecha de los dos pasa al 29 de noviembre de 2026 (`LEGAL_UPDATED` y los `.html`).

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Replanteo | `supabase/replanteo/169_mm_aceptar_a_mano.sql` |
| Inversa | `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/169_mm_aceptar_a_mano.sql` |
| Prueba de la base | `pruebas/prueba_169.sql` |
| Ruta de la API | `web/backend/src/routes/admin-mm-accepts.ts` (esquemas en `schemas/admin.ts`) |
| Prueba de la API | `web/backend/test/unit/mm-accept-times.test.ts` |
| Filtro de clics | `web/frontend/src/features/matchmaking/humanClick.ts`, usado en `AcceptDialog.tsx` y `features/home/components/PendingCard.tsx` |
| Pestaña | `web/frontend/src/features/matchmaking/admin/AcceptTimesPanel.tsx` y `AdminMatchmaking.tsx` |
| Datos de la demo | `demoAcceptTimes` en `features/matchmaking/demo.ts` |
| Legales | `web/frontend/src/features/legal/pages/TermsPage.tsx`, `PrivacyPage.tsx`, `lib/meta.ts`, `terms/terminos.html`, `terms/privacidad.html` |
