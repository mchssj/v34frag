# El port de CS:GO al día con main: documentación

## Qué hace

Deja `csgo_port/` (rama `kyan/csgo`) listo para aplicarse sobre el `main` del 2026-12-06, sin cambiar lo que hace el port. Kyan lo armó sobre el `main` del 2026-11-28; desde entonces, `main` usó los números de replanteo y las versiones del agente que tomaba el port, y cambiaron el reporter, la web y el launcher.

Nada se aplicó a la base de producción, a la web ni a los servidores.

```mermaid
flowchart TD
  M[main 2026-12-06<br/>replanteos hasta el 177, agente 0.7.2, reporter 2.13.3] --> B[Base: 178 a 182]
  M --> P[Plugins: copia de csgo_port con 2.13.2 y 2.13.3]
  M --> A[Agente 0.7.3]
  M --> W[Parches de web, launcher, manual, legales y HUD]
  B --> L[Listo para aplicar con el visto bueno de Daniel]
  P --> L
  A --> L
  W --> L
```

## Números de replanteo

| Kyan | Ahora | Qué es |
|---|---|---|
| 168 | `178_juegos` | Varios juegos: modos, servidores, partidas y ELO por juego |
| 169 | `179_cuchillos_y_skins` | Cuchillos y skins en la tienda |
| 170 | `180_elo_por_juego` | El ELO de CSSO y CS:GO en la ficha y los avisos |
| 171 | `181_anticheat_juegos` | El anticheat exige el juego del servidor |
| 172 | `182_nombre_stattrak_stickers` | Nombre, StatTrak y stickers |

`main` usa hasta el `177` (`176_reportes_con_aviso` y `177_ip_solo_sala`, del 2026-12-06): por eso empiezan en el 178. En una primera pasada de este mismo día habían quedado del 176 al 180, y `main` ocupó esos dos el mismo día. Si `main` vuelve a usar alguno antes de aplicarlos, se corren al siguiente libre.

Cambia el número en los archivos, las tablas de respaldo (`replanteo178_funciones`…), los mensajes de error, las inversas, los scripts de prueba y los README. Los `PLAN.md` de Kyan y las salidas viejas de las pruebas quedan como estaban, porque son historia.

Los replanteos modifican las funciones vivas con `pg_temp.reemplazar`: buscan un fragmento y lo cambian, y fallan si no lo encuentran. Por eso se probaron sobre el esquema de hoy. De lo que cambió `main`, solo `ac_heartbeat` (replanteo `168` de 32 bits) la toca también el `181`, y sus fragmentos siguen ahí.

## Versiones

| Qué | Kyan | Ahora | Base en main |
|---|---|---|---|
| Reporter | 2.15.0 | `2.13.3-juegos` | 2.13.3, con los arreglos de la 2.13.2 (bloqueos de KACR) y la 2.13.3 (el capitán del veto elige el lado) |
| Bridge del anticheat | 1.7.0 | `1.4.1-juegos` | 1.4.1 |
| `csstv_hud` | 1.3.0 | `1.1.0-juegos` | 1.1.0 |
| `csstv_qol` | 1.8.0 | `1.6.0-juegos` | 1.6.0 |
| `csstv_allchat` | 1.1.0 | `1.0.2-juegos` | 1.0.2 |
| `csstv_calladmin` | 1.2.0 | `1.1.0-juegos` | 1.1.0 |
| `cml_aimstats` | 1.0.2 | `1.0.1-juegos` | 1.0.1 |
| `csstv_password` | 1.1.0 | `1.1.0-juegos` | 1.1.0 |
| `cml_skins` | 1.2.0 | 1.2.0 | No existe en main |
| Agente | 0.7.0 (sobre 0.6.2) | `0.7.3` (sobre 0.7.2) | 0.7.2 |

La regla: la versión de `main` de la que parte la copia, más `-juegos`. Cuando `main` cambia un plugin, se le aplica el mismo cambio a la copia y cambia la base (`2.13.4-juegos`). Nadie compara la versión del reporter: solo se muestra en Administración › Servidores.

Con el agente 0.7.2 o anterior, un servidor de CS:GO o CSSO responde `game_not_seen` (`AC-2`): esos agentes no mandan `csgo` ni `csso` en el latido.

## Parches

Se rehicieron sobre `main` y entran en orden (el orden está en `csgo_port/README.md`, "Orden para aplicar"):

- `tienda_csgo_imagenes.patch` tocaba `web/.gitignore`, que no existe en `main`: `public/csgo/` pasa a `web/frontend/.gitignore`.
- `launcher/game.rs.patch` y `lib.rs.patch` apuntaban a una carpeta de la PC de Kyan y no entraban por los clips de `main`. `game_running()` (la bandeja y Discord) ve ClientMod, CS:GO o CSSO; los clips siguen solo con ClientMod.
- Nuevos: `manual_y_legales.patch` y `hud_armas_csgo.patch`.
- `csgo_port/.gitattributes` deja los `.patch` sin conversión de fin de línea: con `core.autocrlf`, git los pasaba a CRLF al sacarlos y dejaban de aplicar.

## Skins y stickers: solo VIP, con puntos

Decisión de Daniel (2026-12-06): las skins y los stickers de CS:GO siguen siendo **solo VIP**, pero se pagan **con puntos**, no con monedas VIP. Así el VIP pago da acceso, pero no se venden skins de Valve una por una con algo que se compra con plata.

- **Base:** siguen siendo `vip_only` con su precio en `vip_price`, así que `can_use_item`, las restricciones y los mensajes de "siendo VIP" no cambian. El `179` le suma a `shop_buy` que un artículo VIP **de juego** (`game` no nulo) cobra ese `vip_price` en puntos (`currency = 'points'`). Lo VIP de la web (avatares animados, marcos VIP…) sigue en monedas VIP. Los catálogos no cambian.
- **Web:** la tienda de CS:GO muestra el precio en puntos y descuenta del saldo de puntos; la cabecera ya no muestra las monedas VIP.
- **Tokens (GSLT):** de una cuenta de Steam secundaria, uno por servidor y uno de repuesto. Si bloquean uno, `cml_skins "0"` apaga las skins en ese servidor.

## Sin binarios en el repo

La rama `feat/csgo-port` sale de `main` con solo los fuentes de `csgo_port/`, en un commit. `kyan/csgo` no se une: su historial trae unos 200 MB de binarios.

| Qué | Dónde queda |
|---|---|
| SourceMod y Metamod (`servidor/csgo/addons/`) | Los baja `servidor/armar.sh` (versiones oficiales probadas) |
| Imágenes de la tienda (`skins/img/`, 8640 archivos, 64 MB) | Se generan con `skins/imagenes.mjs` o se sacan de `origin/kyan/csgo` con `git archive`; falta decidir si se suben a R2 |
| Capturas (29 MB) | En `origin/kyan/csgo` |
| Extensiones de Linux y `system2.zip` (29 MB) | De sus releases; Linux no se probó |
| Extensiones de Windows (2,7 MB) y `.smx` (0,3 MB) | En el repo |

## El selector de juego (2026-12-10)

Pedido por Daniel: el selector **Juego** dentro de Jugar era fácil de ignorar. Ahora está en la barra de arriba, junto al título y al buscador, en todas las secciones (`web/selector_y_arreglos_qa.patch`):

```mermaid
flowchart LR
  B[Barra de arriba: ícono y nombre del juego] -->|csstv.game en el navegador| J[Jugar: modos y servidores de ese juego]
  B --> R[Ranking: abre en su pestaña]
  B --> T[Tienda e Inventario: pestaña CS:GO si es CS:GO]
```

- **Juegos:** CS:S v34 y CS:GO (`GAMES` en `web/frontend/src/features/shell/lib/game.ts`). CSSO se suma cuando tenga servidores.
- **Íconos:** insignias propias ("v34" naranja y "GO" azul), porque el proyecto no usa gráficos de Valve en los íconos.
- **Recuerda el elegido:** queda en el navegador (`csstv.game`), también entre pestañas. Jugar, Ranking y la Tienda arrancan en él y lo siguen si cambia. Dentro de Ranking y de la Tienda se puede mirar otro juego con sus pestañas, sin cambiar el de arriba.
- **Jugar:** sin modos habilitados para el juego elegido, muestra un aviso en lugar de la barra de búsqueda.

## Arreglos de la QA del 2026-12-10

`qa-csgo` (reporte `docs/qa/reportes/2026-12-10-csgo.md`) encontró estos problemas, y quedaron así:

| # | Qué pasaba | Arreglo |
|---|---|---|
| 1 (crítico) | `matches.game` sin `grant select` para `anon` y `authenticated`: las vistas del 180 fallaban y se rompían el ranking, el perfil y las partidas, **también en v34** | `grant select (game) on public.matches to anon, authenticated` en el 178 |
| 2 | La pestaña Cuchillos salía vacía: se filtraba por el arma de las skins | La API solo filtra por arma las skins, y la web no la manda para los cuchillos |
| 3 y 4 | Los 6945 stickers viajaban enteros (1,9 MB) y la búsqueda de skins se cortaba en 600 sin avisar | La API filtra, ordena y pagina (`rarity`, `sort`, `limit`; devuelve `total` y `rarities`). La web pide de a 120 con **Ver más**, hasta 600, y después sugiere afinar la búsqueda. `shop_items.rarity_rank` (columna calculada en el 179) ordena por rareza en la base |
| 5 | Un filtro de rareza podía quedar puesto sin botones para sacarlo | Con un filtro puesto, sus botones y **Todas** siguen a la vista |
| 6 | El manual contaba el selector viejo y "Comprar y después Ponérmelo" | `jugador/jugar-en-csgo.md` cuenta el selector de arriba y que la compra ya te lo pone. `admin/servidores.md` aclara que los modos se habilitan en la cola |
| 7 | Jugar contaba los servidores de v34 con CS:GO elegido | `mm_my_live` devuelve `servers.by_game` (178), y Jugar muestra los del juego elegido |
| 8 y 9 | El código del modo (`csgo_5v5`) en Jugar y en Administración › Matchmaking | El nombre con el juego ("CS:GO 5v5") |
| 10 | Ranking con la pestaña CS:S Offensive | Las pestañas son los juegos del selector |
| 11 | "Te quedan" en la ficha de algo que no puedes comprar sin VIP | No se muestra |
| 12 | El campo Nombre dejaba 24 caracteres | 20 |
| 13 | El rechazo de un nombre con saltos de línea no los nombraba | "ni caracteres invisibles (saltos de línea, tabulaciones)" (182) |
| 14 | `POST /admin/servers` descartaba `game` | El alta recibe `game`; si no se puede poner, se borra el servidor y da error |
| 15 | `PATCH /admin/servers/{id}` cambiaba el juego antes que el resto | El juego va al final |
| Ideas | El campo Juego sin "i", y "creá" con voseo en la base | `InfoTip` en el campo y "crea" |

También: la cuenta `csgo_prueba` tenía el tag `user_000000` desde que se creó, porque el perfil lo armó `handle_new_user`; se le puso `csgo_prueba`. La API local devolvía el manual vacío porque corría con Wrangler: el manual solo se carga con `pnpm dev:node`.

## Arreglos de la QA del 2026-12-11

`qa-csgo` volvió a pasar (reporte `docs/qa/reportes/2026-12-11-csgo.md`): 12 de los 15 hallazgos del 2026-12-10 quedaron arreglados y 3 a medias (#6, #8 y #15), y encontró 11 nuevos. Los 3 a medias son los nuevos 7, 3 y 4. Quedaron así (`web/arreglos_qa_20261211.patch`, el `178` y el catálogo de stickers):

| # | Qué pasaba | Arreglo |
|---|---|---|
| 1 | "Crown (Foil)" o "AK redline" no encontraban nada | La API busca por palabras sueltas, en cualquier orden y sin los signos |
| 2 | Se podía buscar partida de CS:GO sin ningún servidor | `mm_join` lo rechaza ("Todavía no hay servidores de CS:GO") y el botón queda apagado. La región también se mira entre los servidores del juego. Vale igual para v34 |
| 3 (y #8) | El código del modo (`csgo_5v5`) en la lista de quién busca, el reemplazo, "Buscando" y un error de `mm_join` | El nombre con el juego. También en otros lugares que el reporte no nombra: el título de la sala, los dos avisos de Discord (reemplazo y "Hay gente en la queue") y el estado del launcher |
| 4 (y #15) | Si la API rechazaba el juego de un servidor, lo demás ya estaba guardado | Todo va en un solo `update`. Las reglas del juego pasaron de `admin_set_server_game` (que ya no existe) al trigger `game_servers_game`. En el alta, si falla el segundo paso, el servidor se borra |
| 5 | Con más de 40 letras, la API daba 400 y quedaba la lista anterior | El campo no deja escribir más de 40 |
| 6 | En el celular, "Stickers VIP" salía cortado y corría la cabecera | Los tres botones se reparten el ancho, sin ícono |
| 7 (y #6) | El manual decía que Comprar "te lo pone solo" también con los stickers | `jugador/jugar-en-csgo.md` cuenta que se abre Ajustar y hay que tocar **Guardar** |
| 8 | El manual del admin ofrecía "CS:S Offensive" | `admin/servidores.md` nombra los dos que ofrece el formulario |
| 9 | En el Inventario, una búsqueda sin resultados decía "Todavía no tienes nada de esto" | "Nada coincide con el filtro" si hay búsqueda o rareza |
| 10 | "Más baratas primero" salía cortado | El campo es más ancho |
| 11 | 235 stickers de equipo con el nombre repetido | No son el mismo: uno es la versión pintada (`<equipo>_graffiti` en los archivos del juego), con el mismo texto. Ahora dice "Astralis (Graffiti) \| Atlanta 2017", como (Foil) y (Holo). El id no cambia |

```mermaid
flowchart LR
  A[PATCH servidor: nombre, región, juego...] --> U[Un solo update de game_servers]
  U --> T{Trigger game_servers_game}
  T -->|partidas de otro juego o sala abierta| N[Error 400 o 409: no se guarda nada]
  T -->|bien| S[Se guarda todo]
```

## HUD

`hud/relay/public/common.js` conoce los nombres de las armas de CS:GO (P2000, USP-S, M4A1-S, SG 553, SSG 08, Galil AR, Molotov…). La fuente del kill feed es la de ClientMod y no tiene las armas de CS:GO: las que son iguales o casi iguales a una de CS:S usan su ícono (la USP-S y la P2000 el de la USP, la M4A1-S el de la M4A1, el R8 el de la Deagle…), y las demás, la calavera, como cualquier arma desconocida.

## Qué cambia para cada rol

Nada cambia hasta que se apliquen los parches. Al aplicarlos:

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Elegir CS:GO en Jugar, ELO y ranking de CS:GO, cuchillos, skins, nombre, StatTrak y stickers, `!knife` y `!ws`, el anticheat con CS:GO | `jugador/jugar-en-csgo.md` (nueva), `jugador/comandos-en-el-servidor.md`, `jugador/anticheat.md` |
| Admin | El juego de cada servidor, los precios de CS:GO y la versión mínima del agente | `admin/servidores.md`, `admin/tienda-y-puntos.md`, `admin/anticheat.md` |
| Capitán, organizador, moderador, soporte, streamer y dueño de un servidor externo | Nada | |

## Términos y privacidad

En `manual_y_legales.patch`, para aplicar junto con la web (el `.html` de `terms/` y la página de la web dicen lo mismo):

- **Privacidad:** se guarda el juego de cada partida y un ELO aparte por juego; en CS:GO, lo que tienes puesto (cuchillo, skins, stickers, desgaste, semilla, nombre y el contador de StatTrak, que suma tus bajas), que ven todos en el juego, y lo VIP solo mientras eres VIP; el anticheat informa qué juego está abierto (ClientMod, CS:GO o CSSO).
- **Términos:** los cuchillos, las skins y los stickers de CS:GO son cosméticos de CMLeague, no artículos de Steam; no pasan a tu inventario de Steam, no se venden ni se cambian fuera de la liga, y si dejamos de poder mostrarlos no se devuelve lo pagado.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Replanteos e inversas | `csgo_port/supabase/178_*.sql` a `182_*.sql`, `csgo_port/supabase/reversas/` |
| Armar un servidor | `csgo_port/servidor/armar.sh` |
| Plugins | `csgo_port/scripting/` (los `.smx` todavía son los de Kyan) |
| Agente | `csgo_port/agent/agente_0.7.3_juegos.patch` |
| Web, launcher, manual, legales y HUD | `csgo_port/web/*.patch`, `csgo_port/launcher/` |
| Orden y pendientes | `csgo_port/README.md` |
