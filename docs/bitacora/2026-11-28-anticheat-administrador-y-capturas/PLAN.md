# Plan: el anticheat se abre como administrador y sigue capturando con Alt+Tab

> Planeación original. Estado: **propuesta**, pendiente de aprobación.

Pedido por Daniel el 2026-11-28: "que te pida que lo ejecutes como administrador porque si no, no anda bien" y "si cambian de pantalla, minimizan, etc. deja de capturar screenshots".

## Lo que muestra el log

En la PC de Daniel (`%LOCALAPPDATA%\CMLeagueAC\agent.log`, agente 0.6.0), la sesión del 2026-11-28 de 23:01 a 23:42 UTC tiene **82 capturas omitidas** ("juego no al frente") y **ninguna tomada**. En las tres sesiones del día los módulos del juego dan "acceso denegado".

- **Acceso denegado:** CM Launcher abre `CMLauncher.exe` como administrador (`launcher/src-tauri/src/game.rs` lo dice), y un agente sin elevar no puede listar sus módulos ni abrir sus handles. Pasa lo mismo con `DetectHandles` y `DetectGameFiles`.
- **Nunca "al frente":** `Capture()` compara `GetForegroundWindow()` con **la ventana visible más grande** de `CMLauncher.exe`. Si el proceso tiene más de una ventana (la del juego y otra oculta o auxiliar), o el juego en pantalla completa usa otra, la comparación falla siempre aunque el jugador esté jugando. El log no dice cuál de las dos condiciones falló.
- **Alt+Tab o minimizado:** con el juego detrás de otra ventana, la captura se omite y se reintenta a los 30 s. La que pide el staff se contesta `not_foreground` en el acto y se pierde.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Cómo pide administrador | Manifiesto con `requireAdministrator` en `CMLeagueAC.exe`. Windows muestra el aviso de UAC cada vez que se abre | Es lo que pide Daniel ("que te pida") y no deja abrirlo sin elevar. El juego ya se abre así, así que el jugador ya conoce el aviso |
| La versión de pruebas | `CMLeagueAC_test.exe` sigue sin pedirlo (`asInvoker`) | La usan `probar.ps1` y `demo.bat` contra la API local. Si hace falta probar elevado, se abre con "Ejecutar como administrador" |
| Mensaje de instalación | Deja de decir "No necesita permisos de administrador" | Ya no es cierto |
| Abrir la web elevado | Primero por el Explorador y después directo | Un navegador abierto desde un proceso elevado corre elevado. `explorer.exe` le pasa el link al Explorador del usuario, que no lo está |
| Bandeja del sistema | `ChangeWindowMessageFilterEx` para el mensaje de la bandeja y `TaskbarCreated` | Un proceso elevado no recibe mensajes de uno que no lo está (UIPI), y la bandeja la maneja el Explorador |
| Actualización desde la 0.6.1 | Sin cambios en la 0.6.1: al reiniciarse con la nueva, Windows muestra el UAC. Solo se actualiza fuera de una sesión | Si el jugador dice que no, el agente queda cerrado hasta que lo vuelva a abrir (y le pide UAC otra vez) |
| Ver si el juego está al frente | Por **proceso**: la ventana al frente es de `CMLauncher.exe`. Esa es la ventana del juego | No depende de cuál de sus ventanas sea "la más grande" |
| Juego al frente | Como hoy: todo el monitor donde está el juego (Desktop Duplication o BitBlt de la pantalla) | Así salen los overlays externos (Kyan, 2026-11-27) |
| Juego detrás de otra ventana (Alt+Tab, otro monitor) | **Solo la ventana del juego**, con Windows Graphics Capture (`window_capture`). Si no se puede, `PrintWindow` con `PW_RENDERFULLCONTENT` (`print_window`) | Sigue habiendo evidencia, sin capturar el escritorio ni lo que el jugador tiene abierto: la política de privacidad dice que no se captura el escritorio. En Windows 11 se pide sin el borde amarillo |
| Juego minimizado | No hay nada que capturar: se reintenta cada **5 s** (antes 30 s) hasta que vuelva | Apenas vuelve al juego, sale la captura |
| Captura que pide el staff | Queda pendiente en el agente hasta **4 minutos** (la base la vence a los 5) y se toma apenas se pueda. Solo después se contesta `not_foreground` | Hoy se pierde si el jugador está en Alt+Tab justo en ese segundo |
| Log | Dice por qué se omitió: "sin ventana", "minimizado" o el nombre del proceso al frente | Para poder diagnosticar la próxima vez |
| Base y API | Replanteo `167`: `ac_screenshots.method` acepta `window_capture` y `print_window`. La API y el panel también | El staff tiene que saber que esa captura es solo de la ventana |
| Versión | Agente **0.7.0** | Cambia cómo se abre |

## 1. El flujo de una captura

```mermaid
flowchart TD
    A[Toca capturar] --> B{¿Hay ventana de CMLauncher.exe?}
    B -- no --> X[Omitida: sin juego, reintenta en 30 s]
    B -- sí --> C{¿Minimizada?}
    C -- sí --> M[Omitida: reintenta en 5 s]
    C -- no --> D{¿La ventana al frente es del juego?}
    D -- sí --> E[Todo el monitor: Desktop Duplication o BitBlt]
    D -- no --> F[Solo la ventana del juego: Graphics Capture o PrintWindow]
    E --> Q[Cola y subida]
    F --> Q
```

## 2. Administrador

- `build.bat`: `/MANIFEST:EMBED /MANIFESTUAC:"level='requireAdministrator' uiAccess='false'"` en el `.exe` que se distribuye; `asInvoker` en el de pruebas.
- `main.cpp`: el texto de instalación, `OpenWeb` primero por el Explorador y los filtros de mensajes de la bandeja.
- El `Install()` ya instala en `%LOCALAPPDATA%\Programs\CMLeagueAC`. Un usuario que no es administrador y eleva con la contraseña de otro queda con los datos en el perfil del otro; es el mismo caso que ClientMod y no se resuelve acá.

## 3. Capturas

- `evidence.cpp`: `GameWindow()` por proceso, `Capture()` con los tres casos, `GrabWindow()` con Windows Graphics Capture (C++/WinRT del SDK, `windowsapp.lib`) y `PrintWindow` de respaldo, y las solicitudes pendientes con su vencimiento.
- La captura de la ventana usa el área del cliente, sin el cursor.

## 4. Base, API y panel

- `supabase/replanteo/167_anticheat_captura_ventana.sql` y su inversa en `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/`.
- `web/backend/src/routes/anticheat-evidence.ts`: el `z.enum` de `method`.
- `web/frontend/src/api/schema.d.ts` regenerado, y el panel muestra "solo la ventana del juego" en esas capturas si hoy muestra el método.

## 5. Manual, términos y privacidad

- `/privacidad` (página y `terms/privacidad.html`): con el juego al frente, toda la pantalla; si está detrás de otra ventana, solo la ventana del juego; minimizado, nada.
- `jugador/anticheat.md`: Windows pide permiso de administrador al abrirlo.
- `admin/anticheat.md`: "Pedir una captura" espera hasta 4 minutos a que el juego vuelva, y las capturas de solo la ventana.

## 6. Requisitos antes de empezar

- Build Tools de Visual Studio con C++ y el SDK 10.0.26100 (ya están en la PC de Daniel).
- Para probar: ClientMod abierto en la PC y la versión de pruebas con `--capture-every`.

## 7. Orden de implementación

1. Manifiesto, textos, `OpenWeb` y bandeja.
2. Capturas por proceso, de la ventana y pendientes.
3. Compilar las dos versiones sin advertencias (`/W4 /WX`).
4. Replanteo `167`, API, schema y panel.
5. Manual, privacidad, `DOCUMENTACION.md`, `GUIA_IMPLEMENTACION.md`, changelog y `PENDIENTES.md`.
6. Desplegar (Daniel): base `167`, API y web antes del agente (un agente 0.7.0 con la API vieja vería rechazadas las capturas de la ventana); después el `.exe` en R2, su hash en `agent_hashes` y `agent_latest` en 0.7.0.
