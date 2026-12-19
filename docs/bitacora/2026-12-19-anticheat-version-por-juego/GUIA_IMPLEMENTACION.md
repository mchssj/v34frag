# Versión mínima del anticheat por juego: guía de implementación

**Estado (2026-12-19): base, API y web en producción; el programa 0.7.3, sin publicar.** Hechos los pasos 1, 2 y 4 (versión `17095f7f9638`). Siguen el 3 y del 5 al 8.

- **Los `.exe` autorizados** están en la PC de Daniel, en `E:\cmleague-anticheat-0.7.3`. Hay que publicar **esos**: si se compila de nuevo, cambian las huellas.
- **El `197` se aplica como `supabase_admin`,** porque 4 de las funciones del anticheat son de ese usuario en producción (con `postgres` da "must be owner"). Después, la tabla de respaldo y las dos funciones nuevas pasan a `postgres`. La reversa, igual.

## Fallo encontrado al probar (corregido)

- **"No se pudo instalar" (Daniel, 2026-12-19).** Pasaba al abrir el `.exe` nuevo con el anticheat anterior abierto, aunque solo estuviera junto al reloj: Windows no deja pisar un programa en uso. Ahora el instalador lo cierra, espera a que termine y lo reemplaza; si igual falla, dice cómo cerrarlo (`agent/src/store.cpp`). Es de la misma 0.7.3, recompilada, con sus huellas cambiadas en producción. Confirmado en la PC de Daniel: cerró la anterior y abrió la nueva.

## Dónde quedamos (2026-12-19, 14:20 hora de Daniel)

**Daniel tiene instalada la 0.7.3** (`a644f28893cf…`) y entró con ClientMod al servidor #1. La sesión `53747850-491c-4d02-a1ec-87c6c30b2ab4` se abrió a las 19:18 UTC:

- El programa ve ClientMod y el servidor lo dejó jugar.
- Las marcas son de los mismos tipos que con la 0.7.1 (`game_file_unknown`, `module_unsigned`, `port_mismatch`) y ninguna es de `csrss` ni `lsass`.
- **Sin confirmar:** las capturas. Al primer minuto había 0; salen cada 30 a 35 segundos con el juego al frente.

**Sigue, en orden y con la aprobación de Daniel:**

1. Contar las capturas de esa sesión en `ac_screenshots` y mirar `%LOCALAPPDATA%\CMLeagueAC\agent.log` ("captura subida").
2. CS:GO #1, sin nadie dentro: pasos 6 de abajo (Bridge de `disabled/` a `plugins/`, cambio de mapa y mínima de CS:GO en `0.7.3`). Daniel entra y se revisa la sesión.
3. Publicar la 0.7.3 (paso 7). El R2 de las descargas es el de `*_R2_APP_DOWNLOAD*` del `.env` o la cuenta de Agus: comprobar cuál sirve `descargas.cmleague.lat`.
4. Mínima de v34 en `0.7.1` (paso 8).
5. Preguntado a Daniel, sin respuesta: quitar "Todavía no disponible" del anticheat en `/terminos` y `/privacidad` (web y `.html`), porque ya se usa.

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/supabase/197_anticheat_version_por_juego.sql` y su reversa | `agent_min_by_game`, `ac_min_version`, `ac_outdated` y 7 funciones cambiadas (`ac_bridge_player`, `ac_heartbeat`, las dos de configuración, `mm_block_reason`, `mm_my_live`, `mm_join`) |
| `web/backend/src/routes/anticheat-staff.ts` | El campo nuevo |
| `web/frontend/src/features/matchmaking/PlayBar.tsx` | "Anticheat desactualizado" |
| `web/frontend/src/features/admin/anticheat/AdminAnticheatTools.tsx` | Las dos casillas |
| `agent/src/` (`core.h`, `evidence.cpp`, `main.cpp`) | La 0.7.3 |

## Pruebas hechas

- **Base:** [`pruebas/c197.sh`](pruebas/c197.sh), 19 comprobaciones, y la inversa deja las funciones igual que antes.
- **API:** tipos y 875 pruebas. **Web:** tipos, estilo, la página Jugar, la ayuda y los legales.
- **Programa:** compila en 64 y 32 bits sin avisos. Con CS:GO abierto en la PC de Daniel, `CMLeagueAC_test.exe --detect` lo reconoce.

**Sin probar:** ClientMod con la 0.7.3, una sesión completa en CS:GO (capturas y evidencia), la actualización automática de una 0.7.1 instalada y la versión de 32 bits en una PC de 32 bits.

## Despliegue

Cada paso, con la aprobación de Daniel. Ninguno reinicia un servidor.

1. Replanteo `197`, primero en ensayo con `rollback`. Las mínimas quedan como están.
2. API y después web.
3. Subir `CMLeagueAC.exe` y `CMLeagueAC32.exe` al R2, en `anticheat/0.7.3/` (cuenta de Cloudflare de Agus). **No** pisar todavía los de `anticheat/`, que son los que se descargan de la web.
4. **Sumar** los dos SHA-256 a **Hashes permitidos**, sin quitar los de la 0.7.1. Sacarlos de los `.exe` que se subieron (`sha256sum`): si se compila de nuevo, cambian.
5. Daniel instala la 0.7.3 a mano y juega en un servidor de v34.
6. En el CS:GO #1, sin nadie dentro: `cml_anticheat_bridge.smx` de `disabled/` a `plugins/`, y cambio de mapa. **Versión mínima en CS:GO:** `0.7.3`. Daniel prueba una partida.
7. Publicar: los `.exe` también en `anticheat/`, purgar la caché y cargar la **Actualización** (versión, enlaces y hashes de 64 y 32).
8. **Versión mínima en CS:S v34:** `0.7.1`.

## Vuelta atrás

- **CS:GO:** el Bridge a `disabled/` y la mínima de CS:GO vacía.
- **v34:** volver a poner la 0.7.1 en **Actualización**. Los que ya tienen la 0.7.3 siguen jugando con ella.
- **Base:** la reversa del `197`, después de volver a la API anterior.
