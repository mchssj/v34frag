# Auditoría integral de frontend — documentación

## Alcance

Auditoría y mejoras sobre `web/frontend/` en la rama `kyan/newcmleague`. `main` permanece intacta. No incluye backend, base de datos, plugins, infraestructura, despliegue ni datos reales.

## Correcciones de robustez y navegación

- Veto: las vistas y los datos de sala toleran `veto.pool` nulo o vacío.
- Bloqueos y baneos: scroll interno en listas extensas, paginación de listados de IPs y candidatos.
- Excepciones de rangos IP: selector paginado de cuentas; conserva cambios al navegar y, antes de crear el baneo, consulta todas las páginas para construir `except_players` y `except_users`. Si falla la lectura completa, no envía el baneo.
- Cambio de juego: el catálogo de mapas advierte antes de descartar un borrador pendiente.
- Torneos: el pool predeterminado y el personalizado se validan, se respeta el máximo y se pueden retirar mapas inactivos que ya estaban seleccionados.
- Notificaciones: se completaron textos y navegación para `match_soon`, `pcw_soon`, `match_no_result` y el puesto en `season_ending`.

## Ayudas contextuales

Se amplió el uso de `InfoTip` en PCW, creación, invitación y edición básica de equipos, configuración administrativa del plantel, alias y duración VIP de cuenta, cambio de contraseña, preferencias de notificaciones, campos de contacto, medallas, temporadas, mapas, servidores de series, configuración de servidores, ajustes manuales de ELO, reglas de exigencia de anticheat, configuración general de matchmaking (incluidos los campos numéricos, modos y opciones), tope de SteamID por ficha, canje de códigos, personalización de skins/StatTrak/stickers de CS:GO, tienda y tierlists. La deuda general sigue parcial: quedan estados/roles del roster, preferencias de tema/launcher y otros controles de perfil, resto de tienda/códigos y una pasada completa por el resto de formularios y controles de moderación. La pantalla de privacidad actual es informativa y no editable por el usuario.

## Estado de verificación

Los cambios se realizaron mediante commits en GitHub sobre `kyan/newcmleague`. En esta sesión no se ejecutaron Vitest, TypeScript, lint, build, Playwright ni verificación visual en navegador. No se afirma que esas comprobaciones hayan pasado. La captura de pantalla de la rama requiere ejecutar o publicar una vista previa de esta rama; no se debe confundir con producción.

## Límites y pendientes

- La lista «Otros baneos» conserva el límite de 50 del endpoint actual; el scroll no elimina ese límite.
- La lista de excepciones de rango sí recorre todas las páginas al confirmar.
- La validación visual/responsive y las pruebas automatizadas deben ejecutarse en un entorno con dependencias y servicios disponibles.
- Los pendientes que dependen de backend, DB, plugin o infraestructura siguen fuera de alcance.
