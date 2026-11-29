# CMLeague Anticheat para Windows de 32 bits: guía de implementación

## Estado

Implementado el 2026-11-29 en la rama `kyan/32bits`, **sin desplegar**. El 2026-11-29 Daniel la rebasó sobre `main` (agente 0.7.0 y replanteo 167 ya desplegados): el replanteo pasó a `168` y el agente a 0.7.1. Pidió también que la web dé las dos descargas a la vista: `/anticheat` tiene dos botones (64 y 32 bits) y los links de Jugar llevan ahí. El despliegue toca la base y la API: necesita el OK de Daniel.

## Archivos

- `agent/build.bat`: compila también `build\CMLeagueAC32.exe`, con `vcvars32` y los `.obj` en `build\x86\`.
- `agent/src/main.cpp`: en x86, el aviso y la salida en un Windows de 64 bits, y `TryUpdate` con `update_url_x86` y `update_sha256_x86`.
- `agent/src/core.h`: `AC_VERSION` 0.7.1.
- `supabase/replanteo/168_anticheat_32_bits.sql` y su inversa en `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/`, con la fila en `supabase/replanteo/README.md`.
- `web/backend/src/routes/anticheat-staff.ts`: `agent_latest` con `url_x86` y `sha256_x86`.
- `web/frontend/src/api/schema.d.ts`: regenerado desde la OpenAPI de la API local (solo suma los dos campos).
- `web/frontend/src/features/matchmaking/PlayPage.tsx` y `PlayBar.tsx` (los links van a `/anticheat`), con su prueba.
- `web/frontend/src/config/site.ts`, `features/anticheat/AnticheatPage.tsx`, `features/admin/anticheat/AdminAnticheatTools.tsx` y `AdminAnticheatPage.tsx`.
- `docs/manual/jugador/anticheat.md` y `docs/manual/admin/anticheat.md`.

## Despliegue (pendiente)

1. **Base:** respaldo y después `168_anticheat_32_bits.sql`, con el túnel al VPS. Sin la `168`, la API igual acepta `url_x86` (queda guardado en `agent_latest`), pero el latido no lo devuelve y la versión de 32 no se actualiza sola.
2. **API y web**, como siempre.
3. **Agente:** `agent\build.bat` y subir al R2 de `descargas.cmleague.lat/anticheat/`:
   - `CMLeagueAC.exe` y `CMLeagueAC32.exe` (las últimas, sin caché);
   - `0.7.1/CMLeagueAC.exe` y `0.7.1/CMLeagueAC32.exe`.
4. **Panel › Anticheat › Agente:** primero los dos hashes en **Hashes permitidos** y después la actualización 0.7.1 con las dos URL de su carpeta y los dos SHA-256.

## Pruebas

### Agente

- `agent\build.bat` compila las dos versiones sin avisos (`/W4 /WX`): `CMLeagueAC.exe` es x64 (`0x8664`) y `CMLeagueAC32.exe` es x86 (`0x14c`).
- `CMLeagueAC32.exe --silent` en esta PC (Windows 11 de 64 bits) sale con código 1 sin abrir nada.
- **No se probó en un Windows de 32 bits** (Daniel, 2026-11-29: "No tenemos donde probar, lo subiremos así y que prueben los usuarios"). Si falla, solo afecta a los que tienen Windows de 32, que antes tampoco podían jugar. Quedaría por ver: abrirla en un Windows de 32 bits real (una máquina virtual con Windows 10 de 32), vincularla, jugar y probar una actualización. Probar también que pida administrador y que capture con Alt+Tab, como la de 64.

### Base

- **Hecho (Daniel, 2026-11-29):** la `ac_heartbeat` de la base local (la de la `160`) comparada con `diff` contra la `168` y su inversa: la `168` solo suma `update_url_x86` y `update_sha256_x86`, y la inversa deja la función como estaba (solo cambia un comentario, "la 157" por "la 158").
- **Hecho:** cinco casos con un equipo de prueba, en una transacción que después se deshizo: con `url_x86` y `sha256_x86` el latido los devuelve; con la misma versión, no hay actualización; sin `url_x86`, el de 64 se actualiza y el de 32 no; sin `agent_latest`, nada; después de la inversa, el latido ya no trae `update_url_x86`. La ruta del latido de la API devuelve tal cual lo que da la base.
- La `168` quedó aplicada en la base local. Esa base no tiene la `167` de las capturas de la ventana, que no toca `ac_heartbeat`.
- No se corrió la prueba de integración del anticheat contra la copia local: llama a `runRetention`, que puede borrar evidencia vieja de la copia.

### API y web

- `tsc` y las pruebas del anticheat en `web/backend`: 9 de 9.
- `tsc -b`, `eslint` y las pruebas de `features/anticheat`, `features/admin/anticheat` y `PlayPage` en `web/frontend`: 44 de 44.
- **Falta:** verlo en el navegador.

## En qué se apartó del plan

Kyan sumó un arreglo de las capturas pedidas (que esperen el juego al frente) en el agente 0.6.2. Al rebasarla sobre `main` se dejó el de la 0.7.0, que ya hace lo mismo (reintenta cada 2 s, espera hasta 4 minutos y con Alt+Tab toma la ventana del juego), y el replanteo `167` pasó a `168`, porque la `167` ya era la de las capturas de la ventana. La de 32 bits pide administrador, como la de 64 desde la 0.7.0. Queda de Kyan el estado de las solicitudes en español en el panel. En vez del link chico debajo del botón (plan), `/anticheat` muestra los dos botones, con cómo saber cuál es tu Windows, y los links **Descargar CMLeague Anticheat** de Jugar llevan a `/anticheat` (antes bajaban el de 64 directo) (Daniel, 2026-11-29).

## Incidentes durante las pruebas

Ninguno.

## Cómo revertir

- **Base:** la inversa de la `168`. Las claves `url_x86` y `sha256_x86` que queden en `agent_latest` no molestan.
- **API y web:** revertir los archivos de arriba.
- **Agente:** volver a publicar el 0.7.0 de 64 bits y sacar `CMLeagueAC32.exe` de `descargas.cmleague.lat`.
