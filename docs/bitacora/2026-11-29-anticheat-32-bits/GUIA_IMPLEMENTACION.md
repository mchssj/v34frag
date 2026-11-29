# CMLeague Anticheat para Windows de 32 bits: guía de implementación

## Estado

Implementado el 2026-11-29 en la rama `kyan/32bits` (desde `main`), **sin desplegar**. El despliegue toca la base y la API: necesita el OK de Daniel.

## Archivos

- `agent/build.bat`: compila también `build\CMLeagueAC32.exe`, con `vcvars32` y los `.obj` en `build\x86\`.
- `agent/src/main.cpp`: en x86, el aviso y la salida en un Windows de 64 bits, y `TryUpdate` con `update_url_x86` y `update_sha256_x86`.
- `agent/src/evidence.cpp`: las capturas pedidas esperan el juego al frente.
- `agent/src/core.h`: `AC_VERSION` 0.6.2.
- `supabase/replanteo/167_anticheat_32_bits.sql` y su inversa en `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/`, con la fila en `supabase/replanteo/README.md`.
- `web/backend/src/routes/anticheat-staff.ts`: `agent_latest` con `url_x86` y `sha256_x86`.
- `web/frontend/src/api/schema.d.ts`: regenerado desde la OpenAPI de la API local (solo suma los dos campos).
- `web/frontend/src/config/site.ts`, `features/anticheat/AnticheatPage.tsx`, `features/admin/anticheat/AdminAnticheatTools.tsx` y `AdminAnticheatPage.tsx`.
- `docs/manual/jugador/anticheat.md` y `docs/manual/admin/anticheat.md`.

## Despliegue (pendiente)

1. **Base:** respaldo y después `167_anticheat_32_bits.sql`, con el túnel al VPS. Sin la `167`, la API igual acepta `url_x86` (queda guardado en `agent_latest`), pero el latido no lo devuelve y la versión de 32 no se actualiza sola.
2. **API y web**, como siempre.
3. **Agente:** `agent\build.bat` y subir al R2 de `descargas.cmleague.lat/anticheat/`:
   - `CMLeagueAC.exe` y `CMLeagueAC32.exe` (las últimas, sin caché);
   - `0.6.2/CMLeagueAC.exe` y `0.6.2/CMLeagueAC32.exe`.
4. **Panel › Anticheat › Agente:** primero los dos hashes en **Hashes permitidos** y después la actualización 0.6.2 con las dos URL de su carpeta y los dos SHA-256.

## Pruebas

### Agente

- `agent\build.bat` compila las dos versiones sin avisos (`/W4 /WX`): `CMLeagueAC.exe` es x64 (`0x8664`) y `CMLeagueAC32.exe` es x86 (`0x14c`).
- `CMLeagueAC32.exe --silent` en esta PC (Windows 11 de 64 bits) sale con código 1 sin abrir nada.
- **Falta:** abrirla en un Windows de 32 bits real (una máquina virtual con Windows 10 de 32), vincularla, jugar y probar una actualización. Probar también una captura pedida con el juego minimizado y después al frente.

### Base

- **Falta:** probar la `167` en la base local (Docker no estaba corriendo). Es la función de la `160` con dos claves más: se comparó con `diff` y es lo único que cambia.

### API y web

- `tsc` y las pruebas del anticheat en `web/backend`: 9 de 9.
- `tsc -b`, `eslint` y las pruebas de `features/anticheat`, `features/admin/anticheat` y `PlayPage` en `web/frontend`: 44 de 44.
- **Falta:** verlo en el navegador.

## En qué se apartó del plan

En nada. Se sumó el arreglo de las capturas pedidas, que también va en el agente 0.6.2.

## Incidentes durante las pruebas

Ninguno.

## Cómo revertir

- **Base:** la inversa de la `167`. Las claves `url_x86` y `sha256_x86` que queden en `agent_latest` no molestan.
- **API y web:** revertir los archivos de arriba.
- **Agente:** volver a publicar el 0.6.1 de 64 bits y sacar `CMLeagueAC32.exe` de `descargas.cmleague.lat`.
