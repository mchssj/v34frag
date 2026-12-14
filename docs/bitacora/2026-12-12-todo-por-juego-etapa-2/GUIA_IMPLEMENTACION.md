# Todo separado por juego, etapa 2: guía de implementación

## Estado

Etapa 2 hecha y probada en local el 2026-12-12, a la espera de que Daniel la pruebe. **Sin commit y sin aplicar en producción.** Falta la etapa 3 (torneos, PCW, ajustes de ELO y el resto de Administración).

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/supabase/184_todo_por_juego_2.sql` y su inversa | Nuevos |
| `csgo_port/web/184_todo_por_juego_2.patch` | Nuevo: API, web, sus pruebas, manual y términos. Va después de `183_todo_por_juego.patch` |
| `csgo_port/README.md` | El `184` y su parche en el orden para aplicar |
| `docs/bitacora/2026-12-12-todo-por-juego-etapa-2/` | Esta carpeta |

Los plugins y el launcher no cambian.

## Despliegue

No hubo. Para aplicarlo, con lo demás del port ya puesto (ver `csgo_port/README.md`, "Orden para aplicar"):

1. Respaldo de la base.
2. `csgo_port/supabase/184_todo_por_juego_2.sql`, después del `183`. Se niega si falta el `183` o si el `184` ya está.
3. `git apply csgo_port/web/184_todo_por_juego_2.patch`, después del `183_todo_por_juego.patch`.
4. API y web **en la misma tanda que la base**: la API nueva lee las vistas `*_by_game` y la columna `game` de las listas.

```mermaid
flowchart LR
  A[Respaldo] --> B[Replanteo 184]
  B --> C[Parche web 184]
  C --> D[API y web juntas]
```

## Pruebas

### Base

- **En una copia (`qa_184`, ya borrada):** aplicar, inversa y volver a aplicar dejan el esquema idéntico (funciones, vistas, columnas, claves, índices y permisos). Se probó dos veces: la segunda, con el arreglo del ELO del MVP en `mix_list`.
- **`pruebas/prueba_todo_por_juego_2.sql`** pasa sus 6 grupos: v34 sin cambios; CS:GO aparte (estadísticas, ranking, mapas, partidas, búsqueda y comparador); la tabla de temporada en vivo por juego; widget, tarjeta y cola; medallas; y el cierre de la temporada (tabla, medallas, campeón, recaps, resúmenes y `player_season_list`). El reinicio del ELO de CS:GO da 2000 → 1550 (piso 1500 y 10 %). Termina en `rollback`.
- **Tiempos:** el ranking por juego tarda unos 24 ms (el de siempre, 18 ms); la tabla de temporada, unos 36 ms.
- **Base local:** el `184` aplicado (`replanteo184_respaldo`, 44 filas). Siguen 103 baneos, 225 equipos y 150 medallas.

### API y web

- **API:** `tsc` sin errores y 804 pruebas (una nueva: la temporada activa de otro juego).
- **Web:** `tsc` y ESLint sin errores, Prettier en lo tocado y 952 pruebas.
- **Parche:** el árbol de la etapa 1 más `184_todo_por_juego_2.patch` da exactamente el árbol que se probó.

### Navegador (copia local, como admin)

Con una partida de CS:GO de prueba (`csgo_prueba` gana 13-7 a `csgo_sinvip` en de_mirage):

- **Partidas:** en v34, 15 filas. Al cambiar a CS:GO con el menú de arriba, **sin recargar**, queda solo la de CS:GO, con sus números (2 jugadores, de_mirage, 20 rondas).
- **Ranking:** en CS:GO, la tabla de la temporada con los dos jugadores y sus filtros, sin la pestaña aparte. En v34, las 25 filas de siempre.
- **Perfil:** en CS:GO, nivel 4, 1025 de ELO, rating, K/D, partidas y mapas de CS:GO. En v34, la misma ficha sin mixes.
- **Comparador:** ELO, estadísticas y "como rivales: 1".
- **Partida:** "CS:GO · CS:GO local de pruebas" junto al servidor.
- **Administración › Medallas** con **Copiar de CS:S v34** y las de temporada marcadas "Todos los juegos". **Temporadas** con el texto nuevo. **Jugar** con los modos de CS:GO.

La partida y el ELO de la prueba se borraron.

### QA del agente `qa-csgo` y arreglos

El agente recorrió la web con todos los roles (reporte en `docs/qa/reportes/2026-12-12-csgo-etapa-2.md`, del worktree de `main`). Partidas, Ranking, perfil, comparador, Jugar y el widget separaban bien los juegos. Lo que marcó se arregló:

1. **Desglose de ELO (`/elo`):** mostraba los mixes de todos los juegos. Ahora `my_elo_breakdown` recibe `p_game` (en el `184`) y la página dice de qué juego son.
2. **Inicio › Top jugadores:** era el de v34. Ahora es el del juego, sin los que no tienen ELO en él, y con un mensaje si nadie jugó.
3. **Administración › Temporadas › Historial:** el campeón y las medallas son los del juego elegido.
4. **Administración › Temporadas, la activa:** "En el ranking de CS:GO" cuenta la tabla del juego.
5. **Perfil:** los ajustes de ELO (de v34 hasta la etapa 3) no salen en otro juego.
6. **Estadísticas de una temporada cerrada sin mixes del juego:** la API dice "Esa temporada no tiene resumen de este juego" y la página ya no lo tapa con "se publican cuando termina".
7. **Ranking vacío sin filtros:** "Nadie jugó mixes de CS:GO en esta temporada" en vez de "No hay jugadores con esos filtros".
8. **Logros elegidos a mano:** si ninguno es del juego que se mira, el resumen del perfil muestra los automáticos.
9. **Partidas en CS:GO:** el texto de arriba dice que los PCW y torneos son de v34 por ahora.
10. **Administración › Medallas en CS:GO:** no nombra las de Comunidad, y el diálogo de Copiar avisa que las de Comunidad y torneos no se copian.
11. **Tarjeta para redes:** daba 500 con una ficha de id viejo (no cumple el formato estricto de UUID). La API ahora acepta cualquier UUID que acepte Postgres en esas rutas.

Después de los arreglos: el ciclo del `184` en una copia (6 de 6, ida y vuelta sin diferencias, respaldo de 44), la API con 804 pruebas, la web con 952, y el recorrido en el navegador de cada punto salvo el 8 (no hay medallas de CS:GO en la copia). La partida y el ELO de la prueba se borraron.

### Sin probar

- El cierre real de una temporada desde la web (sí en la prueba de la base).
- Copiar las medallas desde la web (sí `medal_copy_game` en la base).
- El widget en OBS con la URL de CS:GO.

## En qué se apartó del plan

- **El ELO del MVP de un mix** (`mix_list`) salía con el ELO de v34: se agregó al `184`.
- **El desglose de ELO** (`my_elo_breakdown`) no estaba en el plan: lo encontró la QA y se agregó al `184`.
- **La pestaña Mapas del perfil** en CS:GO mostraba el catálogo de mapas de v34, sin partidas: en otro juego muestra solo los jugados, porque el catálogo es de v34.
- **El widget** lleva el juego en la URL (`j=csgo`), sin un campo nuevo: usa el juego elegido arriba al copiar la URL.
- **Al cambiar de juego** se vuelve a pedir lo de la cola, porque sus claves no llevan el juego.
- **Términos y privacidad:** dos aclaraciones (recap y reinicio por juego) y la fecha.

## Quedó para la etapa 3

- Torneos y PCW de otro juego (hoy Partidas lo dice en su mensaje vacío).
- Los ajustes de ELO (Administración › Servidores y ELO) y su desglose.
- El nivel social (visitas, comentarios, Quiénes somos y tierlists) y el perfil de Steam, que siguen con el nivel de v34.
- Lo destacado de un mix (`MixHighlights`) y la tienda, que piden la ficha de v34.

## Problemas viejos encontrados, sin tocar

- **Ids que no son UUID válidos:** la ficha de prueba `csgo_prueba` (`00000000-…-0000000c5601`) da 400 en la API en el muro, las visitas, los clips, las tierlists y los cosméticos, porque la API valida el formato. Es un dato de prueba de antes; con una ficha real no pasa.

## Cómo revertir

1. Revertir el parche web: `git apply -R csgo_port/web/184_todo_por_juego_2.patch`.
2. Correr `csgo_port/supabase/reversas/184_todo_por_juego_2.sql`. Se niega si ya hay tablas de temporada, medallas o definiciones de otro juego: hay que borrarlas antes, porque al volver no tendrían dónde quedar.
