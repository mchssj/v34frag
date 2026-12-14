# Todo separado por juego, etapa 3b: guía de implementación

## Estado

Etapa 3b hecha y probada en local el 2026-12-12, a la espera de que Daniel la pruebe. **Sin commit y sin aplicar en producción.** Con ella termina el pedido de tener todo separado por juego.

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/supabase/186_todo_por_juego_3b.sql` y su inversa | Nuevos |
| `csgo_port/web/186_todo_por_juego_3b.patch` | Nuevo: API, web, sus pruebas y el manual. Va después de `185_todo_por_juego_3a.patch` |
| `csgo_port/README.md` | El `186` y su parche en el orden para aplicar, y el pendiente de los videos de CS:GO |
| `docs/bitacora/2026-12-12-todo-por-juego-etapa-3b/` | Esta carpeta |

Los plugins, el launcher, los términos y la privacidad no cambian.

## Despliegue

No hubo. Para aplicarlo, con lo demás del port ya puesto (ver `csgo_port/README.md`, "Orden para aplicar"):

1. Respaldo de la base.
2. `csgo_port/supabase/186_todo_por_juego_3b.sql`, después del `185`. Se niega si falta el `185` o si el `186` ya está.
3. `git apply csgo_port/web/186_todo_por_juego_3b.patch`, después del `185_todo_por_juego_3a.patch`.
4. API y web **en la misma tanda que la base**: la API nueva lee `tierlists.game`, `admin_demo_summary_by_game` y la columna `game` de las vistas de ajustes, clips y demos, y llama a funciones con `p_game`.

Mientras la API vieja siga andando con el `186` ya aplicado, todo le responde como v34: las funciones que cambiaron de argumentos tienen `p_game` con v34 por defecto, salvo `mm_admin_accept_times`, donde sin juego trae todos.

**El grabador de clips** no cambia: `clip_render_claim` ya no le da clips de CS:GO.

```mermaid
flowchart LR
  A[Respaldo] --> B[Replanteo 186]
  B --> C[Parche web 186]
  C --> D[API y web juntas]
```

## Pruebas

### Base

- **En una copia (`qa_186`, ya borrada) y después en la base local:** aplicar, inversa y volver a aplicar dejan el esquema idéntico: funciones, vistas, columnas, claves, índices y permisos. Se probó con el `186` original y otra vez con el arreglo de la QA.
- **`pruebas/prueba_todo_por_juego_3b.sql`** pasa sus 7 grupos y termina en `rollback`:
  1. Ajuste del ELO de CS:GO (de 1800 a 1850, con la clave `csgo:`): las vistas, el aviso con el juego, el recálculo, que v34 no cambie y, desde la QA, que deshacerlo no deje un ELO de CS:GO.
  2. Ajuste del armado de CS:GO contra el de v34.
  3. El nivel del juego en el muro, el staff y el autor de una tierlist.
  4. Tierlists de CS:GO:
     - el banco del ranking de CS:GO;
     - un equipo de v34 rechazado;
     - una destacada por juego;
     - `tierlists_of` y `tierlist_get`.
  5. Un clip de CS:GO que el grabador no toma y, desde la segunda QA, el aviso de mix interrumpido con el juego.
  6. Administración por juego: servidores, métricas, aceptaciones, demos y su resumen.
  7. Las tierlists de v34 sin cambios (`md5`).
- **Base local:** el `186` aplicado (`replanteo186_respaldo`, 33 filas). Siguen 34 tierlists (todas de v34), 71 ajustes del ELO y ningún ELO de CS:GO.

### API y web

- **API:** `tsc` sin errores y 807 pruebas. Es nueva "no reprocesa los clips de CS:GO".
- **Web:** `tsc` y ESLint sin errores, Prettier en lo tocado y 954 pruebas. Es nueva la de los avisos de ELO con el juego.
- **Prueba suelta:** la de `ReportsPanel` falló una vez por tiempo con toda la tanda corriendo. Sola pasa siempre, y la tanda siguiente pasó entera.
- **En vivo, con `curl`:**
  - `staff`, `admin/mm/servers`, `stats`, `accept-times`, `admin/demos`, su resumen, `admin/clips` y `admin/elo/adjustments` con `?game=csgo` traen solo lo de CS:GO.
  - Un ajuste de CS:GO y una tierlist de CS:GO, creados y borrados, se comportaron como dice el plan. La tierlist rechazó un equipo de v34 con el mensaje de la base.
- **Parche:** el árbol de la etapa 3a más `186_todo_por_juego_3b.patch` da exactamente el árbol que se probó.

### Navegador (copia local)

Como admin, en v34 y en CS:GO:

- Servidores y ELO (las cinco pestañas), Matchmaking (Servidores, Salas, Métricas y Aceptaciones), Clips, Quiénes somos, el perfil (Tierlists y Comentarios), Mi perfil › Clips y una tierlist de CS:GO.
- Cada pantalla pide a la API lo del juego elegido (`?game=v34` o `?game=csgo`).
- En CS:GO:
  - Clips (en Administración y en Mi perfil) muestra el aviso.
  - Quiénes somos muestra sin nivel a quien no tiene ELO de CS:GO.
  - Ajustes manuales dice "Ajusta el ELO de CS:GO…".

Todo lo de prueba se borró y se verificó: 34 tierlists, 71 ajustes, ningún ELO de CS:GO y 7036 avisos.

### QA del agente `qa-csgo` y arreglos

El agente recorrió la web como admin y como jugador. El reporte está en `docs/qa/reportes/2026-12-12-csgo-etapa-3b.md`, del worktree de `main`.

No encontró nada crítico. Separaban bien los juegos:

- los ajustes del ELO, las tierlists (tope, destacada y copia por juego), el nivel junto a los nombres y los avisos;
- las listas de Administración y el manual.

No se pudo ver con datos lo que depende de partidas de CS:GO, porque la copia no tiene ninguna: demos, mixes por revisar, salas, métricas, aceptaciones y clips. Lo marcó y se arregló:

1. **El perfil con `?tab=clips` en CS:GO mostraba los clips de v34.** Ahora en CS:GO la pestaña no existe y esa dirección abre el resumen.
2. **Al cambiar de juego, el historial de ajustes se quedaba en la página que tenía** y decía que no había ajustes. Ahora Ajustes manuales, Demos, Administración › Clips y Aceptaciones vuelven a empezar al cambiar de juego.
3. **Deshacer todos los ajustes de CS:GO de alguien sin partidas de CS:GO le dejaba un ELO de 1000.** Con eso salía primero en el ranking de CS:GO, con nivel, y entraba al banco de las tierlists. Ahora `elo_remove_adjustment` borra ese ELO cuando no le quedan partidas ni ajustes en ese juego. Está en el `186` y en la prueba.
4. **"Así quedan" calculaba con el ELO del juego anterior** si se cambiaba de juego con jugadores elegidos. Se arregla con el 2: el formulario vuelve a empezar.
5. **Métricas sin datos quedaba en blanco.** Ahora dice "No hubo salas de CS:GO en los últimos 7 días".
6. **Un aviso de CS:GO abría el perfil en v34.** Ahora abre la web en el juego del aviso.
7. **El manual `admin/elo-y-mixes` usaba otros nombres** ("Cambio" y "ELO final"). Ahora usa los de la web: "Sumar o restar" y "Fijar en", y el motivo se ve en el historial y en el aviso.
8. **"1 ítems"** en las tarjetas de tierlists: ahora "1 ítem".

**El `400` de `GET /cosmetics`:** sale en Quiénes somos por la ficha de prueba `csgo_prueba`, cuyo id (`00000000-…-0c5601`) no es un UUID válido para la API. Viene de los datos de QA y de antes de esta etapa, y no pasa con datos reales.

### Segunda pasada de `qa-csgo` (2026-12-13) y arreglos

El agente confirmó los 8 arreglos de la primera pasada. Esta vez armó en la base local mixes, stats, clips, una demo y un mix interrumpido de CS:GO, y los borró al terminar. Con esos datos, Demos, Mixes por revisar, Métricas, Aceptaciones, Clips, Partidas y el perfil muestran solo lo de CS:GO, y en v34 no aparece nada de eso. La base quedó como al empezar: los mismos conteos de `matches`, `match_player_stats`, `match_clips` y `notifications`, y los mismos `md5`. El reporte está en `docs/qa/reportes/2026-12-13-csgo-etapa-3b-2.md`, del worktree de `main`. Lo que marcó:

1. **Deshacer un "Fijar en" da "El servidor está ocupado" y no se deshace.** Viene de antes del `186` y pasa también en v34: ver "El recálculo del ELO en producción", más abajo. Sin cambios en esta etapa.
2. **En Administración › Clips de CS:GO, un clip con la demo subida decía "Sin demo"**, caía en el filtro "En cola" y se podía mandar a reprocesar, que fallaba al final. Ahora:
   - figura como **Sin video**;
   - el filtro de estado solo ofrece **Sin video** y **Rechazados**, y la API lo cuenta ahí y nunca en "En cola";
   - no hay **Reprocesar**: el soporte no puede elegir nada y el admin solo puede rechazar.
3. **Al cambiar de juego, cada lista se pedía dos veces.** Las dos son el mismo pedido y salen del doble montaje de React en modo desarrollo (`StrictMode`), que no pasa en producción. Aparte, Aceptaciones pedía también la lista del juego anterior, porque el selector vuelve a pedir todo lo del matchmaking. Ahora deja afuera lo de Administración, que ya lleva el juego en su clave.
4. **Al cambiar de juego se pierden los filtros de la pestaña.** Queda así a propósito, porque los filtros eran del otro juego. La documentación y el manual ahora lo dicen.
5. **El aviso de mix interrumpido de CS:GO no decía el juego.** `tg_notify_match_crashes` lo suma (también a "Se aplicó/descartó el ELO del mix"). La campana lo dice y, al tocarlo, cambia el juego de arriba. Está en el `186` y en la prueba.
6. **El formulario y el manual decían que el motivo se ve "en su historial de ELO".** Ahora dicen "en la campana y en Ajustes de ELO, en su perfil".

Después de los arreglos:

- **Base:** el ciclo del `186` (inversa, aplicar, prueba, inversa y aplicar) da 7 de 7, el esquema idéntico de ida y vuelta, y 33 definiciones respaldadas.
- **API:** 807 pruebas.
- **Web:** `tsc` y ESLint sin errores. Las 954 pruebas pasan con 4 procesos. Con todos los procesos, mientras corrían la API, la web y Docker, falló cada vez una prueba distinta por tiempo (baneos, códigos o inscripciones), y solas pasan.
- **Navegador:** en CS:GO, el filtro de estado de Clips dice "Todos, Sin video, Rechazados" y no hay **Reprocesar**; en v34, todo sigue igual. Al cambiar de juego en Aceptaciones ya no se pide la lista del juego anterior.

### El recálculo del ELO en producción (solo lectura, 2026-12-13)

Deshacer un "Fijar en" (o un ajuste con un "Fijar en" posterior, o uno hecho antes del inicio de la temporada en curso) llama a `elo_recompute_all()`, que recalcula el ELO de todos.

- En la copia local tarda **39 s** (medido en una transacción con `rollback`).
- En producción el rol `authenticated` corta a los **8 s** (`statement_timeout=8s`, igual que `authenticator`), y hay más partidas que en la copia: 1311 contra 1272.
- No se ejecutó en producción, porque bloquea `player_elo` mientras dura, con mixes en curso. Pero por los números, ahí también se cortaría: el admin vería "El servidor está ocupado" y el ajuste no se desharía.
- Hoy hay un solo "Fijar en" entre los 81 ajustes, y en los registros de la base no aparece ningún corte de esta función. Por eso no se notó.
- Viene de antes del `186` y vale para v34 también. Arreglarlo es un requerimiento aparte:
  - correr el recálculo fuera del pedido del admin (en segundo plano, con la API o un timer del VPS), o
  - hacerlo más rápido.
