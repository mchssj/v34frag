# PCW y torneo sin espectadores de los equipos: guía

## Estado

Web y manual en producción desde el 2026-12-29. **Reporter 2.13.6 subido a #1, #2 y #4** ese día (20:27 a 20:29 UTC, [`pruebas/desplegar_2.13.6.py`](pruebas/desplegar_2.13.6.py)); el #3 tenía una partida en vivo y se sube al terminar ([`pruebas/despliegue_2.13.6.log`](pruebas/despliegue_2.13.6.log)). Entra en el próximo cambio de mapa de cada uno. Falta el CS:GO #1.

| Archivo | Versión |
|---|---|
| `server/addons/sourcemod/plugins/csstv_reporter.smx` | 2.13.6 (`c555e0b1ec7145e66c0d6e60dac3d080`, `spcomp` 1.8.0.5963, sin avisos) |
| `csgo_port/plugins/csstv_reporter.smx` | `2.14.2-juegos` (`ca750689d8e04b43e120cf1d5d2f47c2`, `spcomp` 1.12.0.7264) |

## Despliegue

A #1, #2, #3 y #4 en la misma tanda, con cada uno libre: entra en el próximo cambio de mapa. No depende de la base. El texto de la sala y el manual van con la web y la API.

## Pruebas (2026-12-29)

[`pruebas/e2e_espectadores.sh`](pruebas/e2e_espectadores.sh), con 7 de un equipo contra 4: en el calentamiento se quedan los 2 que sobran; al empezar sale el suplente y se queda el coach; con lugar en su equipo tiene 30 segundos (a los 14 sigue, a los 35 salió); quien vuelve a su lado a tiempo no sale; el mapa suma a la serie; y entre mapas el suplente puede estar.

**No se probó:** con jugadores reales; el servidor lleno en el calentamiento; un torneo; un admin mirando; y el plugin de CS:GO en un servidor (solo compila).

## Cómo revertir

La 2.13.5 (`777a879b…`), que queda en `disabled/`.
