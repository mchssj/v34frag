# Aceptar la partida a mano: guía de implementación

## Estado

Implementado y probado el 2026-11-29 en la rama `feat/aceptar-a-mano` (worktree `E:\Css V34 Web\v34frag-aceptar`, desde `main` `44e7ad54`), **sin commit ni despliegue**. El replanteo `169` se probó sobre la copia local con `rollback`.

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/169_mm_aceptar_a_mano.sql` | Nuevo: `accept_ms` y `accept_too_fast`, el relleno de la historia, `mm_accept()` con el tiempo mínimo y `mm_admin_accept_times(días)` |
| `supabase/replanteo/README.md` | Fila de la `169` |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/169_mm_aceptar_a_mano.sql` | Nuevo: la inversa |
| `web/backend/src/routes/admin-mm-accepts.ts` | Nuevo: `GET /api/v1/admin/mm/accept-times` |
| `web/backend/src/schemas/admin.ts` | `AcceptTime`, `AcceptTimeQuery` y `AcceptTimeList` |
| `web/backend/src/app.ts` | Monta la ruta |
| `web/backend/test/unit/mm-accept-times.test.ts` | Nuevo |
| `web/frontend/src/features/matchmaking/humanClick.ts` y `.test.ts` | Nuevos: `onlyHuman` |
| `web/frontend/src/features/matchmaking/AcceptDialog.tsx` | **Aceptar** con `onlyHuman` |
| `web/frontend/src/features/home/components/PendingCard.tsx` | **Aceptar** de la tarjeta de pendientes con `onlyHuman` |
| `web/frontend/src/test/setup.ts` | Reemplaza `onlyHuman` en las pruebas |
| `web/frontend/src/features/matchmaking/admin/AcceptTimesPanel.tsx` | Nuevo: la pestaña **Aceptaciones** |
| `web/frontend/src/features/matchmaking/admin/AdminMatchmaking.tsx` y `.test.tsx` | La pestaña y su prueba |
| `web/frontend/src/features/matchmaking/types.ts`, `source.ts`, `queries.ts` y `demo.ts` | `MmAcceptTime`, `adminAcceptTimes`, `adminAcceptTimesOptions` y los datos de la demo |
| `web/frontend/src/api/schema.d.ts` | Regenerado (solo suma la ruta nueva) |
| `web/frontend/src/features/legal/pages/TermsPage.tsx`, `PrivacyPage.tsx` y `lib/meta.ts` | Legales y la fecha. Prettier también reacomodó un párrafo ya existente de `PrivacyPage.tsx` (el de las capturas del anticheat), sin cambiar el texto |
| `terms/terminos.html` y `terms/privacidad.html` | Lo mismo que la web |
| `docs/manual/jugador/buscar-partida.md` y `docs/manual/admin/matchmaking.md` | "Acepta tú" y la sección "Aceptaciones" |

## Despliegue (pendiente)

1. **Commits**, cuando Daniel lo pida:
   - `main`: todo (merge de `feat/aceptar-a-mano`).
   - `feat/frontend-fase-1`: todo. Antes, revisar que `AcceptDialog`, `PendingCard`, `AdminMatchmaking` y `app.ts` estén como en `main`, porque esa rama no tiene el freno de VPN (`vpnLogged`) ni los bloqueos de KACR.
   - `feat/mm-claim-en-sala`: solo `supabase/replanteo/169_mm_aceptar_a_mano.sql`, su fila del README y la inversa (no lleva la web ni la API). En las dos ramas del matchmaking va después de la `155`: el replanteo solo necesita la `64`, la `75` y la `89`.
2. **Base**, sin una sala en `accepting` (el `alter table` toma un candado sobre `mm_lobby_players` un instante). Respaldo y la prueba contra producción con `rollback`, como `supabase_admin`:
   ```bash
   { echo '\set ON_ERROR_STOP 1'; echo 'begin;'; grep -vE '^(begin|commit);' supabase/replanteo/169_mm_aceptar_a_mano.sql;
     cat docs/bitacora/2026-11-29-aceptar-a-mano/pruebas/prueba_169.sql; } | psql …
   ```
   Tiene que terminar con `NOTICE:  prueba_169: todo bien`. Después, `169_mm_aceptar_a_mano.sql` de verdad, con `lock_timeout=5s`. Es compatible con la API y la web desplegadas: `mm_accept()` no cambia de firma.
3. **API y web**: `deploy/vps/desplegar.sh api` y `web`. Sin salas en curso, como siempre.
4. Probar en producción (ver "Pruebas pendientes").
5. Publicar el changelog 2.9.88 (`CHANGELOG_DISCORD.txt`).

Los servidores de juego no cambian.

## Pruebas

### Base (`pruebas/prueba_169.sql`, sobre la copia local, con `rollback`)

Pasa:

- La historia deja afuera al VIP automático y a los reemplazos.
- A los 300 ms no acepta, no da error y anota el intento (dos intentos, dos anotados).
- A los 2,5 s acepta y guarda 2.500 ms, sin arrancar el veto mientras falta el otro.
- Volver a tocar no cambia ni el tiempo ni los intentos.
- Un usuario común no ve la lista (`42501`).
- El admin ve al jugador con la señal `muy_rapido` y con su aceptación. El que no aceptó no suma, y el período filtra.

Con los datos de la copia, la lista da 128 jugadores en 90 días y ninguno con señales. La inversa, aplicada después en la misma transacción, deja `mm_accept()` igual que antes (mismo md5) y sin las columnas ni la función. La copia quedó igual.

### API

`mm-accept-times.test.ts` (4 pruebas): un moderador recibe 403; por defecto, 30 días y orden por mediana ascendente; los filtros (`signals`, `q`, `days`) y el orden llegan a PostgREST; y `days=45` da 400. Todas las de la API: 57 archivos y 759 pruebas, bien. `pnpm typecheck` bien.

### Web

- `humanClick.test.ts`: con `isTrusted` acepta; sin él, no, y tampoco con un `button.click()` ni un `dispatchEvent` reales.
- `AdminMatchmaking.test.tsx`: la pestaña con la demo, las señales, **Solo con señales** y dar vuelta el orden.
- Las de matchmaking e inicio (134), que hacen clic en **Aceptar**, pasan con el reemplazo de `setup.ts`.
- `tsc -b`, ESLint y Prettier, bien.
- Todas las de la web: 155 archivos y 930 pruebas, bien. Una corrida anterior dio 1 falla de 930 mientras corría otra tanda de pruebas a la vez en la misma PC; sola, pasa todo (probablemente un tiempo de espera vencido por la carga).

### Pruebas pendientes

- **En el navegador**, con una cuenta real: que aceptar con el mouse, con Enter y desde la tarjeta del inicio siga andando, y que `document.querySelector(...).click()` desde la consola no acepte.
- La pestaña **Aceptaciones** con una cuenta admin real.

## En qué se apartó del plan

Ninguno.

## Cómo revertir

1. **Base:** `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/169_mm_aceptar_a_mano.sql`. Vuelve `mm_accept()` a la de la `64` y borra las columnas: se pierden los tiempos guardados. Antes, desplegar la API sin la ruta nueva, o la pestaña **Aceptaciones** da error.
2. **API y web:** `git revert` del merge y `desplegar.sh api` y `web`.
