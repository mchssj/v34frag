# Rediseño de matchmaking: documentación

## Qué hace

El rediseño mejora la presentación de la experiencia de matchmaking de CMLeague sin cambiar sus reglas ni su comunicación con los servicios. La dirección visual usa la identidad original del frontend: tokens de tema, naranja de marca, fondos negros y grises, y colores semánticos existentes. No incorpora rosa ni copia la identidad de otra plataforma.

La implementación está en curso. La primera tanda cubre la jerarquía de la página Jugar, el panel de búsqueda y ELO, las tarjetas del grupo, la confirmación de partida y la presentación inicial de la sala y el veto. Los componentes siguen consumiendo los mismos datos y callbacks.

```mermaid
flowchart TD
  A[Jugar] --> B[Equipo y configuración]
  B --> C[Buscar partida]
  C --> D[Confirmación]
  D --> E[Sala y veto]
  E --> F[Partida y resultado]
```

## Dirección visual

- Paleta: variables actuales del frontend, sin nuevos colores de marca.
- Tema: compatible con los temas claro y oscuro mediante tokens.
- Prioridad de diseño: escritorio primero; adaptación responsive como parte del mismo alcance.
- Estilo: identidad propia de CMLeague, competitiva y sobria.
- Movimiento: no se agregan animaciones que interfieran con el veto o con estados críticos.

## Alcance funcional

No se modifican algoritmos de emparejamiento, ELO, reglas de grupo, permisos, contratos API, eventos de socket, mutaciones, disponibilidad de servidores ni comportamiento de aceptación automática. Los estados existentes siguen siendo la fuente de verdad.

## Estado de implementación

Primera tanda visual aplicada en `kyan/newcmleague`:

- Página Jugar: jerarquía del encabezado y composición de equipo/configuración.
- Panel de búsqueda: agrupación visual del rating y controles.
- Grupo: tarjetas y distribución de los lugares.
- Confirmación: jerarquía del diálogo y cuenta regresiva.
- Sala: cabecera, navegación, columnas de equipos y veto.

La implementación no está declarada terminada. Falta completar la revisión de componentes secundarios, hacer QA visual en escritorio y responsive, y ejecutar las pruebas disponibles cuando exista un entorno local autorizado.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Presentación visual de Jugar, equipo, búsqueda, confirmación, sala y veto. Las acciones y reglas permanecen iguales. | `docs/manual/jugador/buscar-partida.md` |
| Capitán | Presentación del turno, temporizador y opciones del veto; las reglas de elección no cambian. | `docs/manual/jugador/buscar-partida.md` |
| Organizador | Nada en esta fase. | Sin cambios |
| Moderador | Nada en esta fase. | Sin cambios |
| Admin | Nada en esta fase. | Sin cambios |
| Streamer | Nada en esta fase. | Sin cambios |
| Dueño de servidor externo | Nada en esta fase. | Sin cambios |

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Página Jugar | `web/frontend/src/features/matchmaking/PlayPage.tsx` |
| Panel de búsqueda | `web/frontend/src/features/matchmaking/PlayBar.tsx` |
| Tarjetas de equipo | `web/frontend/src/features/matchmaking/GroupSlots.tsx` |
| Confirmación e invitaciones | `web/frontend/src/features/matchmaking/AcceptDialog.tsx`, `InviteDialog.tsx` |
| Cabecera de sala | `web/frontend/src/features/matchmaking/room/RoomHeader.tsx` |
| Navegación de sala | `web/frontend/src/features/matchmaking/room/MatchRoom.tsx` |
| Equipos y centro de sala | `web/frontend/src/features/matchmaking/room/RoomOverview.tsx` |
| Veto | `web/frontend/src/features/matchmaking/VetoBoard.tsx` |
| Feed, chat y resumen postpartida | `PlayFeed.tsx`, `ChatDock.tsx`, `room/PostMatch.tsx` |
| Tokens visuales | `web/frontend/src/index.css` |
