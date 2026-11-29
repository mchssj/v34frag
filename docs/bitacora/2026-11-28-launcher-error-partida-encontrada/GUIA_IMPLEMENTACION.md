# El launcher muestra "Algo salió mal" al encontrar partida: guía de implementación

> Estado al 2026-11-28: **hecho y probado, sin commit ni despliegue.** En el worktree `C:\Users\Agus\Documents\v34frag-clips` (rama `feat/launcher-clips`, desde `origin/main` `8f220040`), junto con los clips del launcher.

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
