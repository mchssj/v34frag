# Un modo sin ELO no mueve el ELO: guía de implementación

**En producción desde el 2026-12-19.** Solo la base, replanteo `195`. Sin changelog: el modo todavía no se ve.

- **El problema:** `affects_elo` solo lo miraba `mm_elo_stake_base` (los puntos en juego de la sala). Un 2 vs 2 de CS:GO habría movido el ELO del 5 vs 5. No hubo ninguna sala así: no se corrigió nada hacia atrás.
- **Pruebas:** `pruebas/prueba_195.sql`, 8 comprobaciones. Sin el `195` fallan las dos del 2 vs 2; con él pasan todas. La inversa deja la función idéntica.
- **En producción:** ensayo con `rollback` (8 de 8) y aplicación. La función sigue siendo de `postgres`.
- **Sin probar:** una sala de verdad, de la cola al resultado.

## Cómo revertir

`csgo_port/supabase/reversas/195_modo_sin_elo.sql`. Con un modo sin ELO encendido, sus resultados volverían a mover el ELO.
