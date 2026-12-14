# El port de CS:GO al día con main: guía de implementación

## Estado

Hecho y probado en copias el 2026-12-06, en la rama `feat/csgo-port` (sale de `main` `9ae02fd8`, un commit, sin push). **No se aplicó nada** a la base, la web ni los servidores. Faltan recompilar los `.smx` con SourceMod 1.12 y `cargo check` del launcher.

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/` | Lo de `kyan/csgo` puesto al día, sin binarios (ver la documentación, "Sin binarios en el repo") |
| `csgo_port/supabase/178_*.sql` a `182_*.sql` y sus inversas | Los 168 a 172 de Kyan, renumerados. El `179` cobra en puntos las skins y los stickers |
| `csgo_port/web/*.patch`, `csgo_port/launcher/*.patch` | Rehechos sobre el `main` de hoy. Nuevos: `manual_y_legales.patch` y `hud_armas_csgo.patch` |
| `csgo_port/agent/agente_0.7.3_juegos.patch` | Antes `agente_0.7.0_juegos.patch`, sobre el agente 0.7.2 |
| `csgo_port/scripting/` | Con la 2.13.2 y la 2.13.3 del reporter de `main`, y versiones `-juegos` |
| `csgo_port/servidor/armar.sh` | Nuevo: baja Metamod y SourceMod y pone lo nuestro encima |
| `csgo_port/.gitattributes` | Nuevo: `*.patch -text` |
| `csgo_port/README.md`, `csgo_port/servidor/README.md` | Al día con `main`, orden para aplicar, lo que falta, precios en puntos y tokens |
| `docs/bitacora/2026-12-03-csgo-*`, `2026-12-03-anticheat-csgo-y-csso` | Las carpetas de Kyan, con números y versiones nuevos y una nota sobre los puntos (los `PLAN.md` y las salidas viejas, sin tocar) |
| `docs/bitacora/2026-12-06-csgo-al-dia/` | Esta carpeta y `pruebas/prueba_skins_con_puntos.sql` |
| `docs/bitacora/README.md` | Las filas de las tres carpetas de Kyan y la de esta |

Lo de 32 bits que traía `kyan/csgo` fuera de `csgo_port/` (agente 0.6.2, replanteo `167`) no se trae: `main` ya tiene la versión definitiva (agente 0.7.1, replanteo `168`).

## Despliegue

No hubo. El orden para aplicar está en `csgo_port/README.md`, "Orden para aplicar".

## Pruebas

### Base (Supabase local de Docker, en una base aparte)

La base `postgres` de la Supabase local no se tocó: se copiaron sus esquemas `public`, `extensions` y `auth` a una base nueva, que ya tenía hasta el `177` de `main`, y se borró al terminar.

- Del 178 al 182 y los dos catálogos aplican sin errores.
- Las inversas, del 182 al 178, dejan el esquema `public` idéntico (0 líneas distintas en `pg_dump -s`).
- `pruebas/prueba_skins_con_puntos.sql` (con `assert`): da "todo bien" (`pruebas/salida_prueba_skins_con_puntos.txt`). Comprueba que:
  - sin VIP no se compra una skin;
  - con VIP, la skin se paga con puntos;
  - sin saldo, da "Te faltan N puntos";
  - el sticker también se paga con puntos;
  - el saldo de monedas VIP no se toca;
  - un cosmético VIP de la web sigue en monedas VIP;
  - el servidor recibe la skin puesta, y deja de recibirla al terminar el VIP.
- En la primera pasada (con los números 176 a 180 y sobre la base de entonces), las pruebas de Kyan dieron lo mismo que a él:
  - `prueba_181.sql`, con la lista de hashes del agente vacía, como en su copia;
  - `prueba_skins.sql`, con los campos del 182 de más;
  - `prueba_182.sql`, salvo un título y un `HINT` de Postgres.

  No se volvieron a correr: asumen monedas VIP.

### Plugins

- El reporter recibió los cambios de `main` con `git apply`; solo se rechazó la línea de la versión, que se puso a mano.
- Con el `spcomp` 1.8.0.5963 del servidor v34 compilan los 10 sin errores ni avisos.
- **Los `.smx` no se recompilaron con SourceMod 1.12.**

### Agente

`agent/build.bat` con el parche: compilan `CMLeagueAC.exe`, `CMLeagueAC32.exe` y `CMLeagueAC_test.exe` con `/W4 /WX`. No se probó con CS:GO abierto.

### Web (worktree temporal sobre `main` `9ae02fd8`, con todos los parches)

- API: `tsc` sin errores, 779 pruebas unitarias y el build, que arma el manual con sus 90 páginas (los links están bien).
- Web: `tsc -b` sin errores, ESLint sin errores en los archivos cambiados y 241 pruebas: tienda (con "precio en puntos" en los stickers), legales, ranking, matchmaking, Administración › Servidores, anticheat y `launcher.test.ts`.

### `armar.sh`

Corrió completo contra las URLs reales: el `curl` falso de la prueba no se usó, porque el `PATH` con formato de Windows no lo toma Git Bash. Bajó Metamod y SourceMod y dejó:

- los 10 `.smx`, con el Bridge en `disabled/`;
- System2, Socket y PTaH, con su gamedata;
- `FollowCSGOServerGuidelines` en `"no"` (venía en `"yes"`);
- los cfg y `metamod.vdf`.

Lo bajado se borró. Linux no se probó.

### Con un cliente de verdad (2026-12-08 y 2026-12-10, Windows)

Servidor dedicado de CS:GO (`app_update 740`, 1.38.8.1) en `E:\csgo_ds`, armado con `armar.sh`. SourceMod se bajó a mano: Windows Defender marca el zip oficial como `Trojan:Win32/Suschil!rfn`, y Daniel lo permitió. De ahí sale `ARCHIVOS` en `armar.sh`. Los `.smx` se compilaron con su `spcomp` 1.12.0.7264.

- **Base:** los replanteos 178 a 182 y los catálogos aplicados a la Supabase local de Daniel, con un respaldo antes (`pg_dump`). El servidor de prueba, la cuenta `csgo_prueba` (VIP) y las compras se hicieron con `shop_buy` y `set_my_loadout`, como la web. Todo se cobró en puntos.
- **Cliente:** CS:GO Legacy de Daniel. Dos servidores en la misma PC (#1 en el 27016 y #2 en el 27017).

| Prueba | Resultado |
|---|---|
| Cuchillo (Karambit Fade), AK Asiimov con nombre, StatTrak y sticker, AWP Dragon Lore | Se ven en el juego |
| `!ws`: la primera lista agrupa por arma (lo que Kyan había visto agrupado por nombre) | AK-47, M4A4, Karambit y AWP, una vez cada una. No pasa con la versión actual |
| Del servidor a la base: `!ws` › Redline | Se guardó en `game_loadouts` y cambió el arma en la mano |
| De la web a la base y al juego: `set_my_loadout` a la Asiimov | Cambió sola en la ronda siguiente |
| Entre servidores: elegida en el #2, entrar al #1 | La tiene en el #1 |

**Encontrado y corregido (`cml_skins` 1.2.1):**
- Si Steam todavía no validó la cuenta, guardar con `!knife` o `!ws` decía "este servidor no está conectado a la web". Ahora dice que Steam todavía no confirmó la cuenta.
- `cml_skins_pedir` (solo pruebas) recuerda el SteamID para guardar y para la recarga de cada ronda: en LAN el jugador es `STEAM_ID_LAN` y no tiene SteamID64, así que sin eso no pide ni guarda nada solo.

**Solo de la prueba local, no del plugin:**
- `sv_lan 1`: sin token, con `sv_lan 0` no se puede entrar.
- `-ip` con la IP de la red local, porque `127.0.0.1` y la del adaptador de Docker no atienden.
- `+clientport` aparte: si el juego se abre antes, el servidor le pisa el 27005.
- Un arma entregada antes de recargar el plugin no se cambia en la mano hasta tirarla, porque el plugin pierde su lista en memoria. En un servidor real no se recarga en medio de una partida.

**Falta:**
- el StatTrak en una partida en vivo (en el calentamiento no cuenta);
- confirmar a la vista el nombre al inspeccionar (el sticker Crown (Foil) en la Asiimov sí se vio);
- Linux.

### Arreglos de la QA del 2026-12-10

- **Base:**
  - la cadena 178 a 182 y los catálogos aplican sobre una copia de la Supabase local, después de sacarle CS:GO con las inversas;
  - la prueba de skins con puntos da "todo bien";
  - `anon` lee `player_elo_history`;
  - `rarity_rank` y `servers.by_game` responden;
  - la ida y vuelta da 0 líneas distintas.

  En la base local de Daniel se aplicaron los mismos cambios a mano: el `grant`, `rarity_rank`, `mm_my_live` con su respaldo en `replanteo178_funciones`, y los dos mensajes.
- **API:** `typecheck` sin errores y 780 pruebas unitarias. Hay dos nuevas en `shop-csgo-routes.test.ts`: los stickers llegan de a tandas con el total y las rarezas, y los cuchillos no se filtran por arma.
- **Web:** `tsc -b`, ESLint y 268 pruebas de tienda, Jugar, Ranking, Administración › Servidores, Matchmaking y la barra. Hay dos nuevas: el juego elegido (`game.test.ts`) y que los cuchillos se piden sin el arma (`csgo.test.tsx`).
- **Contra la API levantada:**
  - Cuchillos da 19;
  - los stickers llegan 120, en 33 KB (antes 1,9 MB);
  - el ranking y `/me/profile` dan 200;
  - el manual carga.
- **No se volvió a correr `qa-csgo`:** Daniel avisa cuándo.

### Arreglos de la QA del 2026-12-11

- **Base**, en una copia de la Supabase local (`qa_1211`, borrada al terminar):
  - sacar CS:GO con las inversas, aplicar del 178 al 182 con los catálogos y volver atrás deja 0 líneas distintas;
  - `pruebas/prueba_cola_y_juego_del_servidor.sql` da "todo bien": la cola sin servidores y por región, el mensaje del grupo, y el juego de un servidor con partidas, con una sala abierta y sin nada;
  - `prueba_skins_con_puntos.sql` sigue en "todo bien".

  En la base local de Daniel se aplicó lo mismo (`mm_join`, el trigger, sin `admin_set_server_game`, y los 235 nombres), con un respaldo antes.
- **API:** `typecheck` sin errores y 793 pruebas unitarias, 13 nuevas.
- **Web:** `tsc -b`, ESLint y Prettier sin errores en lo cambiado, y 285 pruebas de tienda, Jugar, Ranking, barra, Administración › Servidores, legales y `lib`, 3 nuevas.
- **En el navegador,** a 360, 390 y 1280 de ancho: los tres botones entran, la cabecera no se corre y el orden se lee entero. Con CS:GO, "Buscar partida" queda apagado.
- **Parches:** los 11 de la web aplican desde cero sobre la rama y dan lo mismo que el ambiente probado (0 diferencias).
- **Sin probar:** la cola de punta a punta (pide el anticheat), los avisos de Discord de verdad y el launcher. El catálogo no se regeneró con `catalogo.mjs`: se cambiaron los 235 nombres en los archivos con la misma regla.
- **No se volvió a correr `qa-csgo`.**

### Launcher

Sin probar: en la PC no está Rust (`cargo`).

### HUD

`weaponName('m4a1_silencer')` da "M4A1-S" con el ícono de la M4A1. La AK-47 sigue igual, y la Negev sale con la calavera.

## En qué se apartó del plan

- El `PLAN.md` se escribió con el trabajo ya empezado.
- **Los números:** primero quedaron del 176 al 180. Ese mismo día `main` usó el 176 y el 177, y pasaron al 178-182.
- **Las skins y los stickers con puntos:** lo decidió Daniel después del plan.
- **La rama limpia `feat/csgo-port`** en vez de unir `kyan/csgo`, y `armar.sh` en vez del árbol de SourceMod: también lo decidió Daniel después del plan.
- Se sumó `csgo_port/.gitattributes`.

## Incidentes durante las pruebas

- **`core.autocrlf`:** git pasaba los `.patch` a CRLF al sacarlos y dejaban de aplicar. Se aplicaron sobre el índice (`git apply --cached`), y quedó `csgo_port/.gitattributes`.
- **Los parches sobre el `main` nuevo:** se aplicaron sobre el `main` viejo (`f167e550`) y se pasaron con `git rebase`. Hubo tres conflictos, resueltos a mano:
  - `ShopPage.tsx`: el paginado de **Ver más** de los arreglos de QA, dentro del bloque que no es CS:GO;
  - `web/frontend/.gitignore`: las dos reglas;
  - `admin/servidores.md`: el campo **Juego** y la nota de **Ver en TV**.
- **Configuración del repo:** para apagar `autocrlf` solo en un worktree temporal se prendió `extensions.worktreeConfig` en `.git/config`. Se volvió a apagar.

- **`mm_my_live` rota un momento (2026-12-10, solo en la base local):** el primer reemplazo para `servers.by_game` terminaba en un comentario `--` que se comió la coma de la línea siguiente. La función se creó, pero fallaba al ejecutarse (Jugar no cargaba). Se corrigió al minuto con un comentario `/* */`, que es como quedó en el 178.

## Cómo revertir

Nada está aplicado. Para descartar la rama: `git branch -D feat/csgo-port` (y su worktree). `origin/kyan/csgo` no cambió.

## La tienda de CS:GO de a páginas (2026-12-13)

Pedido por Daniel: que la tienda no cargue al navegador con todas las imágenes de skins y stickers. Va en `csgo_port/web/tienda_csgo_paginas.patch`, después de `stickers_por_skin.patch`.

- **Antes:** "Ver más" iba sumando tarjetas hasta 600 en la misma pantalla y volvía a pedir la lista entera cada vez. El selector de stickers de "Ajustar" traía hasta 600 stickers tuyos con sus imágenes y los filtraba en el navegador. Cada cambio de página volvía a contar las rarezas leyendo los 6945 stickers en la API. Las imágenes de `/csgo/` llegaban con `Cache-Control: no-cache`, y el navegador las volvía a consultar en cada visita.
- **Ahora:**
  - `GET /api/v1/shop/csgo` pagina con `page` y `per` (de 1 a 600, 60 por defecto), como los demás listados, y devuelve `page` y `per`.
  - La tienda y el inventario muestran 60 por página, con **Anterior** y **Siguiente**, y vuelven arriba de la lista al cambiar de página.
  - La lista de la página siguiente se pide antes; es solo texto, y las imágenes se bajan al abrirla.
  - En "Ajustar", tus stickers se buscan en la API, de a 36, con su propio paginado.
  - La elección de skin para un sticker pide solo nombres, sin imágenes.
  - La API guarda en memoria por 10 minutos los conteos por rareza de lo que no depende de la cuenta y el selector de armas.
  - En el VPS, `/csgo/*` lleva una semana de caché (`deploy/vps/Caddyfile`).
- **Lo que pesa:** 60 tarjetas son unos 400 KB de imágenes (de 6 a 7 KB cada una; la más grande, 17 KB), y todas cargan con `loading="lazy"`.
- **Pruebas:**
  - API: `shop-csgo-routes.test.ts`, 15, una nueva sobre las páginas y el caché. `pnpm test` pasa 809.
  - Web: `tsc` y eslint pasan. Las pruebas de la tienda son 60, con una nueva: 60 por página, Siguiente y la página siguiente pedida antes. La suite completa pasa 956.
