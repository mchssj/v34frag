# Plan: "Abrir la web otra vez" no abre nada

> Planeación original. Estado: **aprobada** por Daniel el 2026-11-28 ("sube la versión, arma la bitácora y despliégalo").

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Causa | No se pudo ver el log del jugador. El agente ignoraba el resultado de `ShellExecuteW`: si fallaba, no pasaba nada y no quedaba nada en el log. Dos causas probables: el navegador ya abierto pone la pestaña detrás de todo, o Windows no tiene un navegador predeterminado |
| Al frente | `AllowSetForegroundWindow(ASFW_ANY)` antes de abrir el link, para que el navegador pueda pasar adelante |
| Respaldo | Si falla, se prueba con `explorer.exe <link>`. Si también falla, se anota en el log, se copia el link al portapapeles y se le dice al jugador que lo pegue |
| Código a mano | No: la página `/anticheat/vincular` solo funciona con el link entero (`?code=`), así que el mensaje pide pegar el link, no escribir el código |
| Versión | 0.6.1. Los agentes ya vinculados se actualizan solos por el latido (`ac_config.agent_latest`); el que no pudo vincular no tiene latido y lo baja de nuevo |
| Hashes | Se agrega el de 0.6.1 a `agent_hashes` sin sacar el de 0.6.0: los que están en sesión se actualizan recién al salir |

## 1. El flujo

```mermaid
flowchart TD
    A[Vincular u Abrir la web otra vez] --> B[Permitir al navegador pasar al frente]
    B --> C{ShellExecute del link}
    C -- abrió --> F[Listo]
    C -- falló --> D{explorer.exe link}
    D -- abrió --> F
    D -- falló --> E[Log + link al portapapeles + aviso]
```

## 2. Cambios

- `agent/src/main.cpp`: `OpenWeb`.
- `agent/src/core.h`: `AC_VERSION` 0.6.1.
- Manual del jugador (`jugador/anticheat.md`): qué hacer si no se abre la web.

## 3. Requisitos

- Subir el `.exe` al R2 `cmleague-descargas`: lo hace Daniel por el panel (la llave del `.env` no tiene permiso en ese bucket).

## 4. Orden

1. Código, versión y compilación (`agent/build.bat`).
2. Daniel sube `anticheat/0.6.1/CMLeagueAC.exe` y pisa `anticheat/CMLeagueAC.exe`.
3. Confirmar el hash de las dos URLs.
4. `ac_config`: hash a `agent_hashes` y `agent_latest` a 0.6.1, por SQL.
