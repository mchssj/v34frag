# Guía de implementación — auditoría integral de frontend

## Rama

`kyan/newcmleague`. No mergear, desplegar ni modificar `main` sin autorización.

## Archivos principales

- `web/frontend/src/features/matchmaking/types.ts`, `VetoBoard.tsx`, `room/MatchRoom.tsx`, `room/RoomOverview.tsx`, `room/roomData.ts`: tolerancia a pool nulo.
- `web/frontend/src/features/admin/bans/api/queries.ts` y componentes de baneos: scroll y paginación; recolección de todas las páginas de excepciones antes de enviar.
- `web/frontend/src/features/shell/lib/game.ts` y `admin/maps/pages/AdminMapsPage.tsx`: confirmación al cambiar de juego con borrador.
- `web/frontend/src/features/admin/events/components/EventForm.tsx`: validación del pool.
- `web/frontend/src/features/shell/notifications/lib/model.ts`: mensajes de notificaciones programadas.
- Formularios de PCW, equipos (invitación, edición básica y configuración del plantel), alias, VIP y contraseña de cuenta, preferencias de notificaciones, contacto, medallas, temporadas, mapas, servidores, ajustes manuales de ELO, exigencia de anticheat, configuración general de matchmaking, tope de SteamID por ficha, canje de códigos, personalización de skins/StatTrak/stickers de CS:GO, tienda y tierlists: incorporación parcial de `InfoTip`.

## Verificaciones pendientes

Desde `web/frontend`, con el entorno del proyecto preparado:

1. `pnpm typecheck`
2. `pnpm lint`
3. `pnpm test` (o el script Vitest definido en `package.json`)
4. `pnpm build`
5. Playwright desktop y viewports móviles relevantes.

No iniciar/reiniciar servicios locales si no están disponibles. No usar producción para QA. Revisar manualmente el flujo de baneo de rango con más de 50 cuentas y un fallo de página intermedia; verificar que no se envía una excepción incompleta.

## Reversión

Revertir los commits específicos de esta auditoría en `kyan/newcmleague`; no usar reset forzado ni modificar `main`. Antes de revertir cambios de una misma ruta, revisar si commits posteriores agregaron trabajo dependiente.
