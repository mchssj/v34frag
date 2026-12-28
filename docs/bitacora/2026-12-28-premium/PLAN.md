# Un segundo tier de VIP (Premium): plan

Planteado por Daniel el 2026-12-28: otro tier con lo mismo que el VIP en más cantidad (bloquear 2 jugadores, el doble de cambios de bloqueo por semana, 3 clips…). **Solo el plan: no hay código. Falta aprobarlo.**

## Qué da hoy el VIP

Leído el 2026-12-28 (cantidades de bloqueo, preveto y clips, de producción; tienda, de la copia local del 2026-12-19). Hay 21 VIP activos, 7 de por vida.

| Beneficio | Hoy (VIP) | Tier alto, propuesta | Dónde está el número |
|---|---|---|---|
| Jugadores bloqueados | 1 | **2** (Daniel) | `mm_config.max_blocks` |
| Cambios de bloqueo por semana | 7 | **14** (Daniel) | `mm_config.block_changes_week` |
| Clips propios por partida | 2 | **3** (Daniel) | `clip_config.vip_per_match` |
| Monedas VIP por mix / extra por ganar | 20 / 10 | 40 / 20 | `points_config` |
| Multiplicador de puntos | 1 (sin multiplicar) | 1,5 | `points_config.vip_multiplier` |
| Búsquedas guardadas, de cada tipo | 5 | 10 | Fijo en `saved_search_save` |
| Presets de CS:GO | 10 | 20 | Fijo en `csgo_preset_save` |
| Clips destacados en la ficha | 50 (15 sin VIP) | 50 | `clip_config.featured_max_vip` |

Iguales en los dos tiers, porque son sí o no: autoaceptar, publicar PCW, avatar y fondo animados, sonido propio, incógnito, visitas al perfil, desglose de ELO, filtros avanzados, comparar 5, favoritas, artículos VIP, nombre libre en el servidor.

**No conviene duplicar el preveto:** los 2 lugares por partida son de la sala, no de cada VIP. Darle más peso al voto de un tier sería pagar por ventaja en el juego.

## Cuál va arriba

| | Premium arriba | VIP arriba |
|---|---|---|
| Los 21 VIP de hoy | Siguen igual | Suben gratis al tier alto (o hay que bajarlos a Premium) |
| Textos, insignia y artículos que dicen "VIP" | Valen para los dos | Hay que revisar cuáles pasan a Premium |
| Riesgo | Ninguno | Quien ya tiene VIP pierde algo o recibe algo que después se vende |

**Recomendación: Premium arriba.** El VIP sigue siendo la base y Premium la incluye.

## Cómo se haría

```mermaid
flowchart LR
  M[vip_memberships.tier] --> T["vip_tier(cuenta): 0, 1 o 2"]
  T --> V["is_vip = tier 1 o más: no cambia nada de hoy"]
  T --> L["vip_limit(cuenta, clave): el número de su tier"]
  C[vip_limits: un valor por tier y clave] --> L
```

1. **Base:** `vip_memberships.tier` (`vip` por defecto, o `premium`), `vip_tier()` y la tabla `vip_limits` con los números de los dos tiers. `is_vip()` sigue dando verdadero para los dos: las cerca de 30 funciones que la usan no cambian. Solo cambian las que leen un número: `mm_block`, `mm_my_profile`, los puntos por mix, los clips por partida, `saved_search_save` y `csgo_preset_save`.
2. **API y web:** el tier en el estado VIP, elegirlo al otorgar (Administración › Usuarios y Códigos), los números en la página de cada beneficio y una insignia propia.
3. **Manual, términos y changelog.**

El armado de equipos (`mm_best_split_ex`) ya acepta varios bloqueos por jugador, porque los admins no tienen tope. Antes de abrirlo hay que simular salas con muchos bloqueos: con 2 por cuenta es más fácil que no se puedan cumplir todos. Hoy el bloqueo ya es "preferencia, no garantía".

## Para decidir

1. ¿Premium arriba? (recomendado)
2. ¿Valen los números de la columna "Tier alto"? Los que no dicen "Daniel" son propuesta.
3. Si a alguien con VIP le das Premium por un mes, ¿el VIP se pausa o sigue corriendo? Recomendado: sigue corriendo; es lo más simple y se puede compensar a mano.
4. Al vencer Premium con 2 bloqueados, ¿qué pasa con el segundo? Recomendado: queda guardado, pero solo cuenta el más viejo.
5. ¿Cómo se consigue? Hoy el VIP lo da un admin a mano o un código.

## Lo que ya había propuesto Kyan

En `kyan/vip` (2026-11-19, bitácora `2026-10-29-hacete-vip`) hay un prototipo de la página "Hacete VIP". Su pendiente es el mismo de este plan: si Premium y VIP son dos niveles o uno. Tiene un solo nivel, con precios de ejemplo (1 mes $3.000, 3 meses $8.100, 6 meses $15.300 argentinos), 3 días de gracia al vencer y qué pasa después con cada beneficio. Sirve de base para la página de los dos tiers.
