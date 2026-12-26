# Plan: la cámara del clip con un jugador que se reconecta al empezar la ronda

> Planeación original. Estado: **aprobado** por Daniel el 2026-12-26 ("sí, haz el arreglo con su prueba y bitácora"), a partir del ACE de "キラー nachyz" que salió con la cámara en un compañero.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Lo que se vio | El clip `a2bec807` (`srv1-20261226T025033-ffba`, mirage_rc1, ronda 13) muestra a nachyz solo en la primera kill. Las otras cuatro salen desde la cámara de `rbkkk` |
| La causa | El nombre no se puede escribir en la consola, así que se llega a él con `spec_next` desde otro vivo. `rbkkk` se reconectó y entró al CT 5,65 s después del `round_start`: jugó la ronda, pero `leer_demo._round_at` da por muerto a todo el que tiene un `player_team` con la ronda empezada. Faltó contarlo y la cámara se quedó en él |
| El arreglo | El que entra a T o CT **desde fuera de los equipos** (`oldteam` 0 o 1) dentro de la ventana en que el juego deja aparecer cuenta como vivo y como jugador de la ronda. El que cambia entre T y CT sigue muerto, y el que entra después de la ventana también |
| La ventana | 35 s desde el `round_start`: `mp_freezetime 15` (`live.cfg`) más los 20 s que da el juego. Se comprueba con demos reales: nadie que entre después puede matar ni morir en esa ronda |
| Dónde | Solo `_round_at`, que usan `alive_at` e `in_round_at`. Sin cambios en `render_clip.py`, en la base ni en los servidores |
| El clip malo | No se reprocesa en este cambio: hace falta el arreglo en el portátil y la confirmación de Daniel |

## 1. El flujo completo

```mermaid
flowchart TD
    A[player_team con la ronda empezada] --> B{¿Viene de fuera de T y CT?}
    B -- no --> X[Muerto en esta ronda]
    B -- sí --> C{¿Dentro de los 35 s?}
    C -- no --> X
    C -- sí --> V[Vivo hasta que muera]
```

## 2. Requisitos antes de empezar

La demo de la partida y algunas más, del Worker de demos. No hace falta el juego.

## 3. Orden de implementación

1. El cambio en `_round_at`.
2. `pruebas/reconectado.py`: casos armados a mano, sin demo.
3. `pruebas/entradas_tarde.py`: la ventana y los comandos de la cámara con demos reales, antes y después.
4. Documentación, índice y `docs/PENDIENTES.md`.
