# Todo separado por juego, etapa 3a: guía de implementación

## Estado

Etapa 3a hecha y probada en local el 2026-12-12, a la espera de que Daniel la pruebe. **Sin commit y sin aplicar en producción.** Falta la etapa 3b: reglas y ajustes del ELO, clips, tierlists, nivel en visitas, comentarios, Quiénes somos y lo que quede de Administración.

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/supabase/185_todo_por_juego_3a.sql` y su inversa | Nuevos |
| `csgo_port/web/185_todo_por_juego_3a.patch` | Nuevo: API, web, sus pruebas y el manual. Va después de `184_todo_por_juego_2.patch` |
| `csgo_port/README.md` | El `185` y su parche en el orden para aplicar |
| `docs/bitacora/2026-12-12-todo-por-juego-etapa-3a/` | Esta carpeta |

Los plugins, el launcher, los términos y la privacidad no cambian.

## Despliegue

No hubo. Para aplicarlo, con lo demás del port ya puesto (ver `csgo_port/README.md`, "Orden para aplicar"):

1. Respaldo de la base.
2. `csgo_port/supabase/185_todo_por_juego_3a.sql`, después del `184`. Se niega si falta el `184` o si el `185` ya está.
3. `git apply csgo_port/web/185_todo_por_juego_3a.patch`, después del `184_todo_por_juego_2.patch`.
4. API y web **en la misma tanda que la base**: la API nueva lee `map_pool.game`, `events.game` y `game_servers_public.game`, y llama a funciones con `p_game`.

Mientras la API vieja siga andando con el `185` ya aplicado, todo le responde como v34: las funciones que cambiaron de argumentos tienen `p_game` con v34 por defecto.

```mermaid
flowchart LR
  A[Respaldo] --> B[Replanteo 185]
  B --> C[Parche web 185]
  C --> D[API y web juntas]
```

## Pruebas

### Base

- **En una copia (`qa_185`, ya borrada):** aplicar, inversa y volver a aplicar dejan el esquema idéntico (funciones, vistas, columnas, claves, índices y permisos). Después de la inversa, el `md5` de `map_pool` y `mm_mode_maps` es el de antes del `185`. Se probó tres veces: la primera con el `185` original y dos con los arreglos de la QA.
- **`pruebas/prueba_todo_por_juego_3a.sql`** pasa sus 7 grupos y termina en `rollback`:
  1. Mapas por juego.
  2. Torneo `csgo_2v2`: inscripción, rechazo de un equipo de v34, cambio de modo con inscritos, siembra con el ELO de CS:GO, pool con un mapa de v34, fixture.
  3. `!match` en un servidor de cada juego y la reserva de un servidor del juego.
  4. PCW de CS:GO: contexto, oferta de un equipo de otro juego, partida y pool.
  5. Draft: baneos, pozo y elegibles del juego.
  6. v34 sin cambios (`md5` de torneos y mapas).
  7. Los arreglos de la QA: servidor de otro juego, pool con el cambio de modo, equipos parecidos, rating de la sala, `game_servers_public` y el mensaje de inscripción.
- **Base local:** el `185` aplicado (`replanteo185_respaldo`, 43 filas). Siguen 49 torneos (todos de v34), 33 mapas (26 de v34 y 7 de CS:GO), 224 equipos y 1272 partidas.

### API y web

- **API:** `tsc` sin errores y 806 pruebas. Son nuevas: el PUT del catálogo de mapas de CS:GO no toca v34, y `GET /servers/free?game=` lee el juego de `game_servers_public`.
- **Web:** `tsc` y ESLint sin errores, Prettier en lo tocado y 953 pruebas. Son nuevas: "Iniciar la partida" pide los servidores del juego, y Mi equipo muestra el modo sin el prefijo del juego.
- **En vivo, con `curl`:** `game-modes`, `events`, `maps`, `pcw/posts`, `me/pcw/context`, `admin/draft-eligible` y `servers` con `?game=csgo` traen solo lo de CS:GO.
- **Parche:** el árbol de la etapa 2 más `185_todo_por_juego_3a.patch` da exactamente el árbol que se probó.

### Navegador (copia local)

Como admin, con un torneo `csgo_2v2` de prueba creado por la API y, después de los arreglos, con dos equipos de CS:GO, un torneo, uno histórico y una PCW de CS:GO:

- **Torneos:** el de CS:GO sale en la lista de CS:GO como "CS:GO · 2v2" y no en la de v34. Crear torneo ofrece los modos y los mapas del juego elegido; un pool con de_dust2_ob da error.
- **Administración › Mapas:** el catálogo de cada juego, con su foto.
- **Partidas, Ranking y el perfil › Mapas:** siguen al juego elegido.
- **Inicio › Próximas partidas:** en CS:GO, solo la final de la copa de CS:GO; en v34, las de siempre.
- **Jugar:** pide `/maps?game=csgo`.
- **Mi equipo (CS:GO):** "Apto para 2v2 · Falta 1 para 5v5". No muestra jugador estrella porque nadie tiene rating de CS:GO.
- **PCW:** en CS:GO, "Tu anuncio" con ELO 2000, el de CS:GO. En v34: "Tienes una PCW abierta en CS:GO…", sin "Tu anuncio" y con **Publicar una PCW** apagado.
- **Sala de la final (CS:GO):** mapas de CS:GO en el veto y alineaciones sin el rating de v34. **Iniciar la partida** pide `/servers/free?kind=official&game=csgo` y dice "No hay servidores de CS:GO libres…". Se abrió el diálogo y se cerró sin iniciar.

Todo lo de prueba se borró y se verificó: 49 torneos, 1272 partidas, 224 equipos, 378 miembros, 7036 avisos, ningún ELO de CS:GO y la única PCW abierta es la de antes.

### QA del agente `qa-csgo` y arreglos

El agente recorrió la web con todos los roles (reporte en `docs/qa/reportes/2026-12-12-csgo-etapa-3a.md`, del worktree de `main`). Mapas, torneos, inscripción, siembra, draft, PCW, Partidas, equipos y la ayuda separaban bien los juegos. Lo que marcó se arregló:

1. **Una partida de un torneo de CS:GO se volvía de v34 al ponerle un servidor de v34**, y seguía así sin servidor. Ahora:
   - "Horario y servidor" e "Iniciar la partida" ofrecen solo los servidores del juego del torneo (`GET /servers?game=`, `GET /servers/free?game=`).
   - `tg_matches_game` rechaza un servidor de otro juego en la partida de un torneo o de una PCW ("Ese servidor es de CS:S v34: la partida es de CS:GO"; la API responde 409). Sin servidor, la partida vuelve al juego del torneo.
   - Al probarlo apareció otro problema: `GET /servers/free?game=` leía el juego de `game_servers`, que solo puede leer el admin, así que un organizador no habría visto ningún servidor libre. Ahora `game_servers_public` lleva el juego y se lee de ahí.
2. **El ELO de los bandos de una PCW de CS:GO era el de v34** ("Ellos +517"). Ahora `eloBySteam` recibe el juego, y lo usan las PCW, las estadísticas de una partida y los mixes en vivo.
3. **El rating de la sala de una serie de CS:GO era el de v34.** `player_recent_rating` recibe `p_game`; sin él, cuenta todos los juegos, como antes, porque lo usa el balance del matchmaking, que es de la 3b.
4. **Inicio › Próximas partidas mezclaba los juegos.** Ahora pide las del juego elegido.
5. **El buscador del torneo histórico sugería equipos de v34**, que después daban 409. `historic_team_similar` recibe el juego del torneo.
6. **Cambiar el modo a otro juego y mandar el pool en la misma llamada daba 204 y descartaba el pool**, y lo validaba contra el juego viejo. Ahora se valida contra el juego nuevo y se guarda; un mapa de otro juego da 400 ("El mapa de_ancient no es de CS:S v34"). Si no llega pool, se vacía como antes.
7. **Mi equipo con un equipo de CS:GO:** el jugador estrella es el del juego del equipo, con su ELO y sus estadísticas, y los modos dicen "2v2", no "csgo_2v2".
8. **Con una PCW de CS:GO abierta, la página de PCW de v34 la mostraba como "Tu anuncio"** sin decir el juego y dejaba publicar otra. Ahora avisa en qué juego está y apaga **Publicar una PCW**.
9. **Jugar pedía los mapas de v34.** Ahora pide los del juego elegido.
10. **El error de inscripción decía "(modo csgo_2v2)".** Ahora dice "(modo 2 vs 2)", el nombre del modo, también en v34.

Además, de las ideas del reporte: un mapa de otro juego en el pool dice "no es de CS:GO" en vez de "no está disponible", y el manual de crear torneo ya no sugiere que se pueda cambiar el modo a otro juego.

**Lo que la QA no pudo deshacer:** al publicar su PCW de prueba, `create_pcw_post` corrió `pcw_cleanup()`, que borra los bandos de PCW sin anuncio, oferta ni partida, y se llevó uno viejo que ya estaba huérfano. Por eso la copia local quedó con 224 equipos (antes 225) y 378 miembros (antes 379). Es la limpieza normal y pasa con cualquier PCW nueva. Antes de las pruebas de los arreglos se comprobó que no quedaban bandos huérfanos.

### Sin probar

- **El draft de CS:GO de punta a punta desde la web:** no hay jugadores con ranking de CS:GO en la temporada (sí en la prueba de la base).
- **Una PCW de CS:GO hasta la partida desde la web:** hacen falta 8 cuentas con ficha (sí en la prueba de la base).
- **Iniciar de verdad una partida de CS:GO:** en la copia no hay servidores de CS:GO libres.
- **`!match` en el servidor local de CS:GO** (agente `qa-csgo-servidor`): opcional en el plan, a pedido de Daniel.

## En qué se apartó del plan

- **El juego de la partida de un torneo o de una PCW** ya no lo cambia el servidor: lo encontró la QA y se agregó a `tg_matches_game`.
- **`game_servers_public` lleva el juego:** no estaba en el plan; hace falta para que el organizador vea los servidores de su juego.
- **El rating de la sala (`player_recent_rating`) y los equipos parecidos del histórico (`historic_team_similar`)** no estaban en el plan: los encontró la QA.
- **El ELO de las estadísticas de una partida y de un mix en vivo** era el de v34 desde la etapa 2. Se arregló junto con el de las PCW, porque es la misma función.
- **Un solo anuncio de PCW abierto entre los dos juegos:** la base ya lo limitaba así. Se dejó igual y la web lo avisa.
- **El modo de un torneo en la web:** al editar, solo ofrece los del juego del torneo. Por la API se puede pasar a otro juego si no hay inscritos.

## Quedó para la etapa 3b

- Las reglas y los ajustes del ELO por juego, y el balance del matchmaking por rating (`mm_balance_elos` sigue mirando todos los juegos).
- Clips, tierlists, nivel en visitas, comentarios y Quiénes somos.
- Lo que quede de Administración.

## Problemas viejos encontrados, sin tocar

- **La ficha de prueba `csgo_prueba`** (`00000000-…-0000000c5601`) no es un UUID válido para la API: `GET /cosmetics?players=…` responde 400 en Mi equipo y PCW, y no se la puede inscribir en un torneo. Es un dato de prueba.
- **El pool de un torneo sin 3.er puesto** pide al menos 3 mapas aunque todo sea BO1, porque `bo_third` vale BO3 por defecto. Pasa igual en v34.
- **Las reglas por defecto de un torneo 2v2** dicen "jugar con 4 o dar W.O.". Pasa igual en v34.

## Cómo revertir

1. Revertir el parche web: `git apply -R csgo_port/web/185_todo_por_juego_3a.patch`.
2. Correr `csgo_port/supabase/reversas/185_todo_por_juego_3a.sql`. Se niega si hay torneos de otro juego, o PCW de otro juego abiertas o por jugar: hay que borrarlos antes, porque al quitar la columna pasarían a ser de v34. Borra los mapas de otros juegos y devuelve a v34 los que quitó el `185`.
