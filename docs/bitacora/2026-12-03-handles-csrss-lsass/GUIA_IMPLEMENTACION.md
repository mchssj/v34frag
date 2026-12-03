# El agente no marca a csrss ni a lsass cuando no puede leer su ruta: guía de implementación

## Estado

Código y build listos el 2026-12-03, **sin commit y sin desplegar**.

## Archivos

- `agent/src/detect.cpp`: `SystemPids(csrss, lsass)` y, en `DetectHandles`, `continue` cuando no hay ruta y el PID es uno de los dos.
- `agent/src/core.h`: `AC_VERSION` de `0.7.1` a `0.7.2`.

Sin cambios en la base, la API ni la web.

## Despliegue

Igual que la [0.7.1](../2026-11-29-anticheat-32-bits/GUIA_IMPLEMENTACION.md), sin base, API ni web:

1. `agent\build.bat` en `main`.
2. Subir al R2 de `descargas.cmleague.lat/anticheat/`: `CMLeagueAC.exe` y `CMLeagueAC32.exe` en `anticheat/` y en `anticheat/0.7.2/`. Purgar la caché de `anticheat/CMLeagueAC.exe` y `anticheat/CMLeagueAC32.exe` (`max-age=14400`).
3. **Panel › Anticheat › Agente:** primero los dos hashes en **Hashes permitidos** y después la actualización 0.7.2 con las dos URL de `0.7.2/` y los dos SHA-256.
4. Opcional, cuando la mayoría tenga la 0.7.2: `agent_min_version` en `0.7.1`.

Build del 2026-12-03 (si se vuelve a compilar, el hash cambia: usar el de la build que se suba):

| Archivo | SHA-256 |
|---|---|
| `CMLeagueAC.exe` (x64) | `3745c039db65e486f9d1215e44a44b305aae170bfa46c86f893300631df6c201` |
| `CMLeagueAC32.exe` (x86) | `ffb58888e8b72704f9476810b7d67db62c2101a279a55b3760557a293022680c` |

## Pruebas

- **Compilación:** `build.bat` compila las tres (32, 64 y de pruebas) con `/W4 /WX`, sin advertencias.
- **Los PID:** un programa de prueba de 32 bits con las mismas dos llamadas, en la PC de Daniel (Windows 11): `CsrGetProcessId()` dio 1304 y `SamSs` dio 1480. `Get-Process` mostró `csrss` 1304 en la sesión 1 (la del usuario), `csrss` 1184 en la sesión 0 y `lsass` 1480. Coinciden.
- **Falta:** abrir ClientMod con la 0.7.2 y comprobar en una sesión real que no aparece el `?` con `0x001fffff`. Se puede ver con el panel o con:

```sql
select s.started_at, d.agent_version, f.dedupe
from ac_flags f join ac_sessions s on s.id = f.session_id join ac_devices d on d.id = s.device_id
where f.rule = 'handle_to_game' and f.dedupe like '?:%' and d.agent_version = '0.7.2';
```

## Cómo revertir

Volver a poner la 0.7.1 en `agent_latest` (sus `.exe` siguen en `anticheat/0.7.1/`). Los equipos que ya tengan la 0.7.2 no bajan solos; la 0.7.2 solo manda menos marcas, así que no molesta.
