# Anticheat obligatorio solo para las cuentas en riesgo: documentación

## Qué hace

El anticheat estaba prendido para todos ("Anticheat obligatorio" del matchmaking), y los jugadores no confían en un programa que mira procesos y toma capturas. Ahora el staff elige **a quién** se le exige, con una sola pregunta en Administración › Anticheat › **Quién lo necesita**: **Nadie**, **Todos** o **Solo las cuentas en riesgo**.

Con **Solo las cuentas en riesgo**, lo necesitan las cuentas nuevas (menos de N partidas), las que comparten IP con una ficha baneada y las que el staff pone en **Siempre se le pide**. La lista **Nunca se le pide** saca a una cuenta aunque cumpla algún motivo, también con **Todos**. La cola y los servidores aplican la misma regla. Lo que expulsa siempre (`AC-3`, `AC-4` y `AC-5`) no cambia para nadie.

Arriba de la pestaña, una frase dice si el anticheat es obligatorio y para quiénes, con los números de ahora (Daniel, 2026-11-28: "lo único que necesito es que sea fácil de entender si el anticheat es obligatorio o no y para quiénes lo es"). Al cambiar algo, una vista previa da los números nuevos antes de guardar.

Se desplegó en **Todos**, como estaba (Daniel, 2026-11-28).

```mermaid
flowchart TD
  A[Jugador entra a la cola o al servidor] --> B{¿A quién se le exige?}
  B -- Nadie --> L[Juega sin el anticheat]
  B -- Todos o en riesgo --> D{¿El SteamID tiene cuenta?}
  D -- No --> R[Lo necesita]
  D -- Sí --> E{¿En Siempre<br/>se le pide?}
  E -- Sí --> R
  E -- No --> F{¿En Nunca<br/>se le pide?}
  F -- Sí --> L
  F -- No --> C{¿Todos?}
  C -- Sí --> R
  C -- No, en riesgo --> G{¿Menos de N partidas<br/>o IP de un baneado?}
  G -- Sí --> R
  G -- No --> L
  R --> H[Sin el agente: no entra a la cola<br/>y el servidor lo expulsa]
  L --> I[Juega sin el agente.<br/>AC-3, AC-4 y AC-5 expulsan igual]
```

## Las opciones

| Opción | En la base | Qué hace |
|---|---|---|
| **Nadie** | `mm_config.require_anticheat = false` | Se juega sin el anticheat. Es "Anticheat obligatorio" apagado: la cola no lo pide y los servidores que toman salas quedan en **No lo exige** |
| **Todos** | `require_anticheat = true`, `ac_config.require_scope = 'all'` | Lo necesitan todos menos los de **Nunca se le pide**. Es lo de antes, y la opción de entrada |
| **Solo las cuentas en riesgo** | `require_anticheat = true`, `require_scope = 'risk'` | Lo necesitan las cuentas con algún motivo (abajo) y las de **Siempre se le pide** |

"Anticheat obligatorio" sigue siendo el interruptor general de la cola y de los servidores que toman salas (Daniel, 2026-11-27). Ahora se maneja desde la pestaña: Administración › Matchmaking › General muestra si está prendido, con **Cambiar**, y su formulario ya no manda `require_anticheat` (`mm_set_config` conserva el valor).

Un servidor que no toma salas y está en **Siempre** (Anticheat › Servidores) también usa la regla de la cuenta.

## Los motivos de "Solo las cuentas en riesgo"

| Motivo | Valor en `reasons` | Regla | Ajuste |
|---|---|---|---|
| Cuenta nueva | `few_matches` | La ficha de la cuenta tiene menos de N partidas (`player_overview.maps`, las mismas que `min_mixes`, de todos sus SteamID). Sin ficha: 0 | `ac_config.risk_min_matches`, de 0 a 500 (10 por defecto). 0 lo apaga |
| Comparte IP con un baneado | `banned_ip` | En los últimos D días usó una IP **exacta** que también usó otra ficha o cuenta con un baneo activo. De su lado cuentan `account_ips` (la web), `player_ips` de sus SteamID (los servidores) y `ac_devices.last_ip` (el agente). Del lado del baneado, todas las IPs guardadas | `risk_ip_enabled` (prendido por defecto) y `risk_ip_days`, de 1 a 90 (30 por defecto) |
| Excepción a un baneo por IP | `ip_exception` | Tiene una excepción (`ban_ip_exceptions`) a un baneo por IP que sigue activo: entra desde una IP baneada | El mismo interruptor del motivo anterior |

Con **Todos**, el motivo es `all`. Una cuenta de **Siempre se le pide** suma `manual`.

Un SteamID sin cuenta (`no_profile` en el Bridge) lo necesita siempre: no hay contra qué calcular. Sigue con los 90 segundos para el `!claim`.

## Las listas

`ac_required_overrides`: una fila por cuenta (`user_id`), así que una cuenta está en una lista o en la otra.

| Columna | Qué es |
|---|---|
| `kind` | `require` (Siempre se le pide) o `exempt` (Nunca se le pide) |
| `note` | Por qué, hasta 300 caracteres. La ve solo el staff |
| `expires_at` | Hasta cuándo. `null`: sin vencimiento. Vencida, deja de contar sola |
| `created_by`, `created_at` | Quién la agregó y cuándo |

**Nunca se le pide** no salva de lo que expulsa siempre: una PC baneada (`AC-5`), un agente modificado o viejo (`AC-4`) y otro `hl2.exe` (`AC-3`).

## Qué hacen la cola y los servidores

- **Cola** (`mm_block_reason`): pide el agente solo si la cuenta lo necesita. Si el único motivo son las partidas, dice cuántas faltan ("Te faltan 9 partidas para jugar sin el anticheat: hasta entonces, vincúlalo para jugar"). Si no, "Para jugar tienes que vincular el anticheat", sin el motivo. "Tu anticheat no está activo" no cambia.
- **Estado de la cola** (`mm_my_live`): `anticheat.required` es el de la cuenta, y suma `matches_left` cuando el único motivo son las partidas. Jugar muestra el aviso solo a quien lo necesita, con las partidas que le faltan.
- **Bridge** (`ac_bridge_player`): sin cambios en el plugin. A quien no lo necesita no lo expulsa por `no_agent`, `agent_stale`, `ip_mismatch`, `game_not_seen` ni `eac_on`, y le responde `linked: true`. Así, si la base deja de responder en un mix, el Bridge no lo saca por "sin verificación reciente". Si abre el agente igual, su sesión se abre como la de cualquiera. La respuesta suma `required`.

Al jugador no se le dice por qué lo necesita, salvo las partidas que le faltan (regla de Kyan del 2026-11-27: no revelar qué se detecta).

## Los números

`ac_required_summary(who, min, ip, days, active_days)` cuenta sobre las **cuentas activas** en los últimos 30 días: con actividad en la web (`account_ips`), en los servidores (`player_ips` de sus SteamID) o con el agente (`ac_devices`). Hay muchas cuentas viejas sin partidas que llenarían el motivo de las partidas sin ser un riesgo.

| Campo | Qué es |
|---|---|
| `active` | Cuentas activas |
| `required` | Cuántas lo necesitan |
| `linked` | Cuántas de esas tienen el agente vinculado |
| `few_matches`, `banned_ip`, `manual` | Por motivo (`banned_ip` incluye `ip_exception`) |
| `require_list`, `exempt_list` | Cuentas en cada lista, activas o no |

En producción, el 2026-11-28, había 159 cuentas activas de 252. 15 tenían el agente vinculado. Con N = 10, 80 cuentas activas tienen menos de 10 partidas, y 3 comparten IP con un baneado o tienen una excepción.

## Funciones de la base (replanteo `163_anticheat_por_riesgo.sql`)

Internas, sin permiso para `anon` ni `authenticated`:

| Función | Qué hace |
|---|---|
| `ac_required_core(user)` | La regla de la cuenta con lo guardado: `required`, `reasons`, `list`, `matches` y `matches_left`. No mira "Anticheat obligatorio" |
| `ac_required_eval(user, scope, min, ip, days)` | Lo mismo con otros valores (vista previa) |
| `ac_user_matches`, `ac_user_recent_ips`, `ac_user_shares_banned_ip`, `ac_user_ip_exception` | Las piezas de los motivos |
| `ac_active_accounts(days)` | Las cuentas y su última actividad |
| `ac_required_summary(...)` | Los números |
| `ac_try_inet(text)` | `ac_devices.last_ip` es texto: lo convierte o da `null` |

Del panel, solo admins (`ac_can_review`). Las que cambian algo quedan en `ac_admin_actions` (`required_scope`, `required_list` y `required_list_remove`):

| Función | Ruta de la API |
|---|---|
| `ac_admin_required_get()` | `GET /api/v1/admin/anticheat/required` |
| `ac_admin_required_preview(who, min, ip, days)` | `GET /api/v1/admin/anticheat/required/preview` |
| `ac_admin_set_required(who, min, ip, days)` | `PUT /api/v1/admin/anticheat/required` |
| `ac_admin_required_accounts(q, reason, list, linked, active_days, sort, order, limit, offset)` | `GET /api/v1/admin/anticheat/required/accounts`: pagina, filtra y ordena en la base |
| `ac_admin_required_search(q)` | `GET /api/v1/admin/anticheat/required/search` (nick, correo o SteamID, hasta 10) |
| `ac_admin_required_set(user, kind, note, expires)` | `PUT /api/v1/admin/anticheat/required/accounts/{userId}` |
| `ac_admin_required_remove(user)` | `DELETE /api/v1/admin/anticheat/required/accounts/{userId}` |
| `ac_admin_required_player(player)` | `GET /api/v1/admin/anticheat/required/players/{playerId}` (la ficha) |

## Pantallas

- **Administración › Anticheat › Quién lo necesita**, la primera pestaña (`RequiredTab.tsx`): la frase de estado, el selector, los dos motivos con su interruptor y su número, la barra **Con estos cambios** con la vista previa (pide confirmación si cambia la opción o si el número se mueve 20 o más), las dos listas con **Agregar cuenta** y **Quitar**, y la tabla de cuentas que lo necesitan, con filtros, orden y **Nunca se le pide** en cada fila.
- **Administración › Jugadores**, en la ficha con cuenta: la sección **Anticheat** (`PlayerRequired`), con si la necesita, por qué y los botones de las listas.
- **Administración › Matchmaking › General**: si es obligatorio, con **Cambiar**, en lugar de la casilla.
- **Jugar**: el aviso del anticheat solo para quien lo necesita, con las partidas que le faltan.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Si es solo para algunas cuentas, lo necesita cuando su cuenta es nueva (Jugar dice cuántas partidas le faltan) o cuando el staff lo decide. Si no lo necesita, juega sin él | [`jugador/anticheat.md`](../../manual/jugador/anticheat.md) |
| Admin | La pestaña **Quién lo necesita**: las tres opciones, los motivos, las listas y la frase de estado. La sección **Anticheat** de la ficha. En Matchmaking, la casilla pasa a **Cambiar** | [`admin/anticheat.md`](../../manual/admin/anticheat.md), [`admin/matchmaking.md`](../../manual/admin/matchmaking.md) |
| Capitán, organizador, soporte, moderador, streamer y dueño de un servidor externo | Nada | — |

No hay comandos nuevos en el servidor.

## Términos y privacidad

- **`/terminos`** (`TermsPage.tsx` y `terms/terminos.html`, sección 6): la liga puede exigir la aplicación a todos o solo a algunas cuentas (las que tienen pocas partidas, las relacionadas con una cuenta sancionada, por ejemplo porque comparten conexión, y las que decida el staff), y Jugar te dice si tu cuenta la necesita.
- **`/privacidad`** (`PrivacyPage.tsx` y `terms/privacidad.html`, sección 2): la IP de los servidores y la de la web se usan también para decidir si tu cuenta tiene que usar CMLeague Anticheat. No se junta ningún dato nuevo.
- La sección del anticheat sigue con "En preparación": quitarla es el paso 10 del despliegue del anticheat ([`2026-11-27-anticheat-sin-eac`](../2026-11-27-anticheat-sin-eac/GUIA_IMPLEMENTACION.md)), que no es de este requerimiento.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| La base | `supabase/replanteo/163_anticheat_por_riesgo.sql` |
| La inversa | `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/163_anticheat_por_riesgo.sql` |
| La prueba (32 casos, con `rollback`) | `pruebas/prueba_163.sql` y `pruebas/probar_163.sh` |
| La API | `web/backend/src/routes/anticheat-staff.ts` y `web/backend/src/db/types.ts` |
| La pestaña y la ficha | `web/frontend/src/features/admin/anticheat/RequiredTab.tsx` (y `RequiredTab.test.tsx`) |
| Las consultas | `web/frontend/src/features/anticheat/queries.ts` |
| La pestaña en el panel | `web/frontend/src/features/admin/anticheat/AdminAnticheatPage.tsx` |
| La ficha | `web/frontend/src/features/admin/players/components/FichasTab.tsx` |
| Matchmaking | `web/frontend/src/features/matchmaking/admin/GeneralForm.tsx` |
| Jugar | `web/frontend/src/features/matchmaking/PlayPage.tsx`, `types.ts` y `demo.ts` |
| Términos y privacidad | `web/frontend/src/features/legal/pages/`, `terms/terminos.html` y `terms/privacidad.html` |
| El diseño revisado por Daniel | El artifact "Anticheat: Quién lo necesita" (privado), con los textos en tuteo y los números de producción |
