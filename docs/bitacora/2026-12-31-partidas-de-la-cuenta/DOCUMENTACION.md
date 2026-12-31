# El estado de Jugar cuenta las partidas de una cuenta sin leer las de todos: documentación

## Qué hace

`ac_user_matches(cuenta)` dice cuántas partidas terminadas de v34 tiene la ficha de una cuenta. Sirve para decidir a quién se le exige el anticheat por tener pocas partidas. Antes sacaba el número de `player_overview`, que agrupa las estadísticas de todos los jugadores. Desde el replanteo `207` cuenta solo las filas de esa ficha.

```mermaid
flowchart LR
  A[Jugar, entrar a la cola, Bridge] --> R[ac_required_eval]
  R --> U[ac_user_matches]
  U --> P[Partidas de esa ficha, por el índice]
```

El número es el mismo que `player_overview.maps`. **Si cambia qué cuenta esa vista, hay que cambiar también esta función.** Sin ficha da 0.

## Qué cambia para cada rol

Nada para los usuarios.

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| La función | `supabase/replanteo/207_partidas_de_la_cuenta.sql` |
| La inversa | `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/207_partidas_de_la_cuenta.sql` |
| La prueba | `pruebas/c207.sh` |
