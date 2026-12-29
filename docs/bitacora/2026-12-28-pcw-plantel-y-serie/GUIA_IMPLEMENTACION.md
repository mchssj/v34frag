# PCW: el plantel entero y la serie bien mostrada: guía

## Estado

**Base (`199`), API y web en producción desde el 2026-12-29** (05:17 a 05:21 UTC, commit `4a40e580`, respaldo `20261229T051400Z`). **Reporter 2.13.5 subido a #1, #2, #3 y #4** el 2026-12-29 (05:25 a 05:26 UTC, [`pruebas/desplegar_2.13.5.py`](pruebas/desplegar_2.13.5.py)), con los cuatro libres y la 2.13.3 en `disabled/`: entra en el próximo cambio de mapa de cada uno. Cargada en #1, #2 y #3 a las 05:39 UTC, con [`pruebas/cargar_2.13.5.py`](pruebas/cargar_2.13.5.py); falta el #4. El CS:GO #1 sigue con la `2.14.0-juegos`. Comprobado: el `199` pasó el ensayo con `rollback`; GO TO KNOW pasó de 7 a 10 jugadores, y los torneos y los permisos quedaron iguales; `/api/health` responde con el commit.

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/199_pcw_plantel_entero.sql` y su inversa en `reversas/` | `match_roster` e `is_match_participant` |
| `web/backend/src/routes/pcw-play.ts`, `matches.ts` | Planteles con todo el equipo y Mis PCW para cualquier miembro |
| `web/frontend/src/features/series/lib/series.ts` | Compara los mapas sin prefijo y por versión |
| `server/addons/sourcemod/scripting/csstv/match.inc`, `csstv/qol.inc`, `csstv_reporter.sp` | Reporter 2.13.5 (`777a879b5aecac776c10433de63b830c`, `spcomp` 1.8.0.5963, sin avisos) |
| `csgo_port/scripting/`, `csgo_port/plugins/csstv_reporter.smx` | El mismo cambio, `2.14.1-juegos` (`49c345ea614efc4e660e5de910152ebc`, `spcomp` 1.12.0.7264) |

## Despliegue

Base, API y web van en la misma tanda y en ese orden. **El plugin, cuanto antes después:** con el `199` y la 2.13.3, el servidor pone a jugar a todo el equipo conectado, también a los que antes quedaban de espectadores.

### Base, API y web (preparado el 2026-12-29)

Comprobado ese día, solo con lecturas: `match_roster` e `is_match_participant` de producción son las del `199` sin el cambio, y las cinco funciones que dependen de ellas son iguales a las de la copia donde se probó. La API (`17095f7f`) y la web en línea son iguales a `main`.

1. Sin salas ni reservas activas (el reinicio de la API corta unos segundos los sockets del matchmaking).
2. `main` avanza hasta esta rama (fast-forward) y se sube.
3. Respaldo: `sudo cmleague-respaldar` en el VPS.
4. El `199` en una transacción con `rollback` y, si pasa, de verdad; las dos con `lock_timeout = 5s`.
5. `deploy/vps/desplegar.sh api` y después `web`, desde un worktree limpio en ese commit, con `VPS_HOST` exportada.
6. Comprobar `/api/health` con el commit, la PCW `5dd9ef88…` con 3 mapas y el perfil de un baneado.

**Volver atrás:** web y API, apuntando `current` a la versión anterior (`7bf657d82cf8` y `17095f7f9638`) y reiniciando `cmleague-api`; base, con la inversa del `199`. No se pierden datos: el `199` solo cambia dos funciones.

1. **Base:** respaldo y `199`, con `lock_timeout`. No cambia firmas.
2. **API y web.**
3. **Reporter 2.13.5 a #1, #2, #3 y #4 en la misma tanda**, sin recargar: entra en el próximo cambio de mapa. Y `2.14.1-juegos` al CS:GO #1.

La 2.13.5 incluye la 2.13.4 (la respuesta final de `!claim`, `!match`, `!stay` y `!switch` va al chat), que estaba sin commit en `v34frag-steamcsgo` y nunca se desplegó. Ese texto en el chat no se probó en el juego.

## Pruebas (2026-12-28)

**Base:** [`pruebas/prueba_199.sh`](pruebas/prueba_199.sh), en una transacción con `rollback`: 5 de 5, con la inversa.

**Servidor local con bots:** [`pruebas/e2e_bots_199.sh`](pruebas/e2e_bots_199.sh), un equipo de 8 (al bando se copian 4) contra un mix de 4, a mr1, contra la base local. Repetida con la 2.13.4 ya incluida: 12 de 12.

| Comprobación | 2.13.3 (producción) | 2.13.5 |
|---|---|---|
| Con 7 del equipo conectados, juegan | 7 | 5 |
| La PCW queda en regla y puede empezar sola | No | Sí |
| Jugadores que informa a la web tras el medio tiempo | `4-7` con `6-4` en el servidor | Los de cada equipo |
| Con 5 en vivo, el sexto no entra, ni entra al lado rival | No se probó: no quedaba nadie de espectador | Sí |
| Sale uno, entra otro y la serie suma el mapa | | Sí, con 3 jugadores que no estaban en el bando copiado |

**Web:** la PCW real `5dd9ef88…` muestra 3 mapas con sus picks. Pruebas de `series.ts`, las de la web entera y las de la API, bien.

**La PCW completa (2026-12-29, después de desplegar):** [`pruebas/e2e_completa.sh`](pruebas/e2e_completa.sh). Tres cuentas publican, ofertan, eligen, marcan listos y vetan desde la página (un equipo de 9 contra uno de 5), y los bots juegan el BO3 entero: cuchillo con cambio de lado, 1-0, 1-1 y 2-1. 37 de 39 en la corrida; las otras dos eran del conteo de la prueba (sumaba la lista de demos), corregido y comprobado aparte sobre la misma partida. El miembro que no estaba entre los 7 ve la PCW, marca listos, recibe la contraseña y juega el mapa 2.

Se vio en la sala, y es anterior a este requerimiento (`features/pcw/lib/room.ts`):

- El punto verde de "conectado" marca a los primeros N de la lista, no a los que están: la web solo recibe cuántos hay. Con más de 5 se nota más.
- El escudo de anticheat sale en verde para todos, sin mirar si lo tienen.
- El **Chat de equipo** se muestra, pero en una PCW no deja enviar.
- Con la serie 1-0 en curso, las estadísticas dicen "Empate" en los dos equipos.

**No se probó:**
- Con jugadores reales. En vivo, el que entra usa el menú de equipos del juego, y ese comando tumba el servidor local con bots: el cambio se probó con `!team`.
- Quien se reconecta con su lugar ya ocupado.
- El plugin de CS:GO en un servidor: solo compila.

## Cómo revertir

La inversa del `199`, la API y la web anteriores, y la 2.13.3 (`55a8b20d…`), que queda en `disabled/`.
