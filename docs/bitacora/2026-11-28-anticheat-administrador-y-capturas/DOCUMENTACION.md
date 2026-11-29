# El anticheat se abre como administrador y sigue capturando con Alt+Tab: documentación

## Qué hace

**CMLeague Anticheat 0.7.0** pide permiso de administrador cada vez que se abre (el aviso de UAC de Windows), igual que CM Launcher. Sin eso no podía ver el juego: ClientMod corre elevado, y un agente sin elevar recibía "acceso denegado" al listar los módulos del juego, sus handles y sus archivos.

Las capturas ya no dependen de que el juego sea "la ventana más grande" de `CMLauncher.exe`. El agente mira **qué proceso** tiene la ventana al frente y, si CM Launcher y el juego son dos `CMLauncher.exe`, elige el que tiene la ventana del juego (antes tomaba el primero de la lista). En la PC de Daniel, el 2026-11-28, la 0.6.0 omitió las 82 capturas de una sesión de 40 minutos con "juego no al frente".

Con el juego **detrás de otra ventana** (Alt+Tab, otro monitor) ahora sí captura: **solo la ventana del juego**, con Windows Graphics Capture, sin el escritorio ni lo que el jugador tenga abierto. Con el juego **minimizado** no hay nada que capturar: reintenta cada 5 s y la captura sale apenas vuelve. Las capturas que pide el staff esperan hasta 4 minutos en vez de perderse.

```mermaid
flowchart TD
    A[Toca capturar] --> B{¿Hay un CMLauncher.exe con ventana?}
    B -- no --> X[Omitida: reintenta en 30 s]
    B -- sí --> C{¿Minimizado?}
    C -- sí --> M[Omitida: reintenta en 5 s]
    C -- no --> D{¿La ventana al frente es del proceso del juego?}
    D -- sí --> E[Todo el monitor<br/>desktop_duplication o bitblt_screen]
    D -- no --> F[Solo la ventana del juego<br/>window_capture]
    E --> Q[Cola local y subida]
    F --> Q
```

## Administrador

| Qué | Cómo |
|---|---|
| Pedirlo | Manifiesto con `requireAdministrator` en `CMLeagueAC.exe` (`agent/build.bat`). Windows muestra el UAC al abrirlo, desde el acceso directo, al instalarse y al reiniciarse después de una actualización |
| Si el jugador dice que no | El agente no se abre. Para jugar en un servidor que lo exige, lo tiene que abrir de nuevo y tocar **Sí** |
| Abrir la web | Elevado, primero por `explorer.exe` (le pasa el link al Explorador del usuario, que no está elevado) y después directo. Así el navegador no corre como administrador |
| Bandeja del sistema | `ChangeWindowMessageFilterEx` deja pasar el mensaje de la bandeja, que manda el Explorador sin elevar |
| Log | `inicio como administrador`, o `inicio sin administrador: …` si se abrió de otra forma (la versión de pruebas) |
| Versión de pruebas | `CMLeagueAC_test.exe` no pide administrador (la usan `probar.ps1` y `demo.bat`) |

## Capturas

| Situación | Qué se captura | `method` |
|---|---|---|
| El juego al frente, en el monitor principal | Todo el monitor (Desktop Duplication) | `desktop_duplication` |
| El juego al frente, en otro monitor | Todo ese monitor (BitBlt de la pantalla) | `bitblt_screen` |
| El juego detrás de otra ventana | Solo el área del cliente de la ventana del juego, sin el cursor y, en Windows 11, sin el borde amarillo | `window_capture` (nuevo) |
| El juego minimizado | Nada. Reintenta cada 5 s | — |
| Sin juego | Nada. Reintenta cada 30 s | — |

- "Al frente" se mira por proceso: la ventana al frente es de un `CMLauncher.exe` y su cliente mide al menos 640 px de ancho.
- `BitBlt` de la ventana sigue prohibido (devuelve imágenes congeladas). Windows Graphics Capture le pide la imagen al compositor, así que sirve aunque la ventana esté tapada. En Windows 10 anterior a 1903 no existe: ahí, detrás de otra ventana, la captura falla como antes.
- El log dice el motivo una vez, no cada 30 s: `captura omitida: minimizado`, `sin juego`, `sin la ventana del juego` o `falló la captura de la ventana (al frente: <programa>)`.

### Capturas que pide el staff

```mermaid
sequenceDiagram
    participant P as Panel
    participant DB as Base
    participant A as Agente
    P->>DB: Pedir una captura
    loop cada latido (10 s)
        DB-->>A: solicitudes pendientes
    end
    loop cada 2 s, hasta 4 minutos
        A->>A: Capture()
    end
    alt se pudo
        A->>DB: la captura (request_id) y la solicitud queda done
    else 4 minutos sin juego o minimizado
        A->>DB: not_foreground
    else falló la captura
        A->>DB: failed
    end
```

El latido repite la solicitud mientras está pendiente: el agente se acuerda de las que ya resolvió en la sesión y no la toma dos veces. La base la vence a los 5 minutos (`expired`).

## Datos

| Tabla | Cambio |
|---|---|
| `ac_screenshots.method` | Acepta `window_capture` (replanteo `167`). La inversa falla si ya hay capturas de ese tipo |

La API (`POST /api/v1/anticheat/screenshots`) acepta `method=window_capture`, y el panel muestra **Solo la ventana del juego** debajo de esas capturas.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Windows le pide permiso de administrador al abrir el anticheat. Si sale del juego con Alt+Tab, se sigue capturando la ventana del juego | [`jugador/anticheat.md`](../../manual/jugador/anticheat.md) |
| Admin | Las capturas de solo la ventana, marcadas en el panel. **Pedir una captura** espera hasta 4 minutos a que el juego vuelva | [`admin/anticheat.md`](../../manual/admin/anticheat.md) |

## Términos y privacidad

`/privacidad` (página y `terms/privacidad.html`): las capturas son de toda la pantalla **con el juego al frente**; si está detrás de otra ventana, solo de la ventana del juego, sin el resto de la pantalla (estuvo **En preparación** hasta publicar el agente 0.7.0, el 2026-11-29); minimizado, nada. `/terminos`: sin cambios.

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Manifiesto | `agent/build.bat` |
| `IsElevated` | `agent/src/store.cpp` |
| Abrir la web, bandeja, log de inicio | `agent/src/main.cpp` |
| Elegir el proceso del juego | `agent/src/evidence.cpp` (`GameScan`, `GameWindowOf`) |
| Captura y sus casos | `agent/src/evidence.cpp` (`Capture`, `GrabWindow`) |
| Solicitudes pendientes | `agent/src/evidence.cpp` (bucle de `Loop`) |
| Base | `supabase/replanteo/167_anticheat_captura_ventana.sql` y su inversa en `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/` |
| API | `web/backend/src/routes/anticheat-evidence.ts` |
| Panel | `web/frontend/src/features/admin/anticheat/AdminAnticheatPage.tsx` |
| Prueba de la captura | [`pruebas/captura-ventana.ps1`](pruebas/captura-ventana.ps1) |
