# La primera carga de la web y el estado de los servidores: documentación

## Qué hace

1. **La primera visita descarga la mitad.** Seis páginas de Administración iban en la carga inicial de todos, aunque nunca entraran ahí. Ahora cada una se descarga al abrirla, como las demás.
2. **Un servidor prendido ya no sale apagado** porque el VPS no reciba su respuesta, y el estado de los servidores llega antes.

## Las rutas y sus páginas

El router separa cada página de su ruta solo si la ruta no usa nada más de ese archivo. **Las pestañas y los filtros de la URL van en el `lib/search.ts` de la sección, nunca en el archivo de la página.** Lo comprueba `web/frontend/src/routes/routes.test.ts`.

## Cuándo un servidor está en línea

```mermaid
flowchart TD
  Q{¿Responde la consulta directa en 600 ms?} -->|sí| A[En línea, con mapa y jugadores]
  Q -->|no| L{¿Su plugin consultó la base hace menos de 1 minuto?}
  L -->|sí| B[En línea, sin mapa ni jugadores]
  L -->|no| C[Fuera de línea]
```

Es para el #4 (Garrys Host): responde desde otras redes, pero no al VPS. El total de jugadores de la portada no cuenta los suyos, porque no se saben.

## Qué cambia para cada rol

| Rol | Cambio |
|---|---|
| Todos | La web abre antes la primera vez. El #4 aparece en línea, con "—" en mapa y jugadores |
| Staff | La primera vez que abre Temporadas, Servidores, Usuarios, Torneos o Equipos en Administración, la página se descarga en ese momento |

Sin cambios en el manual: no cambia ninguna tarea.

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Pestañas y filtros | `web/frontend/src/features/admin/{events,seasons,servers,teams,users}/lib/search.ts` |
| El control de las rutas | `web/frontend/src/routes/routes.test.ts` |
| El estado de los servidores | `web/backend/src/services/servers.ts` |
