# Plan: calendario para filtrar los clips por día

> Planeación original. Pedido por Daniel el 2026-12-30; eligió el diseño A entre cuatro.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Diseño | **A. Marco:** los días con clips llevan un marco del color del tema; los demás van en gris y no se pueden tocar |
| Dónde | Ficha pública › Clips y Mi perfil › Clips, en lugar de la lista de días |
| Con los otros filtros | Se marcan solo los días que cumplen el tipo y el mapa elegidos |
| Componente | Propio, sobre el `Popover` y `date-fns` que ya usa la web: sin paquetes nuevos |
