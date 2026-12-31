# Arreglos de las primeras partidas de CS:GO: guía de implementación

## Estado

**Desplegado en el CS:GO #1 el 2026-12-31 (06:42 UTC), probado antes con bots.** API (manual) y web, `6f53afd2`, el mismo día a las 17:06 UTC. Falta el changelog. Falta verlo con jugadores (colores en pantalla, preferencia guardada, la R).

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/plugins/csstv_reporter.smx` | `2.14.3-juegos`: el TAB. Incluye lo de la `2.14.1` y la `2.14.2`, que el CS:GO #1 todavía no tenía |
| `csgo_port/plugins/csstv_qol.smx` | `1.6.1-juegos`: colores |
| `csgo_port/plugins/cml_skins.smx` | `1.4.0`: variantes |
| `csgo_port/plugins/csstv_sell.smx`, `csstv_pedir.smx` | Nuevos, `1.1.0-juegos` |
| `csgo_port/plugins/cml_anticheat_bridge.smx` | `1.4.3-juegos`: no le avisa a quien todavía está cargando el mapa |
| `live.cfg`, `warmup.cfg`, `gamemode_competitive_server.cfg` (los dos juegos de cfg) y `gamemode_competitive2v2_server.cfg` | Tiempos |

Compilados con `spcomp` 1.12.0.7264, sin avisos.

## Pruebas

### Hechas

- Precio y lado de las 34 armas, comparados con `items_game.txt` del juego: iguales.
- El problema del TAB, con los `backup_roundNN.txt` del CS:GO #1 contra la partida `194894ae-…` de la web. Jugadores con más diferencia:

| Jugador | Reales (bajas/muertes) | TAB al final |
|---|---|---|
| kyanSSJ | 27/16 | 11/17 |
| daniloev | 23/20 | 23/10 |
| TakuMilos | 17/23 | 7/12 |

**No se encontró por qué** el juego pierde unas veces las bajas y otras las muertes. El arreglo no depende de eso: el TAB se vuelve a poner cada segundo. Las líneas `[TAB]` del log sirven para verlo.

### Con bots en el servidor local (2026-12-31)

`E:\csgo_ds` con `sv_lan 1`, 12 bots, `mock_supabase.mjs` en el puerto 54321 y los scripts de [`pruebas/`](pruebas/) (`python <script> <carpeta de rc.py y tab.test.py>`, con `cml_prueba.smx` y las compilaciones `SELL_DEBUG=`, `PEDIR_DEBUG=` y `CSSTV_DEBUG=1`).

| Qué | Resultado |
|---|---|
| TAB con el reporter anterior | Al cambiar de lado se pierden MVP y puntos. Las bajas y muertes **no** se perdieron con bots: solo pasó con jugadores |
| TAB con la `2.14.3` | Idéntico después del cambio de lado y de `!rr`. Borrando bajas, muertes, asistencias, MVP y puntos a propósito, vuelve en menos de 1,3 s |
| Colores | En el servidor, 5 distintos por equipo, conservados al cambiar de lado; el sexto queda sin color. Antes valían -2 |
| Compra | `mp_buytime` 20 en vivo: a los 18,5 s compra y a los 20,5 s no |
| Ronda | `mp_roundtime_defuse` 1.92 |
| Variantes | `!usp` y `!p2000` cambian en el freezetime y al reaparecer; `!m4a1` descuenta 2900 y `!m4a4` 3100; con skin sale con la suya |
| `!sell` | M4A1-S con skin, M4A4, chaleco, kit, Zeus, granadas y `!sell all`: devuelve lo exacto. A los 3 s vende y a los 6 s no |
| Pedir | Pedido y pago simulados: llega la AWP y paga el compañero |
| Partida completa | Termina y se envía; sin errores de los plugins |

### La skin del dueño (`cml_skins` 1.4.1, subida al CS:GO #1 el 2026-12-31, 06:57 UTC)

Pedido por Daniel después del despliegue. Con la `1.4.0`, soltar un arma ajena y volver a agarrarla le ponía la skin propia, y un arma ajena sin skin la recibía en la ronda siguiente. Con la `1.4.1` no pasa en ninguno de los casos, y las armas propias se siguen actualizando (`pruebas/skin.test.py` y `skin2.test.py`).

### Colores, `!m4` y cuándo se eligen (2026-12-31, 17:31 UTC, en el CS:GO #1)

`cml_skins` 1.5.0, reporter `2.14.4-juegos` y `sv_competitive_official_5v5 1`. Respaldo en `respaldo-csgo1-2026-12-31\b`.

- Con bots, `pruebas/m4.test.py`: 19 comprobaciones (compra con 2900 y 2899, `!sell`, precio por el menú, rechazo en la segunda ronda, primera ronda de la segunda mitad).
- Daniel, en el servidor local: con la variable se ven los colores; muerto no se ve a través de las paredes. En el CS:GO #1, la elección sigue guardada al volver a entrar.
- El CS:GO #1 arranca con `-nobots`: ahí no se pueden agregar bots.

### Falta, con jugadores

1. La **R** y la **E** con dos personas (los bots no aprietan teclas).
2. El TAB en una partida entera, con la bomba, y el 2 vs 2 (colores incluidos).

## Despliegue (hecho el 2026-12-31 en el CS:GO #1)

Por la API del panel, vacío y sin sala, con la confirmación de Daniel. Los 10 archivos se verificaron byte a byte y se cargaron con `changelevel`, sin reiniciar. Cargaron las versiones nuevas, sin errores. Respaldo de lo anterior: `E:\csgo_ds\respaldo-csgo1-2026-12-31`. La web, después; falta el changelog.

Solo CS:GO #1 (`38935e89`), por la API del panel. La raíz de la API ahora es `/`, con el juego en `/csgo/`. Los de v34 (#1 a #4) no llevan nada de esto.

1. Vacío, sin sala y con la confirmación de Daniel.
2. Respaldar y subir los 6 `.smx` a `addons/sourcemod/plugins/`, y `live.cfg`, `warmup.cfg` y los dos `gamemode_competitive*_server.cfg`.
3. Cambiar de mapa. Los plugins nuevos cargan con el cambio de mapa.
4. `sm plugins list`, sin `errors_*.log` nuevos, y `plugin_version` `2.14.3-juegos` en la base.
5. Web (manual y privacidad) y changelog.

## Las demos del CS:GO #1 no se subían (2026-12-31)

Se graban bien: las 4 de esa noche están en el servidor. El Worker `v34frag-demos` no las bajaba por dos motivos:

1. No tiene `PTERO_KEY_38935e89`. Las pasaba a la cola de SFTP, y el VPS tampoco tiene ese servidor: a los 6 intentos quedan como `missing`.
2. Buscaba en `/cstrike/csstv_demos`, y ahí están en `/csgo/csstv_demos`. Ahora la carpeta puede ser distinta por servidor (`DEMO_DIR_<panel_server_id>` en `wrangler.toml`).

Probado sin subir nada: con el código nuevo y la key del panel lista las 4 y la descarga llega con su tamaño. El SFTP de ese servidor rechazó el usuario de siempre con `.38935e89`; no hace falta con la API.

**Desplegado el 2026-12-31 (15:53 UTC)**, versión `f0e1ce06`, con el secreto `PTERO_KEY_38935e89` (la misma key, `SFTP_CSS_API_KEY`).

### Las demos de los juegos que no son v34 van a otra cuenta (Daniel, 2026-12-31): desplegado

| | v34 | CS:GO (y CS:S de Steam o CSSO, si se suman) |
|---|---|---|
| Worker | `v34frag-demos` (`wrangler.toml`) | `v34frag-demos-csgo` (`wrangler.csgo.toml`) |
| Cuenta de Cloudflare | Agus (`fedc1b83…`) | Daniel (`f9aab74b…`) |
| Bucket | `csstv-demos` | `csstv-demos-csgo` |
| Tope | 10 GB | 60 GB, compartido entre esos juegos (unos 0,90 USD al mes) |
| Plazo del bucket | 40 días (la web dice hasta 90) | 90 días |

- El código es el mismo. `ONLY_SERVERS` y `SKIP_SERVERS` reparten los servidores. La web sigue con un solo link: el Worker de v34 redirige las descargas de los demás juegos (`OTHER_DEMOS_URL`).
- Los clips siguen en la cuenta de Daniel con su propio tope de 10 GB.
- Secretos del nuevo: `DEMO_WORKER_TOKEN` (el mismo), `PTERO_KEY_38935e89` y `ADMIN_KEY` (`CSGO_DEMOS_ADMIN_KEY` del `.env`). Al de Agus se le quitó `PTERO_KEY_38935e89`.
- **Servidor nuevo de otro juego:** su `panel_server_id` en `ONLY_SERVERS` y en `SKIP_SERVERS`, `DEMO_DIR_<id>` y el secreto `PTERO_KEY_<id>`.
- Probado: `/run` y `/trim` responden, la redirección funciona y una demo de v34 se sigue bajando. Las 4 demos del 2026-12-31 se reintentaron y subieron completas a las 17:01 UTC.

## En qué se apartó del plan

Se sumó el arreglo del Bridge. Queda pendiente el changelog.

## Incidentes durante las pruebas

- En el log del CS:GO #1, `cml_anticheat_bridge` está cargado (la documentación decía `disabled/`) y dio un error: `PrintToChat` a un jugador que todavía no había entrado (`Enforce`, línea 304). El error cortaba antes de programar la revisión siguiente. Corregido en la `1.4.3-juegos`: espera a que entre. El de v34 (`server/`) tiene el mismo código y no se tocó.
- El primer intento de levantar el servidor local se cerró mientras cargaba el mapa, no se sabe por qué. Al segundo cargó bien, varias veces.
- Ese día hubo varios `csstv_loadout` y `csstv_mm_poll` cortados a los 15 s, y dos con `statement timeout`. No se tocó.

## Cómo revertir

Volver a subir los `.smx` y cfg del respaldo, borrar `csstv_sell.smx` y `csstv_pedir.smx`, y cambiar de mapa.
