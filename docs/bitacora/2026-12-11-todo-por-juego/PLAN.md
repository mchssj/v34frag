# Plan: todo separado por juego (baneos, equipos, ranking y Administración)

> Planeación original. Estado: **aprobado por Daniel** (2026-12-11), por etapas. Este plan detalla la etapa 1; las etapas 2 y 3 quedan con su alcance y se detallan al empezarlas.

El port de CS:GO (`178` a `182`) separó la cola, los servidores, las partidas y el ELO. Lo demás sigue siendo uno solo: un baneo de v34 echa a la persona también de CS:GO, y los equipos, sanciones y listas de Administración son los mismos en los dos. Daniel pidió que todo siga al juego elegido arriba, con las mismas opciones en los dos.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Quién manda | El selector de juego de la barra de arriba, también en Administración |
| Baneos (Daniel) | Valen en el juego elegido. El formulario tiene "Banear en todos los juegos", apagada por defecto; ese baneo aparece y vale en todos |
| Puntos, monedas VIP y VIP (Daniel) | Compartidos: un saldo y un VIP por cuenta |
| Orden (Daniel) | Por etapas, y Daniel prueba cada una antes de seguir |
| Lo que ya existe | Queda como de v34, sin perder nada |
| Equipos | Cada equipo es de un juego y no cambia de juego. Una persona puede tener equipo, capitanía y equipo principal en cada uno. El nombre y la sigla son únicos dentro del juego |
| Comunes a todos | La cuenta, el SteamID, los roles del staff, los amigos, los bloqueos, las notificaciones, las fotos y los comentarios del perfil |
| Baneo del anticheat | En todos los juegos: el anticheat, la máquina y la IP son los mismos. El de "evasión" vale donde valía el baneo evadido |
| Comentar perfiles y canjear códigos | Siguen cerrados con un baneo en cualquier juego, porque el perfil y los puntos son comunes |
| Cupo de baneos del soporte | Se sigue contando por persona, no por juego: si no, se duplicaría |
| Plugins | No cambian: la base saca el juego del servidor que pregunta (su token) |
| Torneos, PCW y draft | Siguen solo en v34 hasta la etapa 3: un equipo de CS:GO no se puede inscribir ni jugar una PCW |

## 1. El flujo completo

```mermaid
flowchart TD
  S[Selector de arriba: v34 o CS:GO] --> W[La web pide y guarda con ese juego]
  W --> B{Baneo}
  B -- "casilla apagada" --> J[Baneo de ese juego]
  B -- "Banear en todos los juegos" --> T[Baneo de todos]
  J --> P[Servidores y cola de ese juego]
  T --> Q[Servidores y cola de todos]
  W --> E[Equipos de ese juego]
  V[Servidor] -- "su token dice qué juego es" --> P
```

## 2. Etapa 1, la base (replanteo 183)

- **`bans.game`**: el juego, o `null` para todos. Lo de hoy queda en `v34`.
- **`ban_ips.game`**: solo para las IP sueltas (`!banip` y las de la web); las atadas a un baneo siguen al baneo.
- **`mm_bans.game`, `mm_penalties.game` y `mm_penalty_log.game`**: cada juego con su sanción y su escalón (`mm_penalties` pasa a una fila por persona y juego).
- **Dos baneos a la vez:** uno nuevo reemplaza al activo del mismo juego. Uno de "todos" reemplaza además a los de cada juego que venzan antes o a la vez, y deja en pie los más largos.
- **Servidores:** `csstv_ban_*` solo ve los baneos del juego del servidor y los de todos. `!ban` y `!banip` quedan en su juego. `!unban` levanta lo que frena a la persona en ese servidor, aunque sea de todos.
- **Cola:** un baneo saca de la cola y de la sala solo si son de su juego. `mm_my_live` da el bloqueo por juego (`by_game`).
- **`teams.game`**, fijo desde que se crea. El tope de capitanías, el nombre, la sigla, el equipo principal y las posiciones del ranking de equipos van por juego. El ELO del plantel es el del juego del equipo.
- **Guardas:** un equipo que no es de v34 no entra a torneos ni a PCW.
- **Permisos de `ban_insert`:** hoy la puede llamar cualquiera con la clave pública (quedó abierta en el replanteo 170). Se cierra.

La inversa vuelve a todo como estaba, y se niega si ya hay equipos, baneos o sanciones de otro juego.

## 3. Etapa 1, la API

- `game` como filtro en baneos, baneos por IP, sanciones y reportes de la cola, equipos, ranking de equipos y equipos de Administración. Sin `game`, todos los juegos (el ranking de equipos, v34).
- `game` al banear (`null`: todos; sin mandarlo, v34) y al crear un equipo.
- `game` en cada baneo, equipo, invitación y equipo de un jugador.

## 4. Etapa 1, la web

- Administración › Baneos, Equipos, y Reportes y Sanciones de Matchmaking siguen el selector.
- Mi equipo, Buscar equipo, Crear equipo, el ranking de equipos y los equipos del perfil, también.
- Un baneo de todos los juegos lleva la etiqueta "Todos los juegos".
- Al abrir por un link un equipo del otro juego, se ve igual, con la etiqueta de su juego.
- Las invitaciones a equipos se ven todas, con su juego, para no perder ninguna.

## 5. Etapa 2: ranking, perfil, historial, temporadas y medallas

Estadísticas, historial, ELO del perfil y del inicio, temporadas propias por juego, medallas y el ELO que usan los grupos y los reemplazos de la cola (hoy, el de v34).

## 6. Etapa 3: torneos, PCW y el resto de Administración

Torneos, PCW y sus baneos, draft, configuración del matchmaking y del ELO, salas y estadísticas del panel, mapas, clips, anticheat, tierlists y lo que quede sin juego.

## 7. Requisitos antes de empezar

- Los replanteos `178` a `182` aplicados (en la copia local ya están).
- La copia local no tiene el `174` (baneo automático) y producción sí: el `183` tiene que funcionar en los dos casos.

## 8. Orden de implementación

1. Replanteo `183` con su inversa y sus pruebas, en una copia de la base.
2. API con sus pruebas y los tipos de la web.
3. Web con sus pruebas.
4. Manual, términos y privacidad.
5. Aplicar el `183` a la Supabase local, con respaldo, y probar en el navegador.
6. Parche `web/183_todo_por_juego.patch`, documentación y guía.
7. Daniel prueba la etapa 1. Nada va a producción ni se hace commit hasta que lo pida.
