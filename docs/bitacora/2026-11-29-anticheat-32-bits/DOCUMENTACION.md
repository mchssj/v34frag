# CMLeague Anticheat para Windows de 32 bits: documentación

## Qué hace

Suma una versión del agente para Windows de 32 bits: `CMLeagueAC32.exe`, compilada del mismo código que la de 64. Antes, en un Windows de 32 bits el agente no abría, aunque ClientMod sí corre (`CMLauncher.exe` es x86), así que ese jugador no podía jugar con "Anticheat obligatorio".

El agente 0.6.2 trae, además, un arreglo de las capturas pedidas por el staff (abajo).

```mermaid
flowchart TD
    A[CMLeagueAC32.exe] --> B{¿Windows de 64 bits?}
    B -- Sí --> C[Avisa que baje la normal y se cierra]
    B -- No --> D[Se instala como CMLeagueAC.exe]
    D --> E[Latido]
    E --> F{¿update_url_x86?}
    F -- Sí --> G[Baja, compara el SHA-256 y se reemplaza]
    F -- No --> H[No se actualiza]
```

## La versión de 32 bits

- **Mismo código y mismo nombre instalado.** Se compila con `vcvars32` en `agent/build.bat` (los `.obj` en `build\x86\`). Instalada se llama `CMLeagueAC.exe`, en la misma carpeta que la de 64, así que la instalación, la desinstalación y el reemplazo en una actualización no cambian.
- **No abre en un Windows de 64 bits.** Si `IsWow64Process` dice que corre sobre un Windows de 64, muestra "Esta es la versión para Windows de 32 bits…" y se cierra con código 1. Un proceso de 32 bits en un Windows de 64 ve menos del sistema (módulos y handles de procesos de 64 bits), y así nadie elige la versión que ve menos.
- **Ve igual el juego.** El juego es de 32 bits en todas las PC. La de 64 ya leía sus módulos con `TH32CS_SNAPMODULE32`, y en un Windows de 32 bits no hay nada de 64 que revisar.
- **Se actualiza solo con su propio `.exe`.** `ac_config.agent_latest` acepta `url_x86` y `sha256_x86` (opcionales y de a dos). El latido los devuelve como `update_url_x86` y `update_sha256_x86` (replanteo `167`). La de 32 usa solo esos, con las mismas reglas que la de 64: HTTPS de `cmleague.lat`, el SHA-256 tiene que coincidir y nunca durante una sesión. Si faltan, no se actualiza: nunca se instala el de 64 en un Windows de 32.
- **Hashes permitidos.** El hash de `CMLeagueAC32.exe` va en la lista de hashes permitidos, junto al de 64. Si no está, ese agente queda como modificado y se expulsa con `AC-4`.

## Capturas pedidas por el staff (agente 0.6.2)

Antes, el agente sacaba la captura pedida en el momento en que le llegaba el pedido. Si el juego no estaba al frente, contestaba `not_foreground` y el pedido se perdía. Pasaba casi siempre, porque quien la pide está mirando la web, no el juego.

Ahora el pedido espera a que el juego vuelva al frente y la captura se saca en ese momento. Si en 4 minutos y medio no vuelve, contesta `not_foreground` (la base vence el pedido a los 5). Un pedido que el latido repite mientras sigue pendiente no se vuelve a tomar. En Administración › Anticheat, **Solicitudes** muestra cada estado en español ("esperando el juego al frente", "tomada", "no se tomó: el juego no estuvo al frente", "falló", "venció").

## Qué cambia para cada rol

- **Jugador:** si su Windows 10 es de 32 bits, baja la versión de 32 desde el link **Descarga esta versión**, debajo de **Descargar para Windows** en [/anticheat](/anticheat). Si baja la de 32 en un Windows de 64, el agente le avisa que baje la normal.
- **Admin:** en Administración › Anticheat › **Agente**, debajo de la actualización, el enlace y el SHA-256 de la versión de 32 bits. Los dos hashes van en **Hashes permitidos**. En **Solicitudes**, los estados en español.
- **Moderador, capitán, organizador, streamer y dueño de un servidor externo:** sin cambios.

## Términos y privacidad

Sin cambios. La versión de 32 bits recopila lo mismo que la de 64 y no se guarda ni se manda nada nuevo. `/privacidad` ya nombra `%LOCALAPPDATA%\CMLeagueAC`, que es la misma carpeta.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Compilación de las dos versiones | `agent/build.bat` |
| Aviso en Windows de 64 bits y actualización de la de 32 | `agent/src/main.cpp` (`_M_IX86`) |
| Espera de las capturas pedidas | `agent/src/evidence.cpp` (`waitingReq`, `handledReq`) |
| Versión del agente | `agent/src/core.h` (`AC_VERSION` 0.6.2) |
| Latido con `update_url_x86` y `update_sha256_x86` | `supabase/replanteo/167_anticheat_32_bits.sql` |
| Inversa | `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/167_anticheat_32_bits.sql` |
| `agent_latest` con `url_x86` y `sha256_x86` | `web/backend/src/routes/anticheat-staff.ts` |
| Link de descarga de 32 bits | `web/frontend/src/config/site.ts` (`ANTICHEAT.downloadUrl32`) y `web/frontend/src/features/anticheat/AnticheatPage.tsx` |
| Campos del panel | `web/frontend/src/features/admin/anticheat/AdminAnticheatTools.tsx` |
| Estados de las solicitudes | `web/frontend/src/features/admin/anticheat/AdminAnticheatPage.tsx` (`REQUEST_STATUS`) |
| Manual | `docs/manual/jugador/anticheat.md` y `docs/manual/admin/anticheat.md` |
