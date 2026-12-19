# Versión mínima del anticheat por juego: guía de implementación

**Estado (2026-12-19): base, API y web en producción; el programa 0.7.3, sin publicar.** Hechos los pasos 1, 2 y 4 (versión `17095f7f9638`). Siguen el 3 y del 5 al 8.

- **Los `.exe` autorizados** están en la PC de Daniel, en `E:\cmleague-anticheat-0.7.3`. Hay que publicar **esos**: si se compila de nuevo, cambian las huellas.
- **El `197` se aplica como `supabase_admin`,** porque 4 de las funciones del anticheat son de ese usuario en producción (con `postgres` da "must be owner"). Después, la tabla de respaldo y las dos funciones nuevas pasan a `postgres`. La reversa, igual.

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
