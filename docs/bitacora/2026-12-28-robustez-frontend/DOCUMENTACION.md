# Robustez de salas y listas del frontend: documentación

## Qué hace

La sala de matchmaking tolera que el backend entregue `veto.pool: null`, como ocurre cuando un modo no tiene mapas configurados. El frontend interpreta ese valor como una colección vacía para las operaciones de búsqueda y sugerencia, conserva el historial del veto y muestra un mensaje explícito en lugar de romper el detalle de la partida.

Las listas administrativas extensas tienen una zona de desplazamiento propia cuando corresponde, de modo que los filtros, formularios y acciones no desaparezcan al crecer el contenido. Los listados de IPs baneadas y de IPs utilizadas por una ficha exponen paginación de 50 resultados. Las IPs sin ficha también se paginan de a 50.

```mermaid
flowchart TD
  A[Respuesta de API] --> B{Pool de mapas}
  B -->|Array| C[Mostrar mapas]
  B -->|null| D[Mostrar estado sin mapas]
  C --> E[Sala estable]
  D --> E
  F[Listado administrativo] --> G[Scroll interno]
  G --> H{Más de 50 resultados?}
  H -->|Sí| I[Paginación]
  H -->|No| J[Lista completa]
```

## Contrato del veto

- `MmVeto.pool` admite `MmVetoMap[] | null`.
- `VetoBoard`, `MatchRoom`, `VetoHistory`, `suggestBan` y la demo manejan el pool ausente.
- Cuando no hay mapas, el tablero informa que el modo no tiene mapas configurados. No intenta enviar una acción de veto sin un mapa.
- El historial de bans continúa visible y utiliza el nombre técnico del mapa si no existe una etiqueta en el pool.

## Scroll y paginación

| Pantalla / lista | Comportamiento |
|---|---|
| Jugar › Bloqueo | Scroll vertical interno en jugadores bloqueados; buscador y controles quedan fuera |
| Administración › Baneos › Bloqueos por reconexión | Scroll interno y paginación existente de 25 |
| Administración › Baneos › IPs sin ficha | Scroll interno y paginación de 50 |
| Detalle de baneo › IPs baneadas | Scroll interno y paginación de 50 |
| Detalle de baneo › IPs utilizadas | Scroll interno y paginación de 50 |
| A quién afecta un rango | Scroll interno y paginación de 50; al confirmar se recorren todas las páginas para construir el conjunto completo de excepciones |
| Otros baneos de una persona | Scroll interno; el origen sigue entregando hasta 50 registros |

Los contenedores desplazables tienen nombre accesible y foco de teclado. No se agrega scroll vertical a toda la página ni a las tablas que ya cuentan con desplazamiento horizontal.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | La lista de bloqueos de compañeros no desplaza el resto del panel | Sin cambios |
| Capitán | La sala tolera un pool ausente sin pantalla rota | Sin cambios |
| Organizador | La sala tolera un pool ausente sin pantalla rota | Sin cambios |
| Moderador | Las listas administrativas de baneos largas se pueden recorrer | Sin cambios |
| Admin | Las listas de IPs y las cuentas alcanzadas por un rango tienen paginación; el envío reúne todas las páginas antes de guardar | Sin cambios |
| Streamer | Sin cambios | Sin cambios |
| Dueño de servidor externo | Sin cambios | Sin cambios |

## Términos y privacidad

Sin cambios. No se incorporan datos, finalidades, servicios ni retenciones nuevas.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Contrato de matchmaking | `web/frontend/src/features/matchmaking/types.ts` |
| Tablero de veto | `web/frontend/src/features/matchmaking/VetoBoard.tsx` |
| Sala y mapa | `web/frontend/src/features/matchmaking/room/MatchRoom.tsx` |
| Historial de veto | `web/frontend/src/features/matchmaking/room/RoomOverview.tsx` |
| Sugerencia de baneo | `web/frontend/src/features/matchmaking/room/roomData.ts` |
| Demo de matchmaking | `web/frontend/src/features/matchmaking/demo.ts` |
| Bloqueo de compañeros | `web/frontend/src/features/matchmaking/BlockPanel.tsx` |
| Bloqueos por reconexión | `web/frontend/src/features/admin/bans/components/ConnBlocksPanel.tsx` |
| IPs sin ficha | `web/frontend/src/features/admin/bans/components/ServerIpBansPanel.tsx` |
| Consultas y paginación de IPs | `web/frontend/src/features/admin/bans/api/queries.ts` |
| IPs y rangos del detalle | `web/frontend/src/features/admin/bans/components/BanIpsSection.tsx` |
| Excepciones de rangos | `web/frontend/src/features/admin/bans/components/RangeExceptions.tsx`; consulta paginada y recolección completa al confirmar |
| Otros baneos | `web/frontend/src/features/admin/bans/components/BanPanel.tsx` |
| Regresión de datos de veto | `web/frontend/src/features/matchmaking/room/roomData.test.ts` |
| Regresión de paginación de IPs sin ficha | `web/frontend/src/features/admin/bans/components/ServerIpBansPanel.test.tsx` |
