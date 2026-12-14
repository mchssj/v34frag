# CS:GO en producción (CMLeague 3.0.0): documentación

## Qué cambia

Producción tiene desde el 2026-12-14 todo el port de CS:GO en la base, la API y la web, con **CS:GO deshabilitado**. Mientras siga así, para los jugadores la web es la de siempre: el selector de arriba muestra CS:GO apagado, y su cola y su tienda están cerradas. Lo que trae cada parte está en la bitácora de cada requerimiento del port:

| Requerimiento | Bitácora |
|---|---|
| Cuchillos y skins | [`2026-12-03-csgo-cuchillos-y-skins`](../2026-12-03-csgo-cuchillos-y-skins/) |
| Nombre, StatTrak y stickers | [`2026-12-03-csgo-nombre-stattrak-stickers`](../2026-12-03-csgo-nombre-stattrak-stickers/) |
| Anticheat en CS:GO y CSSO | [`2026-12-03-anticheat-csgo-y-csso`](../2026-12-03-anticheat-csgo-y-csso/) |
| El port al día con main | [`2026-12-06-csgo-al-dia`](../2026-12-06-csgo-al-dia/) |
| Todo separado por juego (etapas 1, 2, 3a y 3b) | [`2026-12-11-todo-por-juego`](../2026-12-11-todo-por-juego/) y siguientes |
| Inventario en el perfil y presets | [`2026-12-14-csgo-inventario-en-perfil`](../2026-12-14-csgo-inventario-en-perfil/) |
| Juegos habilitables | [`2026-12-14-juegos-habilitables`](../2026-12-14-juegos-habilitables/) |

```mermaid
flowchart LR
  B[(Base: 178 a 189)] --> API[API 0c7610b0]
  API --> W[Web 0c7610b0]
  W -->|imágenes de CS:GO| R2[R2 descargas.cmleague.lat/csgo]
  A[Admin: Servidores y ELO › Juegos] -->|habilita| B
```

## Qué cambia para cada rol

| Rol | Qué cambia |
|---|---|
| Admin | Puede elegir CS:GO arriba (marcado "Deshabilitado") para preparar servidores, modos y matchmaking; Administración es por juego; la pestaña Juegos habilita CS:GO (y avisa a todos) |
| Jugador, capitán, moderador, soporte, organizador y streamer | Con CS:GO deshabilitado, nada visible salvo el selector de juego (CS:GO apagado) y el manual. Cuando se habilite, todo lo de cada bitácora del port |

El manual ya se actualizó con los parches (`jugador/jugar-en-csgo.md` y las páginas de cada rol).

## Términos y privacidad

Actualizados con los parches del port, en el mismo commit `7ddee0b4`: cosméticos de CS:GO, presets, inventario público que se puede ocultar, sanciones por juego y juego deshabilitado (web y `terms/*.html`, fecha del 14 de diciembre de 2026). Las imágenes en el R2 no son datos de los jugadores.
