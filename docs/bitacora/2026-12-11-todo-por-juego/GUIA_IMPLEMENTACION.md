# Todo separado por juego: guía de implementación

## Estado

Etapa 1 hecha y probada en local el 2026-12-11, a la espera de que Daniel la pruebe. **Sin commit y sin aplicar en producción.** Las etapas 2 y 3 no empezaron.

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/supabase/183_todo_por_juego.sql` y su inversa | Nuevos |
| `csgo_port/web/183_todo_por_juego.patch` | Nuevo: API, web, sus pruebas, manual y términos. Va después de `arreglos_qa_20261211.patch` |
| `csgo_port/README.md` | El `183` en el orden para aplicar |
| `docs/bitacora/2026-12-11-todo-por-juego/` | Esta carpeta |

Los plugins no cambian.

## Despliegue

No hubo. Para aplicarlo, con lo demás del port ya puesto (ver `csgo_port/README.md`, "Orden para aplicar"):

1. Respaldo de la base.
2. `csgo_port/supabase/183_todo_por_juego.sql`, después del `182`.
3. `git apply csgo_port/web/183_todo_por_juego.patch`, último de la lista de la web.
4. API y web **en la misma tanda que la base**: la API nueva pide las columnas `game`, y la vieja no conoce la tabla de equipos principales.

## Pruebas

### Base

- **En una copia** (`qa_183`, ya borrada): ida y vuelta con la inversa, con el esquema idéntico.
- **`pruebas/prueba_todo_por_juego.sql`** pasa: 15 grupos, entre ellos los baneos por juego y de todos, los servidores, las IP, la cola, las sanciones, los equipos y los permisos de `ban_insert`. Termina en `rollback`.
- **`2026-12-06-csgo-al-dia/pruebas/prueba_cola_y_juego_del_servidor.sql`** sigue pasando.
- **Datos de v34:** el md5 de `team_ranking`, `team_members_view`, `player_ranking_search`, `ban_list`, `team_overview` y `admin_team_list` es el mismo antes y después.
- **Copia local de producción:** aplicado sobre 103 baneos y 225 equipos, que quedaron en v34. El ranking tarda 48 ms (antes 39) y la búsqueda, 40 ms (antes 32).

### API y web

- **API:** `tsc` sin errores y 803 pruebas.
- **Web:** `tsc` y ESLint sin errores y 952 pruebas.
- **Parche:** los 12 parches en orden dan el mismo árbol que se probó.

### Navegador (copia local, con una cuenta de prueba)

- Un baneo puesto en v34 se ve en v34 y no en CS:GO. Uno en todos los juegos, marcado con la casilla, se ve en los dos y reemplaza al de v34.
- El estado del jugador da el bloqueo solo en el juego del baneo, y en los dos con el de todos.
- La misma cuenta creó un equipo en cada juego: Mi equipo, el menú lateral y Administración › Equipos muestran el del juego elegido.
- El ranking de equipos de CS:GO sale vacío y con su mensaje; el de v34, con los 38 de antes.

Los equipos y baneos de la prueba se borraron.

### QA del agente `qa-csgo` y arreglos

El agente recorrió la web con todos los roles (reporte en `docs/qa/reportes/2026-12-11-csgo-por-juego.md`, del worktree de `main`): no encontró nada de la etapa 1 mezclado entre juegos. Lo que marcó se arregló:

1. **Baneo en todos los juegos:** el formulario avisa qué baneos de cada juego levanta, los que vencen antes que el nuevo.
2. **Aviso del baneo que ya tiene:** el formulario lo busca por la ficha o el SteamID, no por el apodo, porque el buscador no encuentra apodos con guion bajo.
3. **Administración › Usuarios:** dice en qué juego está baneada la cuenta.
4. **Administración › Equipos:** en CS:GO no salen los filtros de v34 ("En un torneo", "Nombre reportado" y "De draft"), y si llegan en el link no se aplican.
5. **Mi equipo:** en CS:GO no sale "Torneos oficiales".
6. **Motivos de bloqueo de Jugar:** de tú ("Tienes una sanción vigente", "Confirma tu correo…"). El 183 los cambia en `mm_block_reason`.
7. **Aviso de exclusión de Jugar:** sin el punto doble.

Se volvieron a correr `tsc`, ESLint y las 952 pruebas de la web, y se probaron en el navegador.

### Sin probar

- Un `!ban` en un servidor de CS:GO de verdad (se probó llamando a las funciones del servidor en la base).
- El aviso del baneo en la pantalla de Jugar: en la copia la temporada ya cerró, y ese aviso va antes. Se comprobó en la respuesta de la API.

## En qué se apartó del plan

- **Estado de los servidores con su juego:** hizo falta para que el filtro por servidor de Baneos muestre solo los del juego elegido.
- **Bloqueos por reconexión por juego:** no estaba en el plan; es una pestaña más de Baneos.
- **Sin changelog:** CS:GO no se publicó todavía. Va con el lanzamiento.

## Quedó para las etapas siguientes

- Invitar a un grupo y los reemplazos de la cola usan el ELO de v34 también en CS:GO.
- Las invitaciones de un equipo de CS:GO no muestran el ELO.
- En vivo, recientes y top de Jugar no filtran por juego.
- La pestaña Sanciones de PCW de Equipos es la de v34 en los dos juegos.

## Problemas viejos encontrados, sin tocar

- **`ban_insert` abierta (replanteo `170`):** el `183` la cierra. Para cerrarla antes en producción alcanza con quitarle el permiso, sin desplegar nada más; **falta el visto bueno de Daniel**. No se comprobó en producción, pero el `170` está aplicado ahí.
- **El buscador de jugadores no encuentra apodos con guion bajo:** la API cambia `_` por un espacio y la base no (`searchTerm`, en `web/backend/src/lib/db.ts`).
- **Resolver un reporte con `server_ban`** falla en la base. La web no lo usa.

## Cómo revertir

1. `git apply -R csgo_port/web/183_todo_por_juego.patch` y desplegar la API y la web.
2. `csgo_port/supabase/reversas/183_todo_por_juego.sql`. Se niega si ya hay equipos, baneos o sanciones de otro juego: primero hay que borrarlos o pasarlos a v34. Deja todo como estaba, menos `ban_insert`: esa queda cerrada a propósito.
