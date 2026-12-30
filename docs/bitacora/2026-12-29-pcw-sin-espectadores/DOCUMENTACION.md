# PCW y torneo sin espectadores de los equipos: documentación

Con el mapa en juego (desde el cuchillo hasta el final), en una PCW o un torneo vinculado, los de los dos equipos que no juegan no se quedan en el servidor. Ven a los dos lados y pueden pasar información.

```mermaid
flowchart TD
  E[Espectador] --> C{¿Coach o admin de afuera?}
  C -->|sí| Q[Se queda]
  C -->|no| L{¿Su equipo ya tiene 5?}
  L -->|sí| A[Sale a los 5 s]
  L -->|no| B[30 s para entrar a su lado; si no, sale]
```

- **Coach:** uno por equipo, con `!coach` antes de empezar. Ya veía solo a los suyos (`csstv_coach`).
- **Admin:** se queda si no es miembro de ninguno de los dos equipos.
- **Gente de afuera:** en una PCW sale; en un torneo se queda (organización).
- **Calentamiento y entre mapas:** pueden estar todos. Si el servidor se llena, salen los que sobran de un equipo con 5, para que entre el rival.
- Salir así no es una sanción. El motivo aparece en la pantalla de desconexión.
- Las salas del matchmaking no cambian.

Lo hace `Timer_LinkSpectators` (`csstv/match.inc`), cada segundo. La sala de la PCW dice "4 de 5 en su lado" y lo explica en **Reglas de la PCW**.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Capitán | Cómo cambiar un jugador y quién puede estar | [`capitan/jugar-pcw.md`](../../manual/capitan/jugar-pcw.md), [`capitan/jugar-partida-torneo.md`](../../manual/capitan/jugar-partida-torneo.md) |
| Jugador | No puede quedarse mirando la PCW o el torneo de su equipo | [`jugador/jugar-en-el-servidor.md`](../../manual/jugador/jugar-en-el-servidor.md) |

## Términos y privacidad

Sin cambios: los términos ya dicen que se puede expulsar de una partida, y esto no es una sanción.
