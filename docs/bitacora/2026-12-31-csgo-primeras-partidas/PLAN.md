# Plan: arreglos de las primeras partidas de CS:GO

> Planeación original. Estado: **propuesta**, pedida por Daniel el 2026-12-31 después de las primeras partidas en el CS:GO #1.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Colores de compañeros | Los pone `csstv_qol`. El servidor **ya está en competitivo** (`game_type 0`, `game_mode 1`): no es por estar en casual |
| TAB al cambiar de lado | Bajas y muertes salen de las estadísticas del reporter (las que llegan a la web, que están bien) y se revisan cada segundo. Asistencias, MVP y puntos se guardan y se devuelven |
| `!usp`, `!p2000`, `!m4a1`, `!m4a4` | En `cml_skins`, que ya vuelve a dar las armas con su skin: un plugin aparte cambiaría la misma arma a la vez. Se guarda en el servidor (`clientprefs`), sin tocar la base |
| Tiempo de compra | 20 s, el oficial. `mp_buytime 0.25` eran 15 s en v34 (minutos), pero en CS:GO son segundos |
| Duración de la ronda | 1:55 (`1.92`), la oficial del competitivo de CS:GO. Estaba en 1:45, la de v34. El 2 vs 2 sigue en 1:30, que es la oficial de Wingman |
| `!sell` y pedir con la R | Port de `csstv_sell` y `csstv_pedir` con las armas y precios de `items_game.txt` |

## 1. El flujo completo

```mermaid
flowchart TD
  A[Compra] --> B{¿Prefiere la variante?}
  B -- Sí --> C[cml_skins la cambia, con su skin]
  B -- No --> D[Queda la del juego]
  C --> E[csstv_sell anota lo comprado]
  D --> E
  F[Cada segundo en vivo] --> G{¿TAB igual a las estadísticas?}
  G -- No --> H[Se corrige y se anota en el log]
```

## 2. Lo que se vio en el servidor

- Partida `csgo1-20261231T015431-a604` (13-16): después del cambio de lado, el TAB perdió las bajas de unos y las muertes de otros. kyanSSJ: 27 bajas reales, 11 en el TAB. daniloev: 20 muertes reales, 10 en el TAB.
- Salió de los `backup_roundNN.txt` que escribe CS:GO, comparados con la partida en la web.

## 3. Requisitos antes de empezar

- Probar en el servidor local (`E:\csgo_ds`), que enciende Daniel.
- CS:GO #1 vacío y sin sala para desplegar.

## 4. Orden de implementación

1. Los cfg.
2. Reporter, `csstv_qol` y `cml_skins`.
3. `csstv_sell` y `csstv_pedir`.
4. Compilar, manual, legales, bitácora.
5. Prueba local y despliegue.
