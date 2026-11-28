# Anticheat obligatorio solo para las cuentas en riesgo: guía de implementación

## Estado

Desplegado el 2026-11-28 (22:38 a 22:42 UTC): base `163`, API y web `d6d301f5699e`. Queda en **Todos**, como estaba (Daniel, 2026-11-28). Los servidores no cambian.

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/163_anticheat_por_riesgo.sql` | Nueva: configuración, listas, la regla, la cola, el Bridge y el panel |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/163_anticheat_por_riesgo.sql` | Nueva: la inversa, con `mm_block_reason`, `mm_my_live` y `ac_bridge_player` copiadas de producción antes de la `163` |
| `supabase/replanteo/README.md` | La fila de la `163` |
| `pruebas/prueba_163.sql`, `pruebas/probar_163.sh` | La prueba: la `163` y 32 casos en una transacción con `rollback` |
| `web/backend/src/routes/anticheat-staff.ts` | Las 8 rutas de `/api/v1/admin/anticheat/required` |
| `web/backend/src/db/types.ts` | Las 8 funciones del panel |
| `web/frontend/src/features/anticheat/queries.ts` | Tipos, consultas y mutaciones |
| `web/frontend/src/features/admin/anticheat/RequiredTab.tsx` | Nueva: la pestaña, el diálogo **Agregar cuenta** y la sección de la ficha |
| `web/frontend/src/features/admin/anticheat/RequiredTab.test.tsx` | Nueva: 5 pruebas |
| `web/frontend/src/features/admin/anticheat/AdminAnticheatPage.tsx` | La pestaña, primera y de entrada |
| `web/frontend/src/features/admin/players/components/FichasTab.tsx` | La sección **Anticheat** en la ficha con cuenta |
| `web/frontend/src/features/matchmaking/admin/GeneralForm.tsx` | La casilla pasa a "Anticheat: obligatorio" con **Cambiar**; el formulario ya no manda `require_anticheat` |
| `web/frontend/src/features/matchmaking/PlayPage.tsx`, `types.ts`, `demo.ts` | `anticheat.matches_left` y el aviso con las partidas que faltan |
| `web/frontend/src/features/legal/pages/TermsPage.tsx`, `PrivacyPage.tsx`, `terms/terminos.html`, `terms/privacidad.html` | Ver "Términos y privacidad" en la documentación |
| `docs/manual/jugador/anticheat.md`, `admin/anticheat.md`, `admin/matchmaking.md` | El manual |

## Despliegue (hecho el 2026-11-28)

Desde el worktree `v34frag-acriesgo` (rama `feat/anticheat-por-riesgo`, desde `origin/main` en `1b1d98cf`), porque `main` local tenía cambios sin commit de otra sesión (KACR, replanteo `162`).

1. Una sala del matchmaking se estaba conectando. La `163` no reinicia nada y, con **Todos**, la cola y el Bridge responden lo mismo que antes, así que se siguió.
2. Respaldo: `sudo cmleague-respaldar` → `20261128T223758Z` (en el VPS y en `cmleague-respaldos` de R2).
3. Base, como `supabase_admin` (igual que la `160`: `ac_bridge_player` es de `supabase_admin` y `mm_block_reason` y `mm_my_live` de `postgres`):

   ```bash
   ssh ubuntu@$VPS_HOST "sudo docker exec -i -e PGOPTIONS='-c lock_timeout=5s' supabase-db psql -X -q -v ON_ERROR_STOP=1 -U supabase_admin -d postgres" \
     < supabase/replanteo/163_anticheat_por_riesgo.sql
   ```

   Quedó `require_scope = all`, `risk_min_matches = 10`, `risk_ip_enabled = true`, `risk_ip_days = 30` y `require_anticheat = true`.
4. API (por el manual y las rutas): `VPS_HOST=… deploy/vps/desplegar.sh api` → `d6d301f5699e`, con `/api/health` bien.
5. Web: `VPS_HOST=… deploy/vps/desplegar.sh web` → `d6d301f5699e`.
6. Comprobado después:
   - `GET /api/v1/admin/anticheat/required` sin sesión da 401, y `/admin/anticheat` da 200.
   - El Bridge siguió renovando la sesión abierta después de la migración (último contacto a las 22:43:25).
   - Sin errores en `cmleague-api`, y `/api/v1/mm/state/live` responde 200.

No se tocó ningún servidor de juego: el Bridge 1.4.1 no cambia.

## Pruebas

### Base, contra producción, con `rollback`

`pruebas/probar_163.sh vps` arma `begin`, la `163` sin su `begin`/`commit`, `prueba_163.sql` y `rollback`. Usa dos cuentas reales sin agente (una con 1 partida y una con 110), un admin real y un servidor de prueba que solo existe en la transacción (token `prueba-163`, toma salas). Después se comprobó que en producción no había quedado nada (ni la columna, ni la tabla, ni el servidor).

**32 de 32**:

- **Todos:** el veterano sin agente es expulsado y la cola le pide vincularlo. El resumen da 159 de 159.
- **Solo en riesgo:**
  - El veterano juega sin el agente (`allow`, `linked: true`) y la cola lo deja entrar.
  - La cuenta nueva es expulsada, y la cola le dice "Te faltan 9 partidas…".
  - Las partidas en 0 apagan el motivo.
- **Las listas:**
  - **Nunca se le pide** deja jugar, también con **Todos**.
  - Una lista vencida no cuenta.
  - **Siempre se le pide** expulsa al veterano, sin decir el motivo.
- **Nadie:** el servidor no protege y la cola deja entrar.
- **`mm_my_live`:** da `required` y `matches_left` de cada uno.
- **Panel:**
  - El estado, la vista previa, la lista paginada, agregar y mover entre las listas, la ficha, quitar y buscar.
  - Guardar **Nadie** apaga "Anticheat obligatorio" y guardar **Todos** lo prende.
  - Todo queda registrado.
  - Un jugador recibe `42501`.

Tres casos fallaron la primera vez por la prueba, no por la migración: el cambio y su comprobación iban en la misma sentencia, que no ve sus propios cambios. Se separaron.

### Conteos para elegir N y D (producción, solo lectura)

159 cuentas activas en los últimos 30 días, de 252. 15 con el agente vinculado.

| Menos de N partidas | 1 | 3 | 5 | **10** | 15 | 20 | 30 | 50 |
|---|---|---|---|---|---|---|---|---|
| Cuentas activas | 22 | 46 | 59 | **80** | 89 | 99 | 110 | 127 |

Comparten IP exacta con una de las 13 fichas con un baneo activo (39 IPs): 1 cuenta, con D de 7 a 90 días. Con las 3 excepciones a baneos por IP, son 3.

La copia local de producción es del 2026-11-20 y no tiene `account_ips` (`149`) ni el anticheat: no servía para contar ni para probar. Por eso se contó y se probó en producción, con `rollback`.

### API y web

- **API:** `tsc --noEmit`, y las pruebas unitarias que corre `desplegar.sh api`. No hay pruebas unitarias de rutas de admin: se prueban en integración contra la base local, que está desactualizada (ver arriba).
- **Web:** `pnpm typecheck` y `eslint` de lo tocado.
  - `vitest` de `features/admin/anticheat`, `features/matchmaking`, `features/admin/players` y `features/legal`: 136 pruebas, 5 nuevas (la frase, el estado, la vista previa con la confirmación, y que apagar las cuentas nuevas manda 0).
  - Las pruebas completas, en `desplegar.sh web`.
- **No se probó en el navegador con una cuenta admin real.**

## En qué se apartó del plan

- **El número:** el plan decía `162`, pero la `162` es de los bloqueos de KACR (otra sesión, sin desplegar). Esta es la `163` y no depende de la `162`.
- **Matchmaking:** muestra "Anticheat: obligatorio" o "no obligatorio" con **Cambiar**, en lugar de la frase completa con los números. Así no hace falta otra consulta, y la demo de Matchmaking sigue funcionando sin la API.
- **La lista de cuentas ordena con un menú** (nick, menos partidas, última actividad), no con las cabeceras de la tabla.
- **El vencimiento:** se elige entre sin vencimiento, 7, 30 o 90 días, no una fecha libre.
- **El motivo de la IP:** quedó definido así: la cuenta usó la IP en los últimos D días; del lado del baneado cuentan todas sus IPs guardadas. Es para no perder a quien vuelve meses después de su baneo. Las excepciones a baneos por IP cuentan aparte (`ip_exception`).
- **El Bridge** responde `linked: true` a quien no lo necesita, para que no lo expulse si la base deja de responder en un mix. No estaba en el plan; se vio al leer el Bridge.
- **Ramas:** no se llevó a `feat/frontend-fase-1` ni a `feat/mm-claim-en-sala`, que no tienen el anticheat (`156` a `161`).

## Cómo revertir

1. Base: la inversa como `supabase_admin`. Deja la cola y el Bridge como antes y borra las listas y la configuración. "Anticheat obligatorio" queda como esté.

   ```bash
   ssh ubuntu@$VPS_HOST "sudo docker exec -i supabase-db psql -X -q -v ON_ERROR_STOP=1 -U supabase_admin -d postgres" \
     < docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/163_anticheat_por_riesgo.sql
   ```

2. API y web: volver a `5c427d52b728` (API) y `6acc34f9fdb3` (web), que siguen en `releases/` del VPS, o revertir el commit y desplegar. Sin la base, la pestaña nueva da error, pero el resto funciona.
3. Para dejar de exigirlo sin revertir, basta con elegir **Nadie** en la pestaña.
