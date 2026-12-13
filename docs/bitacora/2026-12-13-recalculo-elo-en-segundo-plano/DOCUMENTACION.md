# El recálculo del ELO en segundo plano: documentación

## Qué hace

Algunas acciones necesitan recalcular el ELO de todos desde el primer mix (`elo_recompute_all()`), y eso tarda alrededor de **30 s**. Antes se hacía dentro del pedido de quien hacía la acción. La base corta los pedidos de la web a los 8 s y los del plugin a los 3 s, así que la acción fallaba entera. Por ejemplo, deshacer un "Fijar en" mostraba "El servidor está ocupado" y no se deshacía.

Ahora esas acciones **piden** el recálculo y terminan al instante. Una tarea del VPS (`cmleague-elo.timer`, cada minuto) toma el pedido y recalcula. Lo hace con un rol propio de Postgres (`elo_worker`), que tiene un corte de 10 minutos. Mientras tanto, el ELO no refleja lo que pidió el recálculo (un "Fijar en" deshecho sigue valiendo). En total, el ELO cambia en uno o dos minutos.

```mermaid
sequenceDiagram
  participant U as Admin, jugador o plugin
  participant DB as Base
  participant T as cmleague-elo (cada minuto)
  U->>DB: deshacer ajuste, !claim, mix atrasado…
  DB->>DB: guarda el cambio y elo_recompute_request(motivo)
  DB-->>U: listo (al instante)
  T->>DB: elo_recompute_take() (rol elo_worker)
  alt hay un pedido
    T->>DB: elo_recompute_run(id) → elo_recompute_all()
    DB->>DB: anota cuándo terminó, cuánto tardó y cuántos mixes
  else sin pedidos
    DB-->>T: nada
  end
```

## Quién pide el recálculo

| Función | Cuándo | Motivo que anota |
|---|---|---|
| `elo_remove_adjustment` | Deshacer un "Fijar en", o un ajuste con un cierre o comienzo de temporada (o un "Fijar en" de la misma ficha) después | `deshacer un ajuste` |
| `claim_with_code` (`!claim`) | Sumar un SteamID que ya tenía ELO o ajustes | `vincular un SteamID con ELO` |
| `elo_apply_match` (`elo_apply_match_base` con el port de CS:GO) | Llega un mix jugado antes de un cierre o comienzo de temporada | `mix anterior a un cambio de temporada` |
| `elo_pcw_link` (trigger) | Un mix se vincula a una PCW o se desvincula | `mix vinculado a una PCW` |
| `steam_make_primary` | Cambiar el SteamID principal a uno con ELO propio (jugador o admin) | `cambio de SteamID principal` |
| `elo_set_config(..., true)` | Guardar las reglas y recalcular (solo desde SQL; devuelve `0`) | `reglas del ELO` |

`elo_recompute_all()` no cambia: desde el SQL Editor se puede seguir llamando directo, con `set statement_timeout = 0`.

## Los pedidos

```mermaid
stateDiagram-v2
  [*] --> Pendiente: elo_recompute_request
  Pendiente --> Pendiente: llega otro (se juntan los motivos)
  Pendiente --> Corriendo: elo_recompute_take
  Corriendo --> Hecho: terminó
  Corriendo --> Pendiente: falló (attempts + 1)
  Corriendo --> Pendiente: quedó colgado más de 15 min
  Hecho --> [*]
```

- **Tabla `elo_recompute_requests`:** `id`, `reasons text[]`, `requested_at`, `requested_by` (el usuario, si lo hay), `started_at`, `finished_at`, `duration_ms`, `matches`, `attempts`, `error` y `error_at`. Tiene RLS y nadie la lee directo; el admin la ve por `elo_recompute_status()`.
- **`elo_recompute_request(p_reason)`:** si hay un pedido sin empezar, le suma el motivo; si no, crea uno. No espera nada. Si llega uno mientras otro corre, queda para la vuelta siguiente, porque ese pedido puede no estar incluido.
- **`elo_recompute_take()`:** toma el más viejo sin empezar (o uno empezado hace más de 15 min sin terminar, si la tarea se murió) y lo marca como empezado. Devuelve su `id`, o `null`.
- **`elo_recompute_run(id)`:** llama a `elo_recompute_all()` y anota la duración y la cantidad de mixes. Si falla, guarda el error, suma un intento y deja el pedido pendiente. **Al tercer fallo seguido** avisa a los admins (`admin_elo_recompute_failed`). Un corte por tiempo (los 10 min de `elo_worker`) o una conexión caída no los atrapa el `exception`: el pedido queda empezado, y a los 15 min `elo_recompute_take()` lo vuelve a tomar, lo cuenta como fallo y al tercero también avisa. `finished_at` y `error_at` usan `clock_timestamp()` (la hora real, no la del comienzo de la transacción). Devuelve `{ok, matches, duration_ms}`, `{ok: false, error, attempts}` o `{ok: false, skipped: true}`.
- **`elo_recompute_status()`:** solo para el admin. Devuelve el estado (`idle`, `pending` o `running`), los datos del pedido abierto y los del último terminado.

## El rol `elo_worker` y la tarea del VPS

- `login noinherit`, con permiso de ejecutar solo `elo_recompute_take()` y `elo_recompute_run(bigint)` (que son `security definer`).
- `statement_timeout 10min`, `lock_timeout 2min` e `idle_in_transaction_session_timeout 1min`.
- Se crea fuera del replanteo, como `mm_listener`, con `deploy/supabase/elo_worker.sql`. `restaurar.sh` lo vuelve a crear con la contraseña de `/etc/cmleague/elo.env`, y `permisos.sql` lo deja fuera de los permisos generales.
- **`cmleague-elo.timer`:** cada minuto (`OnCalendar=*:*:00`). Corre `cmleague-elo.service`, que ejecuta `node elo-tick.mjs` con `ELO_WORKER_URL` de `/etc/cmleague/elo.env`. Se conecta directo a Postgres (`127.0.0.1:5432`), no por PostgREST, que corta a los 8 s.
- Sin pedidos no escribe nada. Si recalculó, escribe una línea (`pedido 7: 543 mixes en 25.8 s`). Si falló, escribe el error y sale con código 1, que queda en `journalctl -u cmleague-elo`.

## Lo que se ve en la web

- **Administración › Servidores y ELO**, pestañas Reglas del ELO y Ajustes manuales, muestran un aviso arriba (`RecomputeStatus`):
  - **Recálculo del ELO pedido:** empieza en menos de un minuto. Dice por qué se pidió.
  - **Recalculando el ELO de todos…:** está corriendo.
  - **El recálculo del ELO falló:** el error (los cortes por bloqueo o por tiempo, en castellano) y el intento. Se reintenta cada minuto.
  - Sin pedidos, una línea con el último: cuándo fue, cuántos mixes y cuánto tardó.
  - Mientras hay un pedido, se vuelve a pedir el estado cada 15 s (`GET /api/v1/admin/elo/recompute`).
- **Deshacer un ajuste:** el diálogo explica que el recálculo corre en segundo plano. Si quedó un pedido, el aviso dice "Ajuste deshecho. El ELO de todos se recalcula en uno o dos minutos".
- **Hacer principal un SteamID:**
  - Desde Administración › Jugadores, si quedó un pedido, dice "El ELO se junta en uno o dos minutos".
  - En el perfil del jugador, el aviso suma "Si esa cuenta tenía ELO propio, se junta con el tuyo en uno o dos minutos". El jugador no puede ver el estado.
- **`!claim`:** si el SteamID ya tenía ELO, el servidor responde "Listo: sumamos este SteamID a tu ficha. Tu ELO se junta en uno o dos minutos".
- **Campana de los admins:** "El recálculo del ELO falló tres veces", con el error y un link a Reglas del ELO.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Vincular con `!claim` un SteamID que ya tenía partidas, o hacerlo principal, ya no falla. El ELO se junta en uno o dos minutos | [`jugador/vincular-steamid.md`](../../manual/jugador/vincular-steamid.md) |
| Admin | Deshacer un "Fijar en" funciona y responde al instante. El estado del recálculo se ve en Servidores y ELO, y llega un aviso si falla tres veces | [`admin/elo-y-mixes.md`](../../manual/admin/elo-y-mixes.md) |
| Capitán, organizador, moderador, streamer y dueño de un servidor externo | Nada | — |

## Términos y privacidad

Sin cambios. Solo se guarda cuándo se pidió el recálculo y quién lo pidió, y eso lo ve solo el admin. No hay datos nuevos de los jugadores ni servicios externos.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Replanteo y su inversa | `supabase/replanteo/187_recalculo_elo_en_segundo_plano.sql`, `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/187_recalculo_elo_en_segundo_plano.sql` |
| Prueba SQL | `pruebas/prueba_recalculo_en_segundo_plano.sql` |
| Rol `elo_worker` | `deploy/supabase/elo_worker.sql`, `deploy/supabase/restaurar.sh` (paso 2b), `deploy/supabase/permisos.sql` |
| La tarea | `web/backend/src/jobs/elo-recompute.ts`, `web/backend/scripts/elo-tick.mts` (`pnpm elo:tick`), `scripts/build.mjs` |
| Unidades del VPS | `deploy/vps/cmleague-elo.service`, `cmleague-elo.timer`, `elo.env.example`, `preparar.sh`, `desplegar.sh` |
| API | `GET /api/v1/admin/elo/recompute` en `web/backend/src/routes/elo.ts` y `EloRecomputeStatus` en `src/schemas/elo.ts` |
| Web | `features/admin/servers/components/RecomputeStatus.tsx`, `AdjustmentsTab.tsx`, `pages/AdminServersPage.tsx`, `api/queries.ts` (`recomputeOptions`); `admin/players/components/FichasTab.tsx`; `profile/pages/LinkSection.tsx`; `shell/notifications/lib/model.ts` |
| Manual | `docs/manual/admin/elo-y-mixes.md`, `docs/manual/jugador/vincular-steamid.md` |
