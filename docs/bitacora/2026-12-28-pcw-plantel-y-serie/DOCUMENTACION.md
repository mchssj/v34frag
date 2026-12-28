# PCW: el plantel entero y la serie bien mostrada: documentación

## Quién entra

Si un bando juega como un equipo oficial, entra **cualquier miembro actual de ese equipo**. Juegan 5 por lado.

```mermaid
flowchart TD
  E[Entra al servidor] --> P{¿Es del equipo?}
  P -->|sí| L{¿Hay 5 en su lado?}
  P -->|no| S[Stand-in: hasta 2 por lado]
  L -->|no| J[Juega en el lado de su equipo]
  L -->|sí| X[Espectador]
  X -->|sale uno| J
```

| Pieza | Qué hace |
|---|---|
| `match_roster` (replanteo `199`) | En una PCW suma a los miembros actuales de `teams.parent_team_id`, salvo a quien juega para el otro bando. La usan el servidor, el vínculo de cada mapa, los avisos y la contraseña |
| `is_match_participant` | Los reconoce en el chat de la sala |
| API | Ven la PCW en **Mis PCW** y aparecen en los planteles |
| `Link_Arrange` (reporter 2.13.5) | Acomoda hasta 5 por equipo: primero los que ya están en su lado, después los del otro y al final los espectadores |
| `Cmd_MatchJoinTeam` | Con el mapa en juego, quien entra desde espectador va solo a su lado y si hay lugar |
| `Recon_Place` | Quien se reconecta y ya tiene quien lo cubra queda de espectador |

Las reglas en vivo valen también para los torneos: antes, alguien que no estaba inscrito podía entrar a un lado con el mapa en juego.

En el calentamiento, si un equipo tiene menos de 5 en su lado, un espectador de ese equipo puede volver a su lado cuando entra otro jugador.

## De qué lado juega cada equipo

El plugin informa cuántos jugadores tiene cada equipo. Hasta la 2.13.4 no se enteraba del cambio de lado del cuchillo, el medio tiempo ni la prórroga, y contaba a los del rival. Con menos de 4 durante 10 minutos, la web podía dar por abandonado (y sancionar) al equipo equivocado. Ahora `SwapTeams` lo actualiza siempre.

## Los mapas de la serie

El servidor manda el mapa sin prefijo y con su versión (`nuke_old_blue_ep`, `inferno_classic`); el veto lo guarda como en el catálogo (`de_inferno`). `seriesMaps` los compara sin prefijo y también por versión. Vale para PCW y torneos.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Capitán | Entra cualquiera del equipo, 5 a la vez, y cómo cambiar un jugador | [`capitan/jugar-pcw.md`](../../manual/capitan/jugar-pcw.md) |
| Jugador | Ve la PCW de su equipo en Mis PCW aunque no esté entre los primeros 7 | La misma |

## Términos y privacidad

Sin cambios.
