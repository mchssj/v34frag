# Plan: el agente no marca a csrss ni a lsass cuando no puede leer su ruta

> Planeación original. Estado: **aprobada** por Daniel el 2026-12-03 ("sí, haz el cambio en el agente para csrss y lsass").

## Por qué

Revisando a kathepierce (2026-12-03), la sección **Acceso a la memoria del juego** mostró un `?` con el PID 900, sin ruta (`access_denied`) y con todos los permisos (`0x001fffff`). El inventario de procesos de la misma sesión dice que el PID 900 es `csrss.exe`.

`DetectHandles` ya descarta `csrss.exe`, `lsass.exe` y otros servicios de Windows, pero solo si puede leer la ruta y está en `System32`. Con el agente sin administrador, Windows no deja leer la ruta de `csrss.exe` (es un proceso protegido), así que pasa como `?` y la base lo pesa como **grave** (`handle_to_game`, severidad 3). En producción le pasó a **39 jugadores (600 marcas)**.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Cómo se reconoce | Por el PID que da Windows, no por el nombre: `CsrGetProcessId()` de `ntdll` (el `csrss.exe` de la sesión del jugador) y el PID del servicio `SamSs` (que corre en `lsass.exe`) con `QueryServiceStatusEx` | Un programa puede llamarse `csrss.exe`; el PID que da Windows no se puede falsificar desde un programa normal |
| Cuándo se descarta | Solo cuando no se pudo leer la ruta. Con ruta, sigue la regla de siempre (`System32` + nombre) | Es el único caso que falla hoy |
| Si Windows no da el PID | No se descarta: la marca sale como hasta ahora | Ante la duda, se ve |
| Versión | Agente **0.7.2** (64 y 32 bits) | Cambia el `.exe` |
| Marcas viejas | No se tocan: las revisa un admin | Son de sesiones ya cerradas |

## 1. El flujo

```mermaid
flowchart TD
    A[Handle con permiso de memoria al juego] --> B{¿Se lee la ruta?}
    B -- Sí --> C{¿System32 y servicio de Windows?}
    C -- Sí --> X[Se descarta]
    C -- No --> M[Marca]
    B -- No --> D{¿PID = csrss de la sesión o lsass?}
    D -- Sí --> X
    D -- No --> M2[Marca '?' access_denied]
```

## 2. Cambios

- `agent/src/detect.cpp`: en `DetectHandles`, una función `IsSystemPid(pid)` con los dos PID (se calculan una vez por llamada) y el `continue` en la rama sin ruta.
- `agent/src/core.h`: `AC_VERSION` a `0.7.2`.
- Sin cambios en la base, la API ni la web.

## 3. Requisitos

- Compilar con `agent/build.bat` (64 y 32 bits). Publicar en el R2 y en `ac_config` lo hace Daniel, como la 0.7.1.

## 4. Orden

1. Código y versión.
2. Compilar y probar en la PC con ClientMod abierto: el `?` de `csrss.exe` no tiene que aparecer en el log de prueba.
3. Documentación, guía y fila del README.
4. Despliegue (Daniel): R2, `ac_config` (`agent_latest` y hashes).
