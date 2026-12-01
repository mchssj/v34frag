# Plan: reglas de moderación y motivos en el baneo

> Planeación original. Estado: **propuesta**, pendiente de aprobación.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Dónde viven las reglas | En el manual (`docs/manual/`), una página por rol. El filtro por sección que ya tiene `/help` se ocupa de que cada uno vea solo lo que le toca |
| Fuente única | Una página por bloque de contenido. La página del moderador agrega lo interno, no duplica lo del jugador, y enlaza a las otras |
| Reglas y "Soporte" | Soporte ve todo lo que ve el jugador + la página de `soporte/` con proceso y evidencia. Las "reglas internas del equipo" van en `moderador/`, que soporte no ve |
| Motivo del baneo | Pasa de texto libre a lista desplegable fija (10 motivos + "Otros"). El texto libre queda como **descripción**, opcional pero recomendada |
| Catálogo y rangos recomendados | Hardcoded en un módulo compartido (`ban-reasons.ts`), consumido por el frontend. Si más adelante se quiere editar desde Administración, se pasa a tabla |
| Hint de duración | Informativo, no bloqueante. Al elegir motivo aparece "Recomendado: X–Y días", con link a la página del manual. El admin puede salirse del rango |
| Baneos viejos | Se dejan como están: `reason_code = null`, `reason` es el texto libre que ya tenían. Nada se migra |
| Baneos desde el juego (`source = 'server'`) | Siguen sin `reason_code` (null). El `!ban` del plugin no conoce la lista |
| Rol "helpers" | Es el rol **Soporte** del proyecto (`profiles.role = 'support'`, grupo del manual `soporte/`) |

## 1. El flujo completo

```mermaid
flowchart TD
    A[Moderador/soporte abre BanDialog] --> B[Elige motivo del dropdown]
    B --> C{¿Motivo = Otros?}
    C -- No --> D[Aparece el hint:<br/>Recomendado X–Y días]
    C -- Sí --> E[Descripción obligatoria]
    D --> F[Escribe descripción<br/>opcional]
    E --> F
    F --> G[Elige duración<br/>puede ignorar el hint]
    G --> H[POST /admin/bans<br/>reason_code + description]
    H --> I[Base guarda reason_code<br/>y reason compuesto]
    I --> J[Lista pública y plugin<br/>muestran reason compuesto]
```

Composición de `reason` que guarda la base:

- Con descripción: `"<label del motivo>: <descripción>"` (p. ej. `"Insultos graves: racismo en el chat del juego"`).
- Sin descripción: `"<label del motivo>"` (p. ej. `"Trolear / sabotaje"`).
- Baneo desde `!ban` del juego: sin `reason_code`, `reason` queda con el texto que tipeó el admin en el servidor, igual que hoy.

## 2. Base de datos (replanteo `170_motivos_de_baneo.sql`)

- Nueva columna `bans.reason_code text` (nullable).
- `CHECK` con la lista fija de códigos: `trolling`, `insults_minor`, `insults_major`, `toxicity`, `abandon`, `no_mic`, `cheats`, `ban_evasion`, `boosting`, `doxxing_threats`, `other`. `null` también permitido (baneos viejos, los que llegan por `!ban` y `import`).
- `ban_create` y `ban_update` aceptan `p_reason_code` (opcional). `ban_list` y el envelope del endpoint exponen `reason_code`.
- Inversa: borrar la columna y volver `ban_create` / `ban_update` a la firma anterior. Aborta si hay filas con `reason_code is not null` (para no perder datos: primero vaciar la columna).
- Pruebas SQL en `pruebas/`: insertar con cada código válido, con uno inválido (debe fallar), y verificar que los bans viejos quedan intactos (no tocan la fila).

## 3. Backend (`web/backend/src/schemas/bans.ts`, rutas de bans)

- `BanCreate` suma `reason_code` (opcional, enum con los 11 valores) y `description` (opcional, texto libre, hasta 200).
- `reason` deja de aceptarse directo en `BanCreate`: la API lo compone con las reglas de arriba. Validación en `superRefine`: pedir al menos `reason_code` (todos los casos nuevos) **o** `description` (para seguir aceptando llamadas viejas; el plugin, que crea bans desde el `!ban`, usa su propio RPC y no pasa por este endpoint). Si ninguno viene, 400 `"Elegí un motivo o escribí una descripción"`.
- `BanPatch` suma `reason_code` y `description` opcionales. Si viene uno, se recompone `reason`. Solo cambia el motivo/descripción si se pasó alguno (como hoy).
- `Ban` (el envelope) suma `reason_code: string | null` y `description: string | null`. `reason` sigue igual (texto compuesto).
- Tabla de labels en `web/backend/src/lib/ban-reasons.ts`, compartida con el frontend vía copia del tipo en `web/frontend/src/features/admin/bans/lib/ban-reasons.ts`. (La OpenAPI no exporta mapas, así que la lista se escribe dos veces; una prueba verifica que coinciden.)
- Prueba de integración: crear un ban con `reason_code = 'trolling'` sin descripción → `reason = "Trolear / sabotaje"`. Con descripción → `reason = "Trolear / sabotaje: avisado tres veces"`. Con `description` sin code → `reason` = la descripción.

## 4. Frontend (`web/frontend/src/features/admin/bans/`)

- Nuevo archivo `lib/ban-reasons.ts`: la lista de códigos, labels, rangos recomendados y link al manual por motivo.
- `BanDialog.tsx`:
  - Agrega `<Select>` con el label "Motivo" encima del Textarea actual.
  - El Textarea pasa a ser "Descripción (opcional)" con placeholder `"Qué pasó. Se muestra en la lista pública y al echarlo del servidor"`.
  - Si `reason_code === 'other'`, la descripción pasa a obligatoria (mensaje al pie si está vacía).
  - Al elegir un código distinto de `other`, un `<Alert variant="default">` corto con `InfoIcon`: `"Recomendado: 1–3 días. Ver reglas de moderación"` (el link apunta a `/help/soporte/reglas-de-moderacion` o `/help/moderador/reglas-de-moderacion` según el rol del usuario, con `useMe()`).
  - Para `cheats`, `ban_evasion` y `doxxing_threats` el hint dice "Permanente (admin)". Si el usuario es soporte, el hint dice "Pasá el caso a un moderador" en los que recomiendan permanente.
  - `submit()` pasa `reason_code` y `description` a la mutación; la UI no compone `reason` (lo hace el backend).
  - Un ban existente (`ban`) precarga `reason_code` del envelope; si es `null`, el dropdown arranca en "— Elegí un motivo —" y el Textarea muestra el `reason` viejo como descripción (para que al guardar sin elegir un code, el ban quede con una descripción libre, como hoy).
  - Prueba en `BanDialog.test.tsx`: elegir motivo, verificar hint, enviar con y sin descripción, validación de `other` sin descripción.
- `AdminBansPage.tsx` y `BanPanel.tsx`: mostrar el label del `reason_code` como chip delante del `reason` en la tabla, si hay. (Solo UI; filtro por motivo queda como pendiente, no entra acá.)

## 5. Manual (`docs/manual/`)

- `jugador/reglas-de-convivencia.md` (nueva):
  - `titulo: Reglas de convivencia`, `resumen: Qué está permitido y qué se sanciona en los servidores.`
  - Contenido: intro, principios (versión corta: sin "registro obligatorio" ni "conflicto de interés", que son del equipo), escala, las 7 faltas (troleo, insultos, toxicidad, abandono, micrófono, cheats, evasión de ban, boosting, doxxing), agravantes/atenuantes, reincidencia, **tabla resumen**. Sin "Reglas para el equipo" ni "Proceso y evidencia".
- `soporte/reglas-de-moderacion.md` (nueva):
  - `titulo: Reglas de moderación`, `resumen: Cómo sancionar con criterio uniforme y qué duración aplicar.`
  - Contenido: link a `jugador/reglas-de-convivencia` como fuente de las faltas, + sección "Proceso y evidencia" + nota de que el soporte tiene un tope de minutos (ver `/help/soporte/limites-de-baneo` si existe, si no mencionarlo en una línea).
- `moderador/reglas-de-moderacion.md` (nueva):
  - `titulo: Reglas del equipo de moderación`, `resumen: Cómo nos conducimos como equipo.`
  - Contenido: link a `soporte/reglas-de-moderacion` como fuente general + la sección "Reglas para el equipo de moderación" del doc de referencia.

Fuente de referencia del contenido: el doc de Claude.ai creado el 2026-12-01 (lo ajustó Daniel). Se guarda una copia en `pruebas/reglas-doc.md` para que quede en el repo aunque el doc cambie.

## 6. Términos y privacidad

Revisado: las reglas no suman datos nuevos que se guarden o publiquen, servicios externos, plazos de retención ni pagos. Los motivos y las sanciones **ya aparecen** en `terms/terminos.html` y `web/frontend/src/features/legal/pages/TermsPage.tsx` en forma general ("faltas graves", "troleo", "cheats"). No hace falta tocarlos.

Sección "Términos y privacidad" del `DOCUMENTACION.md`: **Sin cambios**.

## 7. Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador, capitán, organizador, streamer, servidor externo | Ven la página nueva "Reglas de convivencia" en Ayuda | `jugador/reglas-de-convivencia.md` |
| Soporte | Lo del jugador + la página con proceso y evidencia. En el dropdown de baneos ve los recomendados (algunos marcan "pasá el caso a un moderador") | `soporte/reglas-de-moderacion.md` |
| Moderador | Lo del soporte + "Reglas del equipo de moderación". En el dropdown ve los recomendados completos | `moderador/reglas-de-moderacion.md` |
| Admin | Lo mismo que el moderador. Puede salirse del rango sin advertencia | — |

## 8. Requisitos antes de empezar

- Base local con el replanteo `169` aplicado (`pnpm db:reset`).
- API y frontend levantados en local (`pnpm dev:node`, `pnpm dev`).
- Cuenta `adminprueba` y una cuenta de soporte en la base local.
- El doc de reglas de Claude.ai, con los cambios de Daniel, para copiar el contenido al manual.

## 9. Orden de implementación

1. Guardar copia del doc de reglas en `pruebas/reglas-doc.md`.
2. Escribir las tres páginas del manual.
3. Replanteo `170` + pruebas SQL. `pnpm db:reset` para aplicar.
4. Backend: schemas + ruta de `/admin/bans` + prueba de integración. `pnpm gen:api` en el frontend.
5. Frontend: `lib/ban-reasons.ts` + `BanDialog` + prueba de componente.
6. `AdminBansPage` muestra el chip del motivo.
7. Probar el flujo end-to-end a mano: crear ban con dropdown, ver hint, editar ban, ver ban viejo intacto.
8. `DOCUMENTACION.md` y `GUIA_IMPLEMENTACION.md`.
9. Commit único con los cambios del manual, backend, frontend y la bitácora (Conventional Commits en español, sin desplegar).
