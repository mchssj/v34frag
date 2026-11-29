# El launcher muestra "Algo salió mal" al encontrar partida: documentación

## Qué hace

En el launcher, al encontrar partida con la ventana sin foco (jugando o en otra ventana), después de aceptar la web mostraba "Algo salió mal". Ahora no: el aviso de Windows lo da solo el launcher, y cerrar el aviso de la web nunca tira un error.

```mermaid
flowchart TD
    F["Partida encontrada"] --> L{"¿En el launcher?"}
    L -- "Sí" --> N["Aviso de Windows del launcher<br/>(window_attention)"]
    L -- "No" --> B{"¿Ventana sin foco y permiso?"}
    B -- "Sí" --> WN["Notificación del navegador"]
    B -- "No" --> X["Nada"]
    WN --> C["Al aceptar: closeNotice()<br/>(solo si hay close)"]
```

## La causa

El plugin de notificaciones de Tauri reemplaza `window.Notification` en todas las páginas del launcher, también en `cmleague.lat`. Su reemplazo devuelve un objeto **sin `close()`**, y en Windows dice que el permiso está dado (`Notification.permission === "granted"`). La web lo creaba con la ventana sin foco, y al aceptar, rechazar o cerrarse la ventana de la partida (`useMatchFoundRepeat`) llamaba a `foundNotice.close()`: `TypeError: foundNotice?.close is not a function`, que la página de error de la ruta muestra como "Algo salió mal". Además, ese reemplazo no podía mostrar nada desde la web (su comando no está en `capabilities/web.json`).

Reproducido con una prueba: con el código anterior falla con ese mismo error.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | En el launcher, aceptar la partida ya no muestra "Algo salió mal" | Sin cambios (no describía el error) |
| Los demás | Nada | – |

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| `notify()` y `closeNotice()` | `web/frontend/src/features/matchmaking/alert.ts` |
| Pruebas | `web/frontend/src/features/matchmaking/alert.test.ts` |
| El aviso de Windows del launcher | `launcher/src-tauri/src/status.rs` (`window_attention`) |
