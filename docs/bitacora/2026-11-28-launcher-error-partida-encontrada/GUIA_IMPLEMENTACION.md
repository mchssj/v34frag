# El launcher muestra "Algo salió mal" al encontrar partida: guía de implementación

> Estado al 2026-11-29: **desplegado.** Commit `f2d10c06` (rama `feat/launcher-clips` de Kyan), en `main` con el merge `5749261c`. Web `5749261cad57` desplegada el 2026-11-29 (~02:50 UTC), con 926 de 926 pruebas; salieron también los legales de los clips del launcher, en "En preparación". No va a `feat/frontend-fase-1`: esa rama no tiene el launcher en la web (`lib/launcher`) ni cierra la notificación, así que no tiene el error. Falta publicar el changelog 2.9.84.

## Archivos

| Archivo | Cambio |
|---|---|
| `web/frontend/src/features/matchmaking/alert.ts` | `notify()` no crea la notificación del navegador en el launcher (`inLauncher()`); `closeNotice()` en lugar de `foundNotice?.close()` |
| `web/frontend/src/features/matchmaking/alert.test.ts` | Dos pruebas: en el launcher (el `Notification` de Tauri sin `close()`) y en el navegador con un `Notification` sin `close()` |

## Pruebas

- Con el código anterior, las dos pruebas nuevas fallan con `TypeError: foundNotice?.close is not a function`; con el arreglo pasan.
- `vitest run src/features/matchmaking/`: 120 de 120. `eslint` y `tsc -b` sin errores.
- **Falta** probarlo en el launcher con una partida real, con la ventana sin foco.

## Desplegar

Es solo la web: commit en `main` (y en `feat/frontend-fase-1`, como toda la web) y `desplegar.sh web`. No hace falta una versión nueva del launcher: el launcher carga la web de `cmleague.lat`.

## Revertir

Deshacer el commit y volver a desplegar la web.

## En qué se apartó del plan

En nada.
