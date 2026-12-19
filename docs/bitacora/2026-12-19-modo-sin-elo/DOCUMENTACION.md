# Un modo sin ELO no mueve el ELO: documentación

En una sala de un modo con "Afecta al ELO" apagado, la partida y sus estadísticas se guardan, pero nadie suma ni resta ELO. Hoy son todos menos el 5 vs 5 de cada juego; el que se va a usar es el 2 vs 2 de CS:GO.

- `elo_apply_match_base` sale antes de calcular si la sala tiene `mm_lobbies.affects_elo = false` (replanteo `195`). Vale también al recalcular.
- Cuenta el valor que tenía la sala al crearse, no el actual del modo.
- El 2 vs 2 usa el ELO de CS:GO solo para emparejar y armar los equipos.

```mermaid
flowchart LR
  R[Resultado] --> S{¿Sala con ELO?}
  S -->|sí| E[Suma o resta ELO]
  S -->|no| G[Guarda la partida y sus estadísticas]
```

## Qué cambia para cada rol

Nada por ahora: el 2 vs 2 de CS:GO sigue apagado. El manual se actualiza al encenderlo ([`2026-12-19-csgo-wingman`](../2026-12-19-csgo-wingman/PLAN.md)).

## Términos y privacidad

Sin cambios.
