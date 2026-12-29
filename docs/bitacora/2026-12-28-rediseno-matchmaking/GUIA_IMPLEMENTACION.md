# Rediseño de matchmaking: guía de implementación

## Estado

Implementación en curso en la rama `kyan/newcmleague`. El usuario aprobó el plan el 2026-12-28. `PLAN.md` se conserva sin cambios desde su aprobación.

## Commits de la primera tanda

| Commit | Archivo(s) | Cambio |
|---|---|---|
| `71934e66` | `PlayPage.tsx` | Jerarquía del encabezado y composición de la página Jugar. |
| `cd69b511` | `PlayBar.tsx` | Agrupación visual del rating, controles y estado de búsqueda. |
| `c6480a61` | `GroupSlots.tsx` | Ajuste de tarjetas y distribución desktop-first. |
| `e281a602` | `AcceptDialog.tsx` | Jerarquía visual de la confirmación. |
| `2497e7f9` | `MatchRoom.tsx` | Cabecera y navegación de sala. |
| `31ed38b4` | `RoomHeader.tsx` | Presentación del marcador y datos de partida. |
| `3f37d40b` | `RoomOverview.tsx` | Distribución de columnas y paneles de sala. |
| `f5e99f54`, `9cd810c6` | `VetoBoard.tsx` | Jerarquía de veto y presentación legible de mapas. |
| `52bdb585` | `InviteDialog.tsx` | Unificación visual de invitaciones. |
| `1261b81d` | `ChatDock.tsx` | Ajuste de ventana y cabecera del chat de grupo. |
| `8fe9353f` | `PlayFeed.tsx` | Consistencia visual de paneles secundarios. |
| `7942f56d` | `room/PostMatch.tsx` | Presentación del resumen posterior a la partida. |
| `b0287ce1` | `PlayPage.tsx` | Corrección del cierre del encabezado tras la primera edición. |
| `6f873535` | `PlayBar.tsx` | Mayor jerarquía para el estado de búsqueda y el botón principal. |

## Alcance técnico

- Solo frontend y documentación de esta bitácora.
- No se agregaron dependencias.
- No se modificaron contratos API, base de datos, infraestructura ni producción.
- Se conservaron los handlers y estados de matchmaking; los cambios realizados son de presentación y composición.

## Ajustes posteriores de consolidación

Se agregaron commits posteriores a la primera tanda para afinar la presentación de la página principal y el panel de búsqueda, ajustar las tarjetas de grupo y hacer más legibles las filas del veto. También se corrigió la estructura JSX del encabezado de `GroupView` tras una revisión estática del archivo. Los cambios permanecen en la misma rama.

## Validación

- No se ejecutaron `pnpm lint`, `pnpm build`, typecheck ni Vitest.
- No se ejecutó Playwright ni QA visual en navegador.
- No se usaron datos reales ni servicios de producción.
- La imposibilidad de ejecutar QA local debe quedar resuelta antes de considerar el trabajo terminado.

## Continuación

1. Revisar y pulir el resto de los componentes de sala, chat, feed, invitaciones y estados secundarios.
2. Revisar la vista completa en escritorio y luego adaptar tablet/móvil.
3. Revisar tema claro y oscuro, foco, teclado, contraste y movimiento reducido.
4. Ejecutar pruebas disponibles con `pnpm` si el entorno local autorizado está disponible.
5. Registrar los resultados reales y cerrar la documentación cuando termine la implementación.

## Reversión

Los cambios están separados en commits pequeños sobre `kyan/newcmleague`. Para revertir la tanda completa, revertir los commits de esta guía en orden inverso, sin tocar `main`. No se realizó PR, merge ni despliegue.

## Integración en `feat/marcos-pcw-baneos` (2026-12-28)

Daniel decidió no llevar la vista nueva de Jugar y, después de verla con salas de prueba, tampoco la de la sala y el veto. **Del rediseño no queda nada visible.** Quedaron como en `main`: `PlayPage`, `PlayBar`, `GroupSlots`, `PlayFeed`, `ChatDock`, `InviteDialog`, `AcceptDialog` y el bloque de `index.css`. También `VetoBoard`, `MatchRoom`, `PostMatch`, `RoomHeader` y `RoomOverview`, que conservan solo el arreglo del modo sin mapas (`veto.pool` nulo).

Se corrigió al integrar, con tipos, lint, pruebas y build en verde:

- `ReplacePage.tsx`: el veto sin mapas rompía el build.
- `InfoTip`: era un `<button>` y, dentro de una etiqueta, el navegador lo tomaba como el campo (51 casos). Ahora es un `<span role="button">`.
- `BanIpsSection` y `ServerIpBansPanel`: la vuelta a la primera página, sin `useEffect`.
- `RangeExceptions`: el conteo sumaba al propio baneado.
