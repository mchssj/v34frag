# Servidor #4 en Garrys Host: guía de implementación

## Estado

**En línea desde el 2026-12-06 (18:34 UTC).** Daniel lo reinició dos veces desde el panel del host: en la primera, `clientmod_deathnotice` parcheó el evento y pidió reiniciar, como en el #2 y el #3.

## Qué se hizo

| Hora local | Paso | Resultado |
|---|---|---|
| | SFTP con `sftp` de OpenSSH, contraseña por `SSH_ASKPASS` y clave del host con `ssh-keyscan` (puerto 8822) | Conecta. La raíz es `45.235.98.247_27090/` (el `cstrike/`) |
| | Respaldo de `addons/`, `cfg/`, `mapcycle.txt`, `maplist.txt` y `motd.txt` en el scratchpad de la sesión | 20 MB |
| | Fila "CM League #4" en `game_servers`, en una transacción con `lock_timeout` de 3 s | `094f1dce-…`. Token y clave del HUD al `.env` sin mostrarlos |
| | Carpeta armada ([`pruebas/plan.py`](pruebas/plan.py) arma el lote: solo lo que falta o cambia) | 109 archivos. Los 8 que se pisan quedan en el servidor como `.bak_original`: `admin_groups.cfg`, `admin_overrides.cfg`, `admins_simple.ini`, `autoexec.cfg`, `server.cfg`, `mapcycle.txt`, `maplist.txt` y `motd.txt` |
| | Subida por SFTP | Los 109 con el mismo tamaño que la copia local |
| | `PERMITIDOS="190.104.34.3 45.235.98.247"` y `sudo bash /srv/cmleague/solo-cloudflare.sh on` (copia previa `solo-cloudflare.sh.antes_srv4`) | `ufw` deja entrar a `45.235.98.247` en 80/443 y 27500-27519/udp |

## Pruebas hechas

- Consulta UDP (A2S) al `27090`: responde, con la configuración de fábrica ("cssv34 Server By Garryshost", `de_dust2`).
- Consulta UDP al `27091` (SourceTV): sin respuesta. Antes del reinicio es esperable, porque `tv_enable` recién entra con el `server.cfg` nuevo.
- RCON por TCP al `27090`: no conecta desde afuera.
- Tamaño de cada archivo subido contra la copia local: 0 diferencias.
- **No se probó todavía:** que carguen Stripper y los plugins, que el reporter valide el token, el matchmaking, el HUD ni un mix.

## Después del reinicio (2026-12-06)

- **Log de SourceMod:** `Licencia: válida · CM League #4 · no vence` y `csstv_hud` enviando a `relay.cmleague.lat:27503`. En `errors_*.log`, solo el aviso de `CM_PickupWeapon`, que el #1 también tiene.
- **`csstv_perf`:** tickrate 100, `fps_max 600` y tasas 100/101, como el #1.
- **Base:** `plugin_version` 2.13.3 y `mm_server_state.last_poll_at` al día: toma salas.
- **SourceTV:** `SourceTV broadcast active` y el `27091` responde por UDP.
- **La IP de salida es `45.235.98.246`** (`last_ip`), no la `.247` por la que se entra. Se sumó a `PERMITIDOS` del firewall del VPS. Sin jugadores no hay paquetes del HUD que mirar: el #1 también figura en 0/s en el relay.
- **No se pudo confirmar Stripper:** no deja rastro en la consola, y sin RCON no se puede correr `meta list`.
- Cosas sin importancia en `console.log`: los `Unknown command` de los cvars de ClientMod del primer `server.cfg` (antes de que cargue SourceMod; después los reconoce, salvo `se_falldamage_punch`), `mp_round_restart_delay` y `sv_hegrenade_damage` (no existen en v34), y algún `say` que KACR bloquea por un carácter.

## ProtectCMDS cambiaba los SteamID (2026-12-06)

- Daniel (daniloev) entró y no tenía acceso a los comandos de admin. En `console.log`: `eSTEAMATiON assigned STEAM_0:0:875046575` y enseguida `[ProtectCMDS] [STEAM_0:0:875046575] changed to [STEAM_0:1:889844570]`. La extensión del host `protectcmds.ext.so` le cambia el SteamID a cada jugador. Eso rompe los admins, y también las estadísticas, el ELO, los baneos y el `!claim`.
- Se movieron `protectcmds.ext.so` y `protectcmds.autoload` a `addons/sourcemod/extensions/disabled/`. Como es una extensión, deja de correr recién con el reinicio.
- En la base quedaron solo dos filas con el ID falso (`76561199739954869`): una en `player_connections` y otra en `player_ips`. No hubo fichas, partidas, `!claim` ni baneos.
- **Comprobado tras el reinicio (18:55 UTC):** ya no aparece ProtectCMDS. El log dice `assigned STEAM_0:0:875046575` y `clientmod.smx` autentica a Daniel con ese ID. La base registra `76561199710358878` (el suyo) y Daniel tiene admin. El HUD llegó al relay (`hud_seen_at` 18:56 UTC) y Daniel vio el humo de ClientMod.
- **Regla para servidores nuevos:** antes de abrirlos, revisar en `console.log` que el SteamID que asigna el emulador sea el mismo que usa SourceMod, y sacar cualquier extensión del host que lo cambie.

## Demos del #4 (2026-12-06, con permiso de Daniel)

- El Worker de demos no puede bajarlas, porque el #4 no tiene panel Pterodactyl: las pasa a la tarea de SFTP del VPS (`demo_fallback`). Esa tarea buscaba siempre en `/cstrike/csstv_demos`, y el host no deja crear un enlace `cstrike`.
- **Código:** `SftpServer.dir`, opcional, en `web/backend/src/jobs/demos-sftp.ts`. Si el servidor la tiene, se usa en lugar de `DEMO_DIR`; `parseServers` la valida. Dos pruebas nuevas en `test/unit/demos-sftp.test.ts` (18 de 18).
- **VPS, en caliente:** se compiló solo `demos-sftp.mjs` con las opciones de `scripts/build.mjs`; difiere del desplegado solo en esas líneas. Se instaló en `/srv/cmleague/api/current/` (release `831b372b6fdc-local12050142`), con respaldo `demos-sftp.mjs.antes_srv4`. sha256 `289dc107…`.
- **Credenciales:** `garrys-4127` en `/etc/cmleague/demos-sftp.json`, con `dir` `/45.235.98.247_27090/csstv_demos` y huella `SHA256:CfxZjsvE…` (comprobada desde el VPS). Respaldo `demos-sftp.json.antes_srv4`.
- **Base:** `game_servers.panel_server_id = 'garrys-4127'` en la fila del #4.
- La tarea corrió después del cambio sin errores (cola vacía).
- **Importante:** el próximo `desplegar.sh api` pisa `demos-sftp.mjs`. Este cambio tiene que estar en el árbol desde el que se despliega (commit en `main`), o se pierde.

## ProtectCMDS de vuelta, sin el hash de SteamID (2026-12-06)

- En el primer mix con 10 jugadores (`srv4-20261206T162311-3019`, cancelado por Daniel 0-2) hubo tirones (ticks de hasta 460 ms) y pérdida de entrada en todos a la vez. El soporte de Garrys Host dijo que no era un DDoS sino un exploit: unos pocos paquetes que el servidor procesa mal y lo cuelgan. Contra eso está ProtectCMDS.
- ProtectCMDS se configura por módulos en `addons/sourcemod/data/protectcmds/protectcmds.ini`. El que cambiaba los SteamID es `SteamIDHashing`: los pasa por un hash con una sal propia del servidor (`protectcmds_steamid_salt.dat`). Con eso, un `!claim` le habría sumado a cada ficha un SteamID que solo existe en el #4, y el ELO, los baneos y el anticheat de los otros servidores no lo reconocerían.
- Se puso `steamidhashing_enable=0` (copia previa `protectcmds.ini.antes_sin_hash`) y la extensión volvió a `extensions/`. Siguen prendidos `BlockCmds`, `FilterPacket`, `GamePacketFix`, `GameStats`, `VACPatch` y el actualizador del host.
- Comprobado tras el reinicio (17:06, hora del servidor): ProtectCMDS cargado, `eSTEAMATiON assigned STEAM_0:0:875046575` sin `changed to`, y `clientmod.smx` y el reporter reconocen a Daniel con su SteamID real.

## Lo que falta

1. ~~HUD~~ Llega desde el 2026-12-06 (18:56 UTC).
2. Confirmar Stripper (por ejemplo, que no haya niebla en un mapa que la tenga).
3. Un mix o una sala de prueba.
4. Demos: ver que la demo del primer mix del #4 llegue a R2 (`demo_status = 'uploaded'`) y que salgan los clips.
5. Admins: el 2026-12-06 se compararon con los roles de la web y se sumaron KilluaZ (admin, `99:z`) y Cypee-THOR (moderador, `@Moderador`); copia previa `admins_simple.ini.antes_staff`. Entran en el próximo cambio de mapa (sin RCON no hay `sm_reloadadmins`). Quedan por decidir Juanma, que en la web es soporte y acá sigue en `@Moderador`, y `STEAM_0:0:797529184` (`99:z`), que no tiene ficha. Comparar igual con el #1 cuando MVZG vuelva.
6. `se_falldamage_punch`: subir la versión de `clientmod.smx` que tenga el #1 (o la última de la ClientMod API).

## Despliegues desde ahora

Todo plugin o cambio de configuración va a #1, #2, #3 **y #4**, en la misma tanda. El #4 solo por SFTP; para que cargue un plugin nuevo hace falta un cambio de mapa o el panel del host.

## Cómo revertir

- **Servidor:** volver a poner los `.bak_original` en su lugar y borrar lo subido (lista en el lote). El respaldo completo de la sesión es temporal: no se guardó en el repo.
- **Base:** `update game_servers set active = false where id = '094f1dce-c3b8-4f5c-bfeb-28daa5ea09c0';` (no tiene partidas: también se puede borrar).
- **VPS:** `PERMITIDOS` sin `45.235.98.247` en el script y `sudo bash /srv/cmleague/solo-cloudflare.sh on`, o volver a `solo-cloudflare.sh.antes_srv4`.
