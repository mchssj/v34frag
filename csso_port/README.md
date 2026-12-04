# csso_port: los plugins de CMLeague para CS Source Offensive 2.1

Todo lo de CSSO vive acá; lo de v34 (`server/`) no se toca. Plan: [`docs/bitacora/2026-12-03-csso/PLAN.md`](../docs/bitacora/2026-12-03-csso/PLAN.md).

## Qué hay

| Carpeta | Qué es |
|---|---|
| `scripting/` | Los 9 plugins portados, con `csstv/game.inc` (v34 o CSSO según `GetGameFolderName`) |
| `plugins/` | Los `.smx` compilados con el `spcomp` 1.13 del fork |
| `servidor/` | La carpeta `csso/` armada (el fork de Metamod y SourceMod, extensiones, plugins y cfg) para copiar encima, y qué completar en cada servidor |
| `extensions/` | `build_system2.bat` y `build_socket.bat`, y en `bin/` las dos extensiones compiladas |
| `cfg/` | `cfg/csstv/*.cfg` y `cfg/sourcemod/*.cfg` de plantilla (el reporter con `csstv_send "0"`) |
| `pruebas/` | Plugins de prueba (`fase0_*`, `fase1_partida`, `fase2_socket`) y `mock_supabase.mjs` |

## SourceMod en CSSO

El Metamod y el SourceMod oficiales no cargan en CSSO. Se usa el fork `sourcemod-offensive` (SM 1.13.0.7494 + MM 1.12.0.1232), solo **Windows de 32 bits**. Su API de extensiones va de la 9 a la 11, y las System2 3.3.2 y Socket publicadas son de la 8 ("Extension version is too old"), así que se recompilan:

- `extensions\build_system2.bat <carpeta>`: zlib y libcurl estáticos (TLS con Schannel) y System2 contra las cabeceras del fork. Lleva un parche: `GetParentRuntime()->GetDefaultContext()->GetContext()` pasa a `GetParentContext()`.
- `extensions\build_socket.bat <carpeta>`: sm-ext-socket con el `smsdk_ext` del fork y Boost 1.83 (la última con `asio::io_service`). Boost.Thread y Chrono se compilan junto con la extensión, porque el `b2` de la 1.83 no conoce el MSVC 14.5.

Las dos se compilaron con Visual Studio Build Tools 18. En la carpeta de trabajo van `System2`, `sm-ext-socket` (JoinedSenses), `sm-offensive` (clonado con `--recursive`), `zlib-1.3.1`, `curl-8.11.1` y `boostdl\boost_1_83_0`.

## Diferencias de CSSO que cubre el port

- **Armas:** nombres de CS:GO (`glock18`, `hkp2000`, `m4a4`, `ssg08`…); los cuchillos son `knife_*` y el fuego de la molotov es `inferno`. Se normalizan con `Game_NormalizeWeapon`, y las stats tienen 52 armas con los precios de CSSO.
- **`player_death`:** `blind` y `thrusmoke` en lugar de `attackerblind` y `smoke`.
- **`round_end`:** CSSO numera solo sus motivos. `Game_NormalizeRoundReason` los pasa a la numeración de CS:S (la de v34), en el reporter y en el HUD.
- **Sin `m_iClass`** (no hay menú de modelos): el cambio de lado usa solo `ChangeClientTeam`.
- **`FCVAR_DONTRECORD`:** el motor no carga desde un `.cfg` un cvar con ese flag. El token, el webhook y el token del anticheat van sin él en CSSO (`Game_SecretCvarFlags`). Ojo: al cambiar el flag, SourceMod agrega al final del `.cfg` la línea `csstv_server_token ""`, que pisa la de arriba.
- **Granadas:** molotov e incendiaria (munición 16) y decoy (14) en la práctica de granadas y en el reparto de rondas.
- **Anticheat:** desde el agente 0.7.0 y el Bridge 1.7.0 (replanteo 171, en `csgo_port/`) se exige el agente también en CSSO: reconoce `csso_win64.exe` y `csso_win32.exe` junto a su carpeta `csso`.

## Prueba en local (2026-12-03)

Con `node pruebas\mock_supabase.mjs <salida> 8787 27599` (un Supabase falso y un relay del HUD falso) y el reporter apuntado a `http://127.0.0.1:8787/rest/v1/rpc/ingest_server_chunk`:

- System2 y Socket cargan, y los 9 plugins sin errores.
- HTTPS por Schannel: 200 de `www.cloudflare.com`.
- La licencia contra el falso da válida.
- Una partida MR2 y una MR15 con 8 bots: cuchillo, medio tiempo con cambio de lado, fin y envío (5 y 9 partes).
  - El JSON trae `"game":"csso"`, armas de CSSO y motivos en la numeración de v34.
- El HUD manda por UDP al relay falso (17 paquetes en 20 s).

**El servidor local de CSSO queda con `csstv_send "0"` y sin URL:** nada de esto le escribe a la base real.

## Falta

1. Base: el replanteo 168 quedó en `csgo_port/supabase/168_juegos.sql` y sirve para CSSO y CS:GO (ver `csgo_port/README.md`). Necesita el visto bueno de Daniel.
2. API y web: `csgo_port/web/168_juegos.patch` (selector de juego, Administración › Servidores y ranking por juego).
3. El launcher (abrir CSSO). El agente 0.7.0 ya reconoce CSSO (replanteo 171, en `csgo_port/`): falta publicarlo y aplicar el 171.
4. Los íconos de las armas nuevas en el relay del HUD (`hud/relay/public/`).
5. El servidor de producción (Windows), el manual, términos y la documentación de la bitácora.
