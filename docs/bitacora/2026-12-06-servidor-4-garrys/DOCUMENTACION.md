# Servidor #4 en Garrys Host: documentación

## Qué es

Un cuarto servidor de mixes y matchmaking, **CM League #4**, en otra máquina y con otro hosting (Garrys Host). Daniel lo compró el 2026-12-06 porque MVZG, donde están el #1, el #2 y el #3, llevaba más de 24 horas caído. Tiene la misma configuración que el #1, pero armada desde el repo, porque al #1 no se podía entrar.

| Dato | Valor |
|---|---|
| Fila de `game_servers` | `094f1dce-c3b8-4f5c-bfeb-28daa5ea09c0`, "CM League #4", nombre interno "#4 Garrys Host", `mode` `mix`, `listed` |
| Dirección | `45.235.98.247:27090` |
| SourceTV | `tv_port 27091` (no responde: ver "Limitaciones") |
| HUD | `relay.cmleague.lat`, puerto `27503`, clave en el `.env` (`GARRYS_HOST_HUD_KEY`) |
| Reporter | 2.13.3 genérico, tag `srv4`, `csstv_send "1"`, `csstv_mm "1"`, `csstv_claim "1"`, `csstv_demo "1"` |
| Acceso | Solo SFTP: `GARRYS_HOST_*` del `.env`, puerto 8822. La raíz tiene la carpeta `45.235.98.247_27090/`, que es el `cstrike/` |
| Base del juego | srcds v34 de Linux con eSTEAMATiON, Metamod, BufferFix, ProtectCMDS y SourceMod 1.10.0.6490 (los del host) |

```mermaid
flowchart LR
  J[Jugadores] -->|27090| G[CM League #4<br/>Garrys Host]
  G -->|reporter y anticheat<br/>HTTPS| DB[(db.cmleague.lat)]
  G -->|UDP del HUD 27503| R[Relay del VPS]
  DB -->|salas del matchmaking| G
```

## Qué se instaló

- **De la copia de flow (`flow/cstrike/`, que salió del #1 el 2026-10-27):**
  - Stripper, por `addons/metamod/stripper.vdf`, con `global_filters.cfg` y `maps/`.
  - Las extensiones `system2`, `socket` y `soft_detector`.
  - Los plugins de ClientMod (`clientmod`, `clientmod_deathnotice`, `clientmod_emulator`, `CM_PickupWeapon`), KACR (`kacr_eyes_antiwall "0"`), `grenadedrop`, `spectatorswitch`, `SendFileExploitFixV3.3`, `convar_detector` y `soft_detector`.
  - Los admins y el grupo `Moderador` de esa fecha, `server.cfg`, `autoexec.cfg`, `game.cfg` y `motd.txt`.
- **De `server/` en `main`:** todos nuestros plugins (reporter 2.13.3, `csstv_qol`, `coach`, `flash`, `pedir`, `silencer`, `sell`, `allchat`, `calladmin`, `password`, `perf`, `hud`, `cml_anticheat_bridge` y `cml_aimstats`), las cfg de `cfg/csstv/` (con las cuatro `live_*.cfg`) y las de `cfg/sourcemod/`. `Anti_Wallhack_Lite` queda en `disabled/`, como en los otros tres.
- **Mapas:** los 16 del pool activo y del `mapcycle.txt` que el host no traía, unos 293 MB. Salieron del servidor local de pruebas y del cliente de Daniel. Los que estaban en los dos tenían el mismo md5.
- **No se tocaron:** los binarios de Metamod y SourceMod del host, `metaplugins.ini`, las traducciones, `core.cfg`, `languages.cfg`, GeoIP, `adminmenu_*` ni `funcommands.cfg`.

## La base y el VPS

- La fila se creó como `postgres`, por el túnel, con la misma lógica que `admin_create_server`: token `csstv_…` y en la base solo su sha256. Se le agregaron el HUD (`hud_port 27503`, `hud_enabled`, `hud_key` de `hud_new_key()`) y el nombre interno. El token y la clave quedaron en el `.env` (`GARRYS_HOST_TOKEN`, `GARRYS_HOST_HUD_PORT` y `GARRYS_HOST_HUD_KEY`) y en los cfg del servidor.
- `45.235.98.247` se sumó a `PERMITIDOS` de `deploy/vps/solo-cloudflare.sh`, y se volvió a correr `on` en el VPS. El relay del HUD lee los servidores de la base cada 30 segundos: no hubo que reiniciarlo.

## Limitaciones

- **ClientMod:** no hace falta un servidor aparte. Los cvars `se_*` y `clientmod_*` los crea el plugin `clientmod.smx` (ClientMod API). En el primer `server.cfg` del arranque dan "Unknown command", porque se ejecuta antes de que cargue SourceMod; en el siguiente se reconocen todos menos `se_falldamage_punch`, que es de una versión más nueva de la API (la del #1, seguramente).
- **Sin API de panel ni RCON por TCP:** el `27090/tcp` no responde desde afuera. Reiniciar, cambiar de mapa o mirar la consola en vivo se hace desde el panel del host.
- **SourceTV:** `27091` no respondió a la consulta UDP. Hay que ver en el panel del host qué puertos tiene abiertos y si la línea de arranque lleva `-nohltv`.
- **Demos:** se graban en `csstv_demos/`, pero el Worker no las baja (no es Pterodactyl), y la tarea de SFTP del VPS busca `/cstrike/csstv_demos` para todos los servidores.
- **Sin FastDL:** los mapas se bajan del propio servidor, que es lento. La mayoría de los jugadores ya los tiene.
- **Admins:** son los del 2026-10-27. Si después se sumaron moderadores en `admins_simple.ini` del #1, faltan acá.

## Qué cambia para cada rol

- **Jugador y capitán:** hay un servidor más para el matchmaking y los mixes ("CM League #4"). Los comandos son los mismos.
- **Moderador y admin:** el mismo `!calladmin` (dice "CMLeague #4"), los mismos comandos. El #4 aparece en Administración › Servidores.
- **Organizador, soporte y streamer:** sin cambios. El streamer puede elegir el #4 para el HUD.

Las páginas del manual no nombran servidores: no se tocaron.

## Términos y privacidad

Sin cambios: los legales no nombran al hosting de los servidores de juego, y los datos que se guardan son los mismos.
