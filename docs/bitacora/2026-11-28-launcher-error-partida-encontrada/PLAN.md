# Plan: el launcher muestra "Algo salió mal" al encontrar partida

> Planeación original. Estado: **propuesta**, pendiente de aprobación.

Reporte de Agus (2026-11-28): en el launcher, al encontrar partida aparece un error.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Dónde se arregla | En la web (`features/matchmaking/alert.ts`), no en el launcher | El error es de la web; arreglarlo en el launcher pide sacar otra versión e instalarla en cada PC |
| Aviso de Windows en el launcher | Lo da solo el launcher (`window_attention`), no la web | El `Notification` que pone Tauri en la página no tiene permiso desde `cmleague.lat`, y el launcher ya muestra el suyo |

## 1. La causa

```mermaid
sequenceDiagram
    participant S as Socket
    participant W as Web (launcher)
    participant T as Notification de Tauri
    S->>W: lobby.found (ventana sin foco)
    W->>T: new Notification(...)
    T-->>W: objeto sin close()
    W->>W: aceptar o cerrar: foundNotice.close()
    W-->>W: TypeError: close is not a function → "Algo salió mal"
```

El plugin de notificaciones de Tauri reemplaza `window.Notification` en la página por una función que devuelve un objeto sin `close()`, y en Windows dice que el permiso está dado. Con la ventana sin foco (jugando o en otra ventana), la web crea la notificación, y al aceptar, rechazar o cerrarse la ventana de la partida llama a `close()`.

## 2. El cambio

- `notify()` no crea la notificación del navegador dentro del launcher.
- `closeNotice()` cierra solo si hay `close()`, y nunca tira error.
- Pruebas: la del launcher (sin `close()`) y la del navegador.

## 3. Orden

1. Prueba que reproduce el error.
2. Arreglo.
3. Lint, tipos y pruebas de matchmaking.
4. Desplegar la web.
