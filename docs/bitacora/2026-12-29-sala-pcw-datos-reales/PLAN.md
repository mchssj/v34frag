# La sala de una PCW muestra solo lo que sabe: plan

Cuatro errores vistos en la prueba completa de una PCW ([`2026-12-28-pcw-plantel-y-serie`](../2026-12-28-pcw-plantel-y-serie/)); Daniel pidió arreglarlos el 2026-12-29. Vienen de cuando la sala era una demo.

| Error | Causa | Arreglo |
|---|---|---|
| El punto verde marca a quien no está | La web recibe cuántos hay por lado, no quiénes, y pintaba a los primeros N | Sin puntos por jugador: "5 en su lado" en cada equipo |
| Escudo de anticheat para todos | `anticheat: true` fijo | El estado real, como en el matchmaking (replanteo `201`) |
| Chat de equipo que no envía | En una PCW el chat es uno solo | Se muestra solo el general |
| "Empate" con la serie 1-0 | Sin ganador se tomaba como empate | "En juego" hasta que termina |

Además, "Sin partidas todavía" salía en todos los jugadores: la sala de una PCW no trae sus estadísticas, así que se saca.
