# Habilitar y deshabilitar juegos desde Administración: documentación

## Qué hace

Un admin habilita o deshabilita cada juego en Administración › Servidores y ELO › **Juegos**. Por ahora son dos: **CS:S v34**, que siempre queda habilitado, y **CS:GO**. Mientras un juego está deshabilitado:

- **Selector de arriba:** sale apagado, con la marca "Deshabilitado". Quien lo tenía elegido ve CS:S v34. Su elección queda guardada en el navegador, así que cuando el juego se habilita vuelve sola. Un admin lo puede seguir eligiendo, para preparar servidores, modos y matchmaking antes de abrirlo.
- **Matchmaking:** la base rechaza `mm_join` en sus modos. Al deshabilitarlo, se saca de la cola a quien buscaba partida en ese juego. Las salas y las partidas en curso no se tocan.
- **Tienda:** la base rechaza comprar, poner o sacar (también `!knife` y `!ws` en el juego), ajustar (nombre, StatTrak y stickers), guardar presets y usarlos. La pestaña CS:GO de la Tienda y del Inventario sale apagada, también para un admin. Lo comprado se conserva.
- **Servidores de juego:** no se tocan. Siguen leyendo lo puesto con `csstv_loadout`.

**Avisos.** Al cambiar el estado, la base avisa a todas las cuentas, también al admin que lo cambió: `game_enabled` ("Ya se puede jugar CS:GO", lleva a Jugar) o `game_disabled` ("Se deshabilitó CS:GO por ahora"). Salen en la campana y, mientras no se leen, en **Pendientes** de Para ti, como cualquier aviso sin leer. Sale **uno de cada tipo por juego y por día** (hora de Argentina): habilitar y deshabilitar diez veces en un día manda un aviso de cada tipo. Son de la categoría **Novedades**, pero vienen encendidos aunque Novedades venga apagada por defecto. Quien apagó Novedades a mano no los recibe.

```mermaid
flowchart TD
  A[Admin toca el interruptor] --> C{Confirmación}
  C -->|Habilitar o Deshabilitar| F[admin_set_game_enabled]
  F --> V{¿v34 y deshabilitar?}
  V -->|sí| E[Error: CS:S v34 siempre queda habilitado]
  V -->|no| G{¿Cambia algo?}
  G -->|no| R[Devuelve el estado, sin aviso]
  G -->|sí| U[games.enabled + quién y cuándo]
  U --> Q{¿Deshabilita?}
  Q -->|sí| D[Saca de la cola a quien buscaba en ese juego]
  Q -->|no| N
  D --> N{¿Ya hay aviso de ese tipo hoy en game_status_notices?}
  N -->|no| S[notify a todas las cuentas]
  N -->|sí| X[Sin aviso: notified = false]
```

## Base (replanteo `189`)

| Qué | Detalle |
|---|---|
| `games.enabled`, `enabled_changed_at`, `enabled_changed_by` | El estado y el último cambio. Check `games_v34_siempre`: v34 no se puede deshabilitar |
| `game_enabled(code)` | Si se puede jugar. Un código que no existe da `false`. Público |
| `game_status_notices (game, kind, day)` | Los avisos que ya salieron, por día. Clave primaria las tres columnas: el `insert … on conflict do nothing` decide si se avisa. Sin acceso para anon ni authenticated |
| `admin_set_game_enabled(p_game, p_enabled)` | Solo admin (`42501`). Juego inexistente: `P0002` (404). v34: `P0001` (400). Si no cambia, devuelve el estado sin aviso. Devuelve `{code, name, enabled, changed_at, notified}` |
| `notification_category` | `game_enabled` y `game_disabled` son `news` |
| `notification_wants` | Encendidos por defecto, aunque `news` venga apagada |
| `mm_join`, `shop_buy`, `loadout_set`, `item_mods_target`, `csgo_preset_save`, `csgo_preset_apply` | "CS:GO está deshabilitado por ahora" (los de la tienda, con el nombre del juego) |

Las funciones que cambian se respaldan en `replanteo189_respaldo`, para la inversa. La inversa deja todo como en el 188: los juegos vuelven a estar todos habilitados. Los avisos ya enviados quedan en la campana de cada cuenta.

## API

| Ruta | Qué hace |
|---|---|
| `GET /api/v1/games` | Público. Los juegos con `enabled` y `changed_at`. Filtro `enabled`, `page` y `per` (hasta 50), orden del menú (`sort`, `code`) |
| `PUT /api/v1/admin/games/{code}` | Solo admin (`requireUser` y `requireAdmin`). Cuerpo `{ enabled }`. Responde `GameChanged` (`notified` dice si se avisó) |

## Web

- `features/shell/api/games.ts`: `gamesOptions` (1 minuto, se vuelve a pedir al volver a la pestaña), `useGameEnabled`, `useGameGuard` y `useSetGameEnabled`.
- `features/shell/lib/game.ts`: `setBlockedGames` e `isBlocked`. `read()` (y por lo tanto `useGame` y `currentGame`) da v34 si el elegido está bloqueado, y `setGame` no elige un juego bloqueado. Por eso un aviso de un juego deshabilitado no cambia la web.
- `Topbar.tsx`: el selector apaga los deshabilitados (salvo a un admin) y les pone "Deshabilitado". `useGameGuard` corre ahí. Cuando el juego cambia solo, vuelve a pedir lo de la cola, igual que al elegirlo a mano.
- `ShopPage.tsx`: la pestaña CS:GO, apagada y con "Deshabilitado".
- `features/admin/servers/components/GamesTab.tsx`: la pestaña **Juegos**, con interruptor, `InfoTip`, confirmación y aviso de si se notificó. Muestra solo los juegos del menú (CSSO todavía no tiene web).
- `notifications/lib/model.ts`: los textos de `game_enabled` y `game_disabled`. `NotificationPrefsCard.tsx`: la descripción de Novedades.

## Qué cambia para cada rol

| Rol | Qué cambia |
|---|---|
| Admin | Nueva pestaña Servidores y ELO › **Juegos**. Puede elegir arriba un juego deshabilitado (marcado "Deshabilitado"); su tienda y su cola igual lo rechazan |
| Jugador (y capitán) | Con CS:GO deshabilitado, no lo puede elegir arriba, ni buscar partida en CS:GO ni usar su tienda. Recibe los avisos de habilitado y deshabilitado en la campana y en Pendientes |
| Moderador, soporte, organizador y streamer | Lo mismo que el jugador. No ven la pestaña Juegos: Servidores y ELO es solo del admin |

Páginas del manual actualizadas: `admin/servidores.md` (nueva sección "Habilitar o deshabilitar un juego"), `jugador/jugar-en-csgo.md`, `jugador/para-ti.md` y `jugador/notificaciones.md`.

## Términos y privacidad

- **Términos** (`TermsPage.tsx` y `terms/terminos.html`): un admin puede deshabilitar CS:GO por un tiempo. Mientras tanto no hay cola ni tienda de CS:GO. Lo comprado se conserva y no hay devolución por eso. Las partidas en curso siguen, y se avisa en la campana. La fecha ya era la del 14 de diciembre, por el 188.
- **Privacidad:** sin cambios. No se guarda nada nuevo de los jugadores: el aviso es una notificación más, y `enabled_changed_by` es del admin que hizo el cambio.

## Dónde está cada cosa

| Archivo | Qué es |
|---|---|
| `csgo_port/supabase/189_juegos_habilitables.sql` y `reversas/189_juegos_habilitables.sql` | El replanteo y su inversa |
| `csgo_port/web/juegos_habilitables.patch` | API, web, manual y términos (va después de `inventario_en_perfil.patch`) |
| `pruebas/prueba_189.sql` y `salida_prueba_189.txt` | La prueba de la base y su salida |
