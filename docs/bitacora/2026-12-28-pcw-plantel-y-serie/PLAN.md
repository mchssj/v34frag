# PCW: el plantel entero y la serie bien mostrada: plan

Pedido por Daniel el 2026-12-28 (`pcw.jpg`): una PCW BO3 se ve como BO5 y, con más de 5 en el equipo, no podían cambiar jugadores. Decidido: entra cualquier miembro actual del equipo, con 5 jugando por lado, y los cambios son entre mapas o cuando uno sale.

## Lo que se encontró

PCW `5dd9ef88…` (Pick de kyan vs GO TO KNOW, 2026-11-16), leída en producción:

| # | Problema | Dónde |
|---|---|---|
| 1 | La serie es BO3 y terminó 2-0: los datos están bien. La página compara `nuke_old_blue_ep` (como llega la partida) con `de_nuke_old_blue_ep` (como está en el veto) y repite los mapas | `seriesMaps` |
| 2 | GO TO KNOW tiene 10 miembros y el bando guardó 7: los otros 3 entran como stand-ins o no entran | `plantel()` y `match_roster` |
| 3 | El plugin pone a jugar a todo el plantel conectado, sin el tope de 5: con 6 la partida no puede empezar, y al que sale a espectador lo vuelve a meter | `Link_Arrange` |
| 4 | Con el mapa en juego nadie controla el tope ni el lado de quien entra | `Cmd_MatchJoinTeam` |
| 5 | Al cambiar de lado (cuchillo, medio tiempo, prórroga) el plugin no actualiza qué equipo está en cada lado. La base cuenta los jugadores del rival y, con menos de 4 durante 10 minutos, sancionaría al equipo equivocado | `SwapTeams` |

## Qué se hace

1. Web: comparar los mapas sin prefijo y también por su versión.
2. Base, replanteo `199`: en una PCW, `match_roster` suma a los miembros actuales del equipo oficial del bando. `is_match_participant` los reconoce.
3. API: esos miembros ven la PCW en Mis PCW y aparecen en los planteles.
4. Reporter 2.13.5 (y `2.14.1-juegos`): tope de 5 por lado al acomodar, reglas de entrada también en vivo y el lado de cada equipo al día.

No hace falta corregir la PCW en la base: se va a ver bien al desplegar la web.
