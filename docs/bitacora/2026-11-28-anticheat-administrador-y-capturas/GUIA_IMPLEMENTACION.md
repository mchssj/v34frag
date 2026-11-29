# El anticheat se abre como administrador y sigue capturando con Alt+Tab: guía de implementación

## Qué se cambió

| Archivo | Cambio |
|---|---|
| `agent/build.bat` | `/MANIFEST:EMBED` con `requireAdministrator` en `CMLeagueAC.exe`. El de pruebas sigue sin pedirlo |
| `agent/src/core.h` | `AC_VERSION` `0.7.0`, `IsElevated()` y `EvidenceTestCapture` (solo pruebas) |
| `agent/src/store.cpp` | `IsElevated()` con `TokenElevation` |
| `agent/src/main.cpp` | Texto de instalación ("Se abre como administrador, igual que el juego"), `OpenWeb` primero por el Explorador si está elevado, filtro de mensajes de la bandeja, log de inicio, y `--grab` (solo pruebas) |
| `agent/src/evidence.cpp` | `GameScan` elige el `CMLauncher.exe` con la ventana del juego; `Capture` por proceso, con los casos al frente, detrás y minimizado; `GrabWindow` con Windows Graphics Capture; solicitudes del staff pendientes hasta 4 minutos; log con el motivo |
| `supabase/replanteo/167_anticheat_captura_ventana.sql` y su inversa | `ac_screenshots.method` acepta `window_capture` |
| `web/backend/src/routes/anticheat-evidence.ts` y `web/frontend/src/api/schema.d.ts` | `method` con `window_capture` |
| `web/frontend/src/features/admin/anticheat/AdminAnticheatPage.tsx` | **Solo la ventana del juego** en esas capturas y el texto de **Pedir una captura** |
| `web/frontend/src/features/legal/pages/PrivacyPage.tsx` y `terms/privacidad.html` | Capturas con el juego detrás de otra ventana (**En preparación**) y minimizado |
| `docs/manual/jugador/anticheat.md` y `docs/manual/admin/anticheat.md` | El UAC al abrirlo; las capturas de solo la ventana y la espera de 4 minutos |

### Cambios respecto del plan

- **Sin `PrintWindow` de respaldo.** El plan lo proponía para cuando no hay Windows Graphics Capture (Windows 10 anterior a 1903). Se sacó: es pariente del `BitBlt` de la ventana, que devolvía imágenes congeladas, y una captura congelada es peor que ninguna. El replanteo `167` solo suma `window_capture`.
- **Segunda causa del "juego no al frente".** Al revisar `GameScan` se vio que tomaba el **primer** `CMLauncher.exe` con `clientmod.ini` al lado. Si CM Launcher y el juego son dos procesos con ese nombre, el agente miraba los módulos, los handles y la ventana del launcher. Ahora elige el de la ventana más grande (o minimizada). No se confirmó con ClientMod que sean dos procesos: el arreglo sirve en los dos casos.
- La solicitud del staff se reintenta cada **2 s** (el plan no lo decía).

## Pruebas

| Prueba | Resultado |
|---|---|
| `agent/build.bat` (`/W4 /WX`), las dos versiones | Compilan sin advertencias. La compilación no es reproducible (cada una da otro SHA-256): el hash es el del `.exe` que se sube |
| Manifiesto | `CMLeagueAC.exe` lleva `level='requireAdministrator'`; `CMLeagueAC_test.exe`, el de fábrica |
| [`pruebas/captura-ventana.ps1`](pruebas/captura-ventana.ps1) con la versión de pruebas (`--grab`): una ventana roja de 900×650 tapada por otra azul `TopMost` | `window_capture 884x611`: sale la roja entera, sin la azul y sin la barra de título |
| La misma, minimizada | `no: minimizado` |
| `--grab -` (el camino real, `CMLauncher.exe`) sin el juego abierto | `no: sin juego` |
| Replanteo `167` y su inversa sobre la copia local, con `rollback` | La restricción pasa a tener `window_capture` y la inversa la deja como antes |
| API: `pnpm typecheck` y `pnpm test` | Sin errores; 755 de 755 |
| Web: `pnpm typecheck`, `eslint` del anticheat y de legales, `vitest` de `admin/anticheat` y `legal` | Sin errores; 13 de 13 |
| Con ClientMod, `--grab -` elevado y el juego en ventana detrás de otra (Daniel, 2026-11-29) | `window_capture` |
| Con ClientMod, el juego al frente (Daniel, 2026-11-29) | `desktop_duplication` |
| Con ClientMod, el juego minimizado (Daniel, 2026-11-29) | `no: minimizado` |
| Con ClientMod en una sesión real con la 0.7.0: módulos sin "acceso denegado" | **Falta**: se ve después del despliegue |
| Que en Windows 11 no aparezca el borde amarillo de la captura | **No se miró** |
| Actualización automática desde la 0.6.1 | **No se probó** |

## Despliegue

**Orden: base, después API y web, y al final el agente.** Un agente 0.7.0 con la API vieja vería rechazadas (400) las capturas de solo la ventana: quedarían en su cola y se perderían al cerrar la sesión.

1. **Probar con ClientMod** en la PC de Daniel antes de publicar, con la versión de pruebas **abierta como administrador** desde una consola elevada (no hace falta vincularla):
   ```powershell
   cd "E:\Css V34 Web34frag-acadmingentuild"
   .\CMLeagueAC_test.exe --grab - "$env:TEMP\grab.jpg" "$env:TEMP\grab.txt"; Start-Sleep 7; Get-Content "$env:TEMP\grab.txt"
   ```
   Espera 5 s antes de capturar. Tres veces: volviendo al juego en esos 5 s (tiene que dar `desktop_duplication`), dejando el juego detrás de otra ventana (`window_capture`, y en el `.jpg` solo el juego) y con el juego minimizado (`no: minimizado`). Si alguna da `no: sin la ventana del juego` con el juego abierto, avisar: ahí hay algo de ClientMod que no se conoce.
2. **Base:** respaldo y replanteo `167` en el VPS (probar antes con `rollback` contra producción, como la `165`).
3. **API y web:** `desplegar.sh` de las dos desde `main`. Llevan el manual y `/privacidad` con **En preparación**.
4. **Agente**, por el panel de Cloudflare, en el R2 `cmleague-descargas`:
   - `anticheat/0.7.0/CMLeagueAC.exe` (nuevo).
   - `anticheat/CMLeagueAC.exe` (pisar el de la 0.6.1: es el link de **Descargar para Windows**).
   - Confirmar que las dos URLs de `descargas.cmleague.lat` dan el SHA-256 del `.exe` subido (`Get-FileHash`).
5. En la base, recién ahí, con ese hash:

```sql
update public.ac_config set
  agent_hashes = array_append(agent_hashes, '0b5dfb2c59efa133d0dc1d6d54185a17704189f263a2ea1f364551f33707bb4e'),
  agent_latest = '{"version":"0.7.0","url":"https://descargas.cmleague.lat/anticheat/0.7.0/CMLeagueAC.exe","sha256":"0b5dfb2c59efa133d0dc1d6d54185a17704189f263a2ea1f364551f33707bb4e"}',
  updated_at = now();
```

6. A los 30 minutos, `agent_min_version` en `0.7.0` (abajo).
7. Sacar **En preparación** de la línea de las capturas en `/privacidad` (página y `.html`), desplegar la web y publicar el changelog 2.9.86.

### Hecho el 2026-11-29

| Paso | Resultado |
|---|---|
| Pruebas con ClientMod (Daniel) | Al frente, detrás de otra ventana y minimizado: lo esperado |
| Merge a `main` | `b36e1d5d` |
| Respaldo | `20261129T172450Z` (VPS y R2) |
| Salas en curso | Ninguna |
| Base `167` | Probada contra producción con `rollback` y aplicada como `supabase_admin` con `lock_timeout = 5s` |
| API | `desplegar.sh api` → `b36e1d5d9ec0`, `/api/health` bien. Lleva el manual nuevo |
| Web | `desplegar.sh web` → `b36e1d5d9ec0` |
| Agente | `agent/build/CMLeagueAC.exe` del worktree `v34frag-acadmin`, SHA-256 `0b5dfb2c59efa133d0dc1d6d54185a17704189f263a2ea1f364551f33707bb4e`. **Falta** que Daniel lo suba a R2, y después `ac_config` |

### La actualización automática y la versión mínima

Decidido por Daniel el 2026-11-29: **se actualiza sola**, porque alguien podría seguir con la versión anterior sin darse cuenta.

- La 0.6.1 se actualiza fuera de una sesión: baja la 0.7.0, se reemplaza y la vuelve a abrir. Como la 0.7.0 pide administrador, **Windows muestra el UAC en ese momento**, aunque el jugador esté en el juego sin sesión. Si dice que no, el agente queda cerrado hasta que lo abra de nuevo. Esto está en el código de la 0.6.1 y no se puede cambiar.
- Para que nadie juegue con la anterior, `agent_min_version` pasa a `0.7.0`: el Bridge saca con `AC-4` al que tenga una versión más vieja. Se pone **un rato después** de `agent_latest` (unos 30 minutos), para que los agentes abiertos fuera de una sesión alcancen a actualizarse; los que estén en una sesión se actualizan al salir.

```sql
update public.ac_config set agent_min_version = '0.7.0', updated_at = now();
```

- Después, sacar de `agent_hashes` los hashes de la 0.6.0 y la 0.6.1.

## Qué hace el jugador

- **Ya vinculado:** aceptar el UAC cuando se actualice, y desde ahí cada vez que lo abra.
- **Nuevo:** igual que antes, más el UAC al abrirlo.
