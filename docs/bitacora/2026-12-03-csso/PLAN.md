# Plan: CMLeague para CS Source Offensive 2.1

> Planeación original. Estado: **propuesta**, pendiente de aprobación. La fase 0 decide si el resto se puede hacer.

Pedido por Kyan el 2026-12-03: llevar nuestros plugins a CS Source Offensive 2.1 (CSSO, de PiMoN) y que CSSO tenga en la plataforma lo mismo que v34, pero aparte: su propio ranking, su propia cola del matchmaking, sus servidores y sus temporadas.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Plugins que se llevan | `csstv_reporter`, `csstv_qol`, `csstv_allchat`, `csstv_calladmin`, `csstv_hud`, `csstv_password`, `cml_anticheat_bridge`, `cml_aimstats` y `csstv_perf` | Los eligió Kyan el 2026-12-03 |
| Plugins que no se llevan (por ahora) | `csstv_sell`, `csstv_pedir`, `csstv_silencer`, `csstv_flash`, `csstv_coach`, `v34_dm`, `v34_retake` y `v34_wingman` | Kyan: "ninguno por ahora" para los de armas. CSSO ya trae M4A1-S y USP-S como armas separadas y la flash al estilo CS:GO. DM, retake y 2v2 son modos que CSSO trae de fábrica (`gamemodes.txt`) |
| Un solo código para v34 y CSSO | El mismo `.sp` detecta el juego al cargar (`GetGameFolderName()`: `cstrike` o `csso`) y elige las tablas de armas y los nombres de campos. **No** hay dos copias del código | Así un arreglo llega a los dos juegos. Un `.smx` compilado con el `spcomp` de 1.10 corre en SourceMod 1.11/1.12 |
| Datos aparte por juego | Columna `game` (`'v34'` / `'csso'`, por defecto `'v34'`) en las tablas que separan ranking, cola, servidores, mapas y temporadas. No se duplican tablas | Todo lo de v34 sigue igual sin migrar datos. La web filtra por juego |
| ClientMod | En CSSO no hay ClientMod. Lo que hoy depende de `CM_GetClientModAuth` ya es opcional y sigue así: sin la API, colores básicos | Ya funciona así cuando `clientmod.smx` no está |
| Anticheat | El agente FRAG tiene que reconocer `csso_win64.exe` / `csso_win32.exe` como el juego. Hasta que lo haga, `cml_anticheat_bridge` corre en CSSO con `exempt` para todos | Sin eso, el bridge echaría a todos |

## 1. El flujo completo

```mermaid
flowchart LR
  J[Jugador CSSO] -->|cola csso| W[Web / API]
  W -->|sala game=csso| S[(Supabase)]
  S -->|servidor game=csso libre| SRV[Servidor CSSO<br/>cssods_win64 + SourceMod]
  SRV -->|resultado + stats| S
  S -->|ELO csso| R[Ranking CSSO]
  SRV -->|UDP HUD| H[Relay HUD]
```

Es el mismo flujo que v34. Lo único nuevo es que cada paso lleva el juego: la cola, la sala, el servidor que la toma y el ELO que se mueve.

## 2. Lo que ya se sabe de CSSO 2.1

Revisado el 2026-12-03 sobre `csso_standalone_2.1.7z`, extraído en `C:\Program Files (x86)\Steam\steamapps\common\Counter-Strike Source\`.

- **Se instala encima de CS:S** (app 240). Trae la carpeta del juego `csso/` (versión `21000000` en `steam.inf`) y `csso_hd/`, más `win32/` y `win64/`.
- **Trae su propio motor**: `win64/engine.dll` y `dedicated.dll`, no los de Valve. El texto `sourcemod.2.tf2.dll` dentro de `engine.dll` hace pensar que es de la rama SDK 2013 / TF2 (64 bits), pero eso no está confirmado.
- **Solo hay binarios de Windows**: `cssods_win32.exe` / `cssods_win64.exe` y los `server.dll`, ningún `.so`. **El servidor tiene que correr en Windows.** Los de MVZG son Linux (Pterodactyl), así que hace falta un servidor Windows o probar con Wine.
- El servidor arranca **siempre con `-insecure`** (lo dicen sus instrucciones). Eso apaga VAC, y es otra razón para el anticheat propio.
- **Eventos** (`csso/resource/modevents.res`): están todos los que usamos (`player_death`, `player_hurt`, `round_*`, `bomb_*`, `player_blind`, granadas…). `player_death` trae de fábrica `assister`, `assistedflash`, `penetrated` y `noscope`. Cambian dos nombres: `blind` (en ClientMod, `attackerblind`) y `thrusmoke` (en ClientMod, `smoke`). Hay campos nuevos: `inair`, `teamkill` y `dominated`.
- **Armas** (`csso/scripts/weapon_*.txt`, precio en `WeaponPrice`): son las de CS:GO. `m4a4` y `m4a1_silencer`, `usp_silencer` y `hkp2000`, `glock18`, `galilar`, `sg553`, `ssg08` (en lugar de `scout`), `tec9`, `cz75a`, `mp7`, `mp9`, `mp5sd`, `bizon`, `mag7`, `nova`, `sawedoff`, `negev`, `revolver`, `molotov`, `incendiarygrenade`, `decoy`, `taser`, `healthshot` y cuchillos con skin (`knife_*`). Ya no existen `m4a1`, `usp`, `glock`, `galil`, `sg552`, `scout`, `tmp`, `mp5navy`, `sg550` y `m3`.
- **Plata**: `mp_startmoney`, `mp_maxmoney`, `mp_afterroundmoney` y `mp_overtime_startmoney` existen. `m_iAccount` está por confirmar en la fase 0.

## 3. Fase 0: viabilidad (antes de todo lo demás)

La pregunta es si Metamod:Source y SourceMod cargan sobre el motor de CSSO.

1. Instalar en la PC de Kyan Metamod:Source 2.0 y SourceMod 1.12 (las dos de 64 bits) dentro de `csso/addons/`. Lo baja e instala Kyan: es software nuevo en la máquina.
2. Arrancar `cssods_win64.exe -game csso -insecure +map de_dust2` y revisar `meta version`, `sm version`, `sm exts list` y `sm plugins list`.
3. Ver qué extensiones fallan. `sdktools` y `sdkhooks` dependen de la gamedata por carpeta de juego, y `csso` no figura en la de SourceMod. Si fallan, se arma `gamedata/*.games/custom/csso.txt` con los offsets que hagan falta.
4. Cargar un plugin mínimo que enganche los eventos del punto 2 y lea `m_iAccount`, `m_iHealth` y `m_ArmorValue`.
5. Probar lo mismo con `cssods_win32.exe` por si la de 64 no anda.

**Si SourceMod no carga**, el plan se para: no hay forma de llevar los plugins sin escribir un plugin de servidor propio (C++ contra el SDK de CSSO), y eso es otro requerimiento.

## 4. Plugins

| Plugin | Qué cambia en CSSO |
|---|---|
| `csstv_reporter` | Tabla de armas para las stats (nombres nuevos). Manda `game` en cada resultado. Sin ClientMod: colores básicos |
| `csstv_qol` | Equipamiento y práctica de granadas con las armas de CSSO (`molotov`, `incendiarygrenade`, `decoy`) |
| `csstv_hud` | Lee `blind` / `thrusmoke` en CSSO. Los íconos de armas nuevas en el relay (`hud/relay/public/`) |
| `cml_aimstats` | Agrupar las armas por tipo con los nombres nuevos |
| `csstv_allchat`, `csstv_calladmin`, `csstv_password`, `csstv_perf` | Probar que anden. `csstv_perf` sostiene `fps_max`, que puede no existir o portarse distinto |
| `cml_anticheat_bridge` | Que el agente reconozca el ejecutable de CSSO (ver Decisiones) |

Las tablas de armas van en un include nuevo, `csstv/game.inc`, con `Game_IsCSSO()` y la lista de armas de cada juego. `.smx` genérico, el mismo para v34 y CSSO.

## 5. Base de datos (replanteo `168_csso.sql`)

- `game_servers.game`, `matches.game` (o la tabla de mixes que corresponda), `mm_queue.game`, `mm_lobbies.game`, `map_pool.game`, `mm_mode_settings` / `mm_mode_maps` por juego y `seasons.game`.
- `player_elo`: la clave pasa de `(player)` a `(player, game)`, y todos arrancan con 1000 en CSSO.
- Las funciones del matchmaking (armar sala, asignar servidor, cerrar resultado y mover ELO) filtran por `game`. El reporter manda el juego y la base lo valida contra el del servidor.
- Las vistas de ranking y temporada filtran por `game`.
- Va en `feat/frontend-fase-1` y `feat/mm-claim-en-sala`, como todo lo del matchmaking.

## 6. API y web

- Parámetro `game` en ranking, temporadas, cola y perfiles (`v34` por defecto, así no se rompe nada).
- Un selector de juego en la web (cola, ranking, temporada y perfil), que se recuerde por usuario.
- Administración › Servidores: elegir el juego del servidor.
- Launcher: abrir `csso_win64.exe` en lugar de ClientMod cuando la sala es de CSSO.

## 7. Manual, términos y privacidad

- Manual: `jugador/buscar-partida.md` (elegir juego), una página nueva `jugador/instalar-csso.md` y `admin/servidores.md` (el juego del servidor).
- Términos y privacidad: el ranking y la cola de CSSO son datos nuevos que se publican igual que los de v34. Se revisa al terminar.

## 8. Requisitos antes de empezar

- Que Kyan instale Metamod:Source 2.0 y SourceMod 1.12 en `csso/addons/` (fase 0).
- Un servidor Windows (o confirmar con MVZG si pueden dar uno, o si Wine sirve) para producción.
- Saber si Daniel aprueba el cambio en la base (`game` en las tablas del matchmaking).

## 9. Orden de implementación

1. Fase 0 en la PC de Kyan. Si SourceMod no carga, se para acá.
2. `csstv/game.inc` y `csstv_reporter` con las armas de CSSO, probado en el servidor local de CSSO con `csstv_send 0`.
3. El resto de los plugins, de a uno.
4. Replanteo `168_csso.sql` y las funciones del matchmaking, probado contra una copia de la base.
5. API y web (selector de juego).
6. Launcher y agente del anticheat.
7. Servidor CSSO de producción, con su fila en `game_servers` y en la lista de servidores de `CLAUDE.md`.
8. Manual, términos, `DOCUMENTACION.md`, `GUIA_IMPLEMENTACION.md` y `CHANGELOG_DISCORD.txt`.
