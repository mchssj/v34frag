# El agente no marca a csrss ni a lsass cuando no puede leer su ruta: documentación

## Qué hace

La detección **Acceso a la memoria del juego** (`DetectHandles`, en `agent/src/detect.cpp`) busca los procesos que tienen un handle al juego con permiso para leer o escribir su memoria. Los servicios de Windows que tienen handles a todo (`csrss.exe`, `lsass.exe`, `services.exe`…) ya se descartaban, pero solo si se podía leer su ruta y estaba en `System32`.

Windows no deja leer la ruta de `csrss.exe` ni de `lsass.exe`, ni siquiera al agente con administrador: son procesos protegidos y solo `SYSTEM` puede abrirlos. Por eso aparecían como `?` con `access_denied` y todos los permisos (`0x001fffff`), y la base los pesaba como **grave** (`handle_to_game`, severidad 3). Al 2026-12-03 le pasaba a 39 jugadores (600 marcas). El caso que lo mostró fue kathepierce: el inventario de procesos de su sesión decía que el PID 900 del `?` era `csrss.exe`.

Desde la **0.7.2**, cuando no se puede leer la ruta, el agente compara el PID con los que da Windows y, si es uno de ellos, no lo manda.

```mermaid
flowchart TD
    A[Handle con permiso de memoria al juego] --> B{¿Se lee la ruta?}
    B -- Sí --> C{¿System32 y servicio de Windows?}
    C -- Sí --> X[No se manda]
    C -- No --> M[Se manda]
    B -- No --> D{¿PID de csrss de la sesión o de lsass?}
    D -- Sí --> X
    D -- No --> M2["Se manda como '?' (access_denied)"]
```

## Cómo se reconocen

| Proceso | Cómo se obtiene su PID | Por qué así |
|---|---|---|
| `csrss.exe` | `CsrGetProcessId()` de `ntdll`: el `csrss.exe` de la sesión del agente, que es la del juego | Hay un `csrss.exe` por sesión; el que tiene handles al juego es el de su sesión |
| `lsass.exe` | El PID del servicio `SamSs` (`QueryServiceStatusEx`), que corre dentro de `lsass.exe` | Es el mismo dato que muestra el Administrador de tareas |

Es por PID y no por nombre: un programa cualquiera puede llamarse `csrss.exe`, pero no puede ser el PID que da Windows. Si Windows no da alguno de los dos (el PID queda en 0), no se descarta nada y la marca sale como antes.

Los PID se piden una vez por pasada, y solo si algún proceso tiene un handle al juego.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Admin | En **Acceso a la memoria del juego**, deja de aparecer el `?` con todos los permisos de los equipos con la 0.7.2. Las marcas que ya existen siguen ahí, para revisarlas | Sin cambios: [`admin/anticheat.md`](../../manual/admin/anticheat.md) ya dice que una marca no es una prueba |
| Jugador | Nada visible: el agente se actualiza solo | — |

## Términos y privacidad

Sin cambios: el agente manda menos datos, no más.

## Dónde está cada cosa

- `agent/src/detect.cpp`: `SystemPids` y la condición en `DetectHandles`.
- `agent/src/core.h`: `AC_VERSION` en `0.7.2`.
