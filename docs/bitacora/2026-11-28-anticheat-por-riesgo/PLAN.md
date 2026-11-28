# Plan: anticheat obligatorio solo para las cuentas que lo necesitan

> Planeación original. Estado: **propuesta**, pendiente de aprobación.

Pedido por Daniel el 2026-11-28. El anticheat está desplegado y obligatorio para todos en el matchmaking, y genera fricción: los jugadores no confían en un programa que mira procesos y toma capturas. La idea es exigirlo solo a quien es un riesgo (cuentas nuevas, cuentas que comparten IP con un baneado y las que marque el staff), y que el jugador con historial juegue sin él.

Se descartó por ahora la huella liviana desde el launcher: hoy se juega desde la web y desde la app, y no todos usan la app.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Una sola pregunta: ¿a quién se le exige? | Un selector con tres opciones en Administración › Anticheat › Quién lo necesita: **Nadie**, **Todos** o **Solo las cuentas en riesgo**. "Nadie" es "Anticheat obligatorio" apagado (`mm_config.require_anticheat = false`), y las otras dos lo prenden y eligen `ac_config.require_scope`. Administración › Matchmaking muestra la misma frase de estado con un link al selector, en vez de su casilla | Daniel, 2026-11-28: "lo único que necesito es que sea fácil de entender si el anticheat es obligatorio o no y para quiénes lo es". Sigue habiendo un solo interruptor para la cola y los servidores (Daniel, 2026-11-27), pero se maneja desde un solo lugar y con una sola pregunta |
| Frase de estado | Arriba de todo, una frase en lenguaje llano con los números de ahora. Por ejemplo: "El anticheat es obligatorio para 37 de las 210 cuentas activas: 25 con menos de 10 partidas, 8 por la IP y 4 agregadas a mano. 3 cuentas no lo necesitan por excepción". Con "Nadie": "Nadie tiene que usar el anticheat". Con "Todos": "Todos tienen que usar el anticheat, menos 3 cuentas exentas" | Es lo que pidió Daniel: que se vea de un vistazo si es obligatorio y para quién |
| Vista previa | Mientras se cambia el selector o los números, la frase se recalcula antes de guardar ("Con estos cambios: 52 cuentas"). Guardar pide confirmación si el número cambia mucho | Evita sorpresas como poner 0 creyendo que se exige a todos (pregunta de Daniel del 2026-11-28) |
| Al desplegar | Queda en **Todos**, como hoy, para que el despliegue no cambie nada hasta que un admin lo cambie | Desplegar sin cambiar el comportamiento y poder volver atrás con un clic |
| Motivo 1: pocas partidas | Lo necesita la ficha con menos de **N** partidas. En el panel es "Cuentas nuevas", con un interruptor y el número N (propuesta: 10). Apagado guarda 0 y nunca se muestra como "0 partidas". Cuentan las de `player_overview.maps`, de todos los SteamID de la ficha, como `min_mixes` | Las cuentas nuevas son por donde vuelve quien se cambia el SteamID. Contar igual que `min_mixes` evita dos números distintos de "partidas" |
| Motivo 2: IP de un baneado | Lo necesita la cuenta que, en los últimos **D** días (propuesta: 30), usó una IP **exacta** que también usó una ficha o cuenta con un baneo activo. Se miran las IPs de la web (`account_ips`), las de los servidores (`player_ips`, por sus SteamID) y la última del agente (`ac_devices.last_ip`). También la cuenta con una excepción a un baneo por IP (`ban_ip_exceptions`). En el panel es "Comparten IP con un baneado", con un interruptor y los días | Es el cruce que ya ven los admins en Jugadores, pero ahora frena. IP exacta y no rango, porque un rango dinámico (`/16`) mete a medio barrio. La excepción a un baneo de IP justamente deja pasar a alguien de una IP baneada |
| Lista "Siempre se le pide" | El staff agrega una cuenta con una nota y un vencimiento opcional, y la saca cuando quiera. Vale con "Todos" y con "Solo en riesgo" | Lo pidió Daniel |
| Lista "Nunca se le pide" | Lo contrario: una cuenta que no tiene que usarlo aunque sea nueva, comparta IP con un baneado o esté en "Todos". También con nota y vencimiento opcional. No vale contra "Nadie" (no hay nada que eximir) ni contra lo que expulsa siempre (`AC-3`, `AC-4` y `AC-5`). Una cuenta está en una lista o en la otra, no en las dos: pasarla de una a la otra la mueve | Daniel, 2026-11-28: cuentas a las que no se les exija aunque no cumplan los requisitos (un hermano de un baneado, un cibercafé, alguien de confianza que recién llega) |
| Sin cuenta | Un SteamID sin cuenta (`no_profile`) sigue como hoy: lo necesita, con el minuto para el `!claim` | No hay contra qué calcular los motivos. Al vincularse, se calcula con la ficha |
| Lo que expulsa siempre | `machine_banned` (`AC-5`), `agent_modified`, `agent_outdated` (`AC-4`) y `hl2_detected` (`AC-3`) siguen expulsando a todos, lo necesiten o no. A quien no lo necesita, el resto (`no_agent`, `agent_stale`, `ip_mismatch`, `game_not_seen`, `eac_on`) no lo expulsa | Quien abre el agente sin necesitarlo igual tiene sesión y evidencia. Lo que delata trampa o evasión no puede depender del riesgo |
| Servidores sin salas | La misma regla vale en todo servidor que exige el anticheat ("Siempre"), no solo en los del matchmaking | Una sola regla. Hoy los tres toman salas, así que en la práctica es lo mismo |
| Cuándo se calcula | En el momento, con una función (`ac_required(user)`), al entrar a la cola, al aceptar y en cada revisión del Bridge (al entrar y cada minuto) | Con la cantidad de jugadores de hoy alcanza. Si pesa, se pasa a una tabla que actualiza `anticheat:tick` (anotarlo en la guía) |
| Qué ve el jugador | Con el motivo 1, la cola dice cuántas partidas le faltan para dejar de necesitarlo. Por la IP o por estar en "Siempre se le pide", solo "Tu cuenta necesita CMLeague Anticheat para jugar", sin el motivo | Lo de las partidas ayuda y no revela nada. Decir "compartís IP con un baneado" enseña cómo esquivarlo (regla de Kyan, 2026-11-27) |
| Resumen | En la pestaña **Quién lo necesita**, los números por motivo y la lista. Por defecto cuenta y muestra las cuentas activas en los últimos 30 días (web, cola o servidor), con un filtro para ver todas | Hay muchas cuentas viejas sin partidas que llenarían la lista con el motivo 1 sin ser un riesgo real |
| Plugins | El Bridge no cambia: la base sigue respondiendo `action` `allow` o `kick` | Evita una tanda de despliegue en #1, #2 y #3. **A verificar** al implementar que el Bridge no exige el agente por su cuenta |

## 1. El flujo completo

```mermaid
flowchart TD
  A[Jugador entra a la cola o al servidor] --> B{¿A quién se le exige?}
  B -- Nadie --> L[Juega sin el anticheat]
  B -- Todos o en riesgo --> D{¿Cuenta vinculada?}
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
  R --> H[Cola y Bridge como hoy:<br/>sin el agente, no juega]
  L --> I[Sin el agente juega.<br/>AC-3, AC-4 y AC-5 expulsan igual]
```

Quien no lo necesita y abre el agente igual tiene su sesión, como hoy.

## 2. Base de datos (replanteo `163_anticheat_por_riesgo.sql`, con su inversa)

Va después de la `162` (bloqueos de KACR).

**Configuración**, en `ac_config`:

| Columna | Qué es |
|---|---|
| `require_scope` | `all` (por defecto) o `risk` |
| `risk_min_matches` | N, entre 0 y 500 (por defecto 10). 0 apaga el motivo 1 |
| `risk_ip_enabled` | Si cuenta el motivo 2 (por defecto `true`) |
| `risk_ip_days` | D, entre 1 y 90 (por defecto 30). `account_ips` guarda 90 días |

**Tabla `ac_required_overrides`** (las listas "Siempre se le pide" y "Nunca se le pide"): una fila por cuenta (`user_id`, único, así que está en una lista o en la otra), con `kind` (`require` o `exempt`), `note`, `expires_at` (opcional), `created_by` y `created_at`. Cada alta y baja queda en `ac_admin_actions`. RLS sin políticas: solo se usa por funciones.

**Funciones:**

| Función | Qué hace |
|---|---|
| `ac_required(p_user uuid)` (interna) | Devuelve `required` y los motivos (`all`, `manual`, `few_matches`, `banned_ip`, `ip_exception`), o `exempt`. Sigue el orden del diagrama: `exempt` vale también con `all` |
| `ac_required_preview(p_scope, p_min_matches, p_ip_enabled, p_ip_days)` | Los mismos números del resumen con los valores que se están eligiendo, sin guardarlos. Para la vista previa. Solo admin |
| `ac_required_matches_left(p_user)` (interna) | Cuántas partidas le faltan, para el texto de la cola |
| `mm_block_reason(p_user)` | Pide el agente solo si `ac_required` dice que sí. Mismo texto de hoy con `all`; con el motivo 1, "Te faltan N partidas para jugar sin el anticheat: vinculalo para jugar" (en voseo, como el resto de esa función); por la IP o por "Siempre se le pide", "Tu cuenta necesita CMLeague Anticheat para jugar" |
| El estado de la cola (`'anticheat', jsonb_build_object('required', …)`, hoy en la `115`) | `required` pasa a ser el de la cuenta, no el de `mm_config`. Suma `matches_left` |
| `ac_bridge_player` | Con el servidor protegido, si la cuenta no lo necesita: los motivos blandos dan `allow`, y la sesión se abre igual si el agente está bien. `machine_banned` se sigue mirando primero. La respuesta suma `required` |
| `ac_admin_required_summary()` | Los números: cuántas cuentas activas lo necesitan, por motivo, cuántas de ellas tienen el agente vinculado y cuántas están en "Nunca se le pide". Solo admin |
| `ac_admin_required_accounts(p_q, p_reason, p_linked, p_active_days, p_sort, p_order, p_limit, p_offset)` | La lista con nick, motivos, partidas, si tiene el agente vinculado, último uso del agente y última actividad. Pagina, filtra (nick, motivo, agente vinculado, actividad) y ordena (`nick`, `matches`, `last_active`) en la base. Solo admin |
| `ac_admin_set_required_scope(p_who, ...)` | `p_who` es `none`, `all` o `risk`: `none` apaga `mm_config.require_anticheat`, y los otros dos lo prenden y guardan `require_scope`. También N, el motivo 2 y D. Lo registra en `ac_admin_actions` y en lo que hoy registra el cambio de `mm_config`. Solo admin |
| `ac_admin_add_override(p_user, p_kind, p_note, p_expires)` y `ac_admin_remove_override(p_user)` | El alta y la baja a mano. Solo admin |

Índices para el cruce de IP: `account_ips (ip)` ya existe. Hay que revisar que `player_ips` tenga índice por `ip` y por `steam_id`; si no, se agregan.

**Pruebas SQL** en `pruebas/`: cada motivo por separado; "Nunca se le pide" contra el motivo 1, el 2 y "Todos"; que no pase por encima de `machine_banned`; mover una cuenta de una lista a la otra; un baneo levantado o vencido que ya no cuenta; una IP más vieja que D que no cuenta; `all` igual que hoy, y el Bridge con y sin agente en los dos modos.

## 3. API (`web/backend`)

En `routes/anticheat-staff.ts`, solo admin:

| Ruta | Qué hace |
|---|---|
| `GET /api/v1/admin/anticheat/required` | El ajuste actual (`who`: `none`, `all` o `risk`) y el resumen |
| `GET /api/v1/admin/anticheat/required/preview` | El resumen con otros valores, sin guardarlos |
| `PUT /api/v1/admin/anticheat/required` | Cambiar `who`, `min_matches`, `ip_enabled` e `ip_days` |
| `GET /api/v1/admin/anticheat/required/accounts` | La lista, con `q`, `reason`, `linked`, `active_days`, `sort`, `order`, `limit` y `offset` (GET con paginación, filtros y orden del lado del servidor) |
| `PUT /api/v1/admin/anticheat/required/accounts/{userId}` | Poner una cuenta en "Siempre se le pide" (`kind: require`) o en "Nunca se le pide" (`kind: exempt`), con `note` y `expires_at` |
| `DELETE /api/v1/admin/anticheat/required/accounts/{userId}` | Sacarla de la lista en la que esté |

La lista de cuentas acepta además `list` (`require` o `exempt`) para ver solo una de las dos.

Esquemas en `schemas/anticheat.ts`, tipos en `db/types.ts`, el contrato de la API para el frontend y pruebas de integración.

## 4. Web (`web/frontend`)

- **Administración › Anticheat › Quién lo necesita** (pestaña nueva, la primera), de arriba abajo:
  1. **La frase de estado**, grande: si es obligatorio y para quiénes, con los números (ver Decisiones tomadas).
  2. **"¿A quién se le exige?"**, con tres opciones y una línea debajo de cada una:
     - **Nadie:** "Se juega sin el anticheat. Quien lo abre igual queda protegido".
     - **Todos:** "Todos tienen que tenerlo abierto, menos los de *Nunca se le pide*".
     - **Solo las cuentas en riesgo:** muestra debajo los dos motivos, cada uno con su interruptor:
       - "Cuentas nuevas: hasta completar [10] partidas".
       - "Comparten IP con un baneado en los últimos [30] días".
  3. **"Con estos cambios: N cuentas"**, la vista previa, mientras no se guarde. **Guardar** y **Descartar**.
  4. **Dos listas, una al lado de la otra:**
     - **Siempre se le pide:** aunque tenga partidas y ninguna IP en común.
     - **Nunca se le pide:** aunque sea nueva, comparta IP o esté en "Todos".
     Cada una con **Agregar cuenta** (buscador, nota y vencimiento opcional), el nick, la nota, quién la agregó, hasta cuándo y **Quitar**.
  5. **Todas las cuentas que lo necesitan:** la lista paginada con los filtros y el orden de la API, el motivo de cada una y si tiene el agente vinculado. Cada fila tiene **Nunca se le pide**, y el nick lleva a la ficha.
- **Administración › Matchmaking:** la casilla "Anticheat obligatorio" se reemplaza por la frase de estado y un link **Cambiar** a Anticheat › Quién lo necesita. Así no hay dos lugares que digan cosas distintas.
- **Ficha del jugador en Administración › Jugadores:** una línea con si necesita el anticheat y por qué ("Sí: cuenta nueva, le faltan 4 partidas" o "No: está en Nunca se le pide"), con los dos botones para ponerla en una lista o sacarla.
- **Jugar (la cola):** usa el `required` de la cuenta. Si no lo necesita, no muestra el bloque del anticheat. Con el motivo 1, "Te faltan N partidas para jugar sin el anticheat".
- Pruebas de componente de la pestaña y de la cola.

## 5. Manual, términos y privacidad

| Qué | Cambio |
|---|---|
| `docs/manual/jugador/anticheat.md` | Ya no se le pide a todos: cuándo lo necesita (cuenta nueva, hasta N partidas, o porque lo decide el staff) sin nombrar el cruce de IP, y que puede abrirlo aunque no lo necesite |
| `docs/manual/admin/anticheat.md` | La pestaña Quién lo necesita: las tres opciones, los motivos, las listas "Siempre se le pide" y "Nunca se le pide", y la frase de estado |
| Página del manual de Matchmaking del admin, si existe | El texto del interruptor |
| `/terminos` (`TermsPage.tsx` y `terms/terminos.html`, sección 6) | El anticheat se puede exigir según la cuenta: cuentas con pocas partidas, cuentas relacionadas con una sanción o por decisión del staff |
| `/privacidad` (`PrivacyPage.tsx` y `terms/privacidad.html`) | Las IPs que ya se guardan se usan también para decidir si una cuenta necesita el anticheat. Se aprovecha para darle plazo a `player_ips`, que sigue sin tenerlo (pendiente desde el 2026-11-03), **si Daniel lo aprueba** |

Lo que se describa y no salga en este despliegue lleva "En preparación".

## 6. Requisitos antes de empezar

- Aprobación de Daniel de las propuestas: N = 10, D = 30 y la lista por defecto con las cuentas activas en 30 días. La lista "Nunca se le pide" ya está decidida (Daniel, 2026-11-28).
- La copia local de producción al día (`copia-produccion.sh`), para ver con datos reales cuántas cuentas caen en cada motivo antes de elegir N y D. Sin correr `seasons.test.ts` ni todo `test:int` contra esa copia.
- Saber en qué ramas va. El anticheat está en `main`. Si `feat/frontend-fase-1` ya lo tiene, la base y la API van también ahí. Va en `feat/mm-claim-en-sala` solo si el anticheat está en esa rama.
- Implementar en un worktree propio, porque `main` tiene cambios sin commit del desbloqueo de KACR (`2026-11-28-desbloqueo-kacr`, replanteo `162`).

## 7. Orden de implementación

1. Contar en la copia local cuántas cuentas activas caerían por cada motivo, con distintos N y D, y pasarle los números a Daniel.
2. Replanteo `163`, su inversa y las pruebas SQL.
3. API: rutas, esquemas, tipos, contrato y pruebas.
4. Web: la pestaña Quién lo necesita, el texto de Matchmaking, la ficha del jugador y la cola.
5. Revisar que el Bridge no exige el agente por su cuenta, con un jugador que no lo necesita en el servidor local.
6. Manual, términos, privacidad y `CHANGELOG_DISCORD.txt`.
7. Despliegue: la base, la API y la web. Queda en **Todos**, así que no cambia nada para los jugadores.
8. Un admin revisa el resumen y pasa a **Solo las cuentas en riesgo**. Se publica el changelog.
9. `DOCUMENTACION.md`, `GUIA_IMPLEMENTACION.md`, la fila del índice y `docs/PENDIENTES.md`.
