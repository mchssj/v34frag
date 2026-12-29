# La sala de una PCW muestra solo lo que sabe: documentación

- **Quién está:** el servidor informa cuántos hay en cada lado, no quiénes. Cada equipo dice "5 en su lado" (`MmLobby.presence`) y no hay punto por jugador.
- **Anticheat:** el escudo sale si el jugador tiene el agente abierto (visto en los últimos 90 segundos), como en el matchmaking. Lo da `match_booking` (replanteo `201`) a los planteles y al staff.
- **Chat:** solo el general (`one_chat`).
- **Serie en curso:** las estadísticas dicen "En juego" hasta que hay ganador. Un mapa que terminó empatado sigue diciendo "Empate". Vale también para torneos.
- **Cómo se llega:** **Ver sala** (la barra de arriba) y el aviso de que hay servidor llevan a la sala a quienes juegan la PCW; la página de la serie les muestra **Ir a la sala**. Los demás van a la página de la serie: la sala no la pueden ver.
- **Estadísticas de cada jugador:** la sala de una PCW no las trae, así que ya no dice "Sin partidas todavía".

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Capitán y jugador | La sala de la PCW | [`capitan/jugar-pcw.md`](../../manual/capitan/jugar-pcw.md) |

## Términos y privacidad

Sin cambios: el estado del anticheat ya se mostraba en la sala del matchmaking.
