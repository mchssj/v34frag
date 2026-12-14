# QA CS:GO, etapa 3b de "todo por juego" (2026-12-12)

Cuentas: `admin` (daniloev), `csgo_sinvip` y `csgo_prueba` (solo para leer). Ambiente: worktree `v34frag-csgoweb`, web `localhost:5173`, API `localhost:8787` y Supabase local, con el replanteo 186 aplicado (`tierlists.game` existe).

Recorrido, en v34 y en CS:GO (con el selector de arriba y con `localStorage`):

- Administración › Servidores y ELO: el resumen, Servidores, Demos, Reglas del ELO, Ajustes manuales y Mixes por revisar.
- Administración › Matchmaking: las siete pestañas.
- Administración › Clips: Clips, Para revisar y Reglas.
- Perfil público: Resumen, Tierlists, Comentarios y Clips.
- Mi perfil: Visitas y Clips.
- Tierlists: crear, editar, buscar equipos, destacar, copiar, el tope de 10 y la página de una tierlist (también a 390 de ancho).
- Comentarios del muro y de una tierlist, `/equipo` y la campana.
- Las 9 páginas del manual en `/help`.
- La API directa de cada endpoint del plan (sección 3).

Lo que no se pudo probar y por qué:

- **No hay ninguna partida de CS:GO en la copia** (`matches.game` es todo `v34`). Por eso Demos, Mixes por revisar, Salas, Métricas, Aceptaciones y Clips de CS:GO solo se vieron vacíos. Tampoco se pudo comprobar que el renderizador no tome un clip de CS:GO, ni el aviso `season_ranked` de CS:GO (necesita mixes). Esas dos cosas se revisaron solo leyendo `clips.ts` y `tg_notify_player_elo`, que llevan el `game`.
- **`csgo_prueba` no sirve para ajustes ni para la cosmética:** su ficha tiene el id `00000000-0000-0000-0000-0000000c5601`, que no es un UUID válido para zod, y la API lo rechaza con `400` en `player_ids`. Los ajustes y las tierlists se probaron con `csgo_sinvip`.

## Hallazgos

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|
| 1 | medio | Perfil público › Clips, con CS:GO elegido | La pestaña **Clips** no sale en la barra, pero si la URL trae `?tab=clips` (un enlace compartido, o cambiar de juego estando en esa pestaña) aparece como **Clips 0**. Debajo muestra todos los clips **de v34** del jugador (ACE en nuke_old_blue_ep, etc.) con CS:GO elegido. | CS:GO arriba → `/player/daniloev?tab=clips`. Se ve "Clips 0" y "Destacado 1 de 50" con mapas de v34. Pasó en los dos recorridos de admin. | En CS:GO, sin pestaña Clips: volver a Resumen, o mostrar el aviso de que todavía no hay videos de CS:GO. | `web/frontend/src/features/player/components/PlayerTabs.tsx:122` (`… \|\| tab === "clips"`) y `:169`. Captura `e2e/qa/capturas/qa-csgo-3b/csgo-player-daniloev-clips.png` |
| 2 | medio | Administración › Servidores y ELO › Ajustes manuales › Historial | Al cambiar de juego no se vuelve a la página 1. Desde la página 3 de v34, al pasar a CS:GO el historial dice "Todavía no hay ajustes manuales del ELO de CS:GO.", aunque CS:GO tenía 2. | v34, Historial → **Siguiente** dos veces → elegir CS:GO arriba. Reproducido 2 de 2. | Volver a la página 1 al cambiar de juego (o mostrar la paginación con el total real). | Capturas `pag-1.png` y `pag-2.png`. `AdjustmentsTab.tsx:388` (`useState(1)` sin reiniciar con `game`). Por el código, Demos (`DemosTab.tsx:59`) y Administración › Clips (`ListTab.tsx:108`) tienen el mismo patrón; no se reprodujo porque CS:GO no tiene demos ni clips. |
| 3 | medio | Ajustes manuales en CS:GO (base) | Deshacer **todos** los ajustes de CS:GO de un jugador que no tenía ELO de CS:GO le deja una fila en `player_elo` (`csgo:…`) con 1000 de ELO y el máximo del ajuste. Desde ahí sale en el ranking de CS:GO (`/mm/ranking/csgo`: puesto 1, elo 1000, `peak_elo` 1225, 0 partidas), tiene nivel 4 de CS:GO junto a su nombre y entra al banco de las tierlists de CS:GO. Esto contradice "sin ELO en CS:GO no hay insignia". | Ajuste +30 a `csgo_sinvip` en CS:GO → **Deshacer** → `select * from player_elo where steam_id like 'csgo:%'` devuelve `1000 \| 1030`. Reproducido 2 veces (+25/+200 y +30). | Que deshacer el único ajuste de alguien sin partidas de ese juego borre la fila, o que el máximo y el ranking no lo cuenten. Probablemente en v34 pasa lo mismo, pero ahí casi nadie está sin ELO. | API `GET /players/csgo_sinvip?game=csgo` → `"elo":1000,"level":4,"peak_elo":1225` después de deshacer |
| 4 | bajo | Ajustes manuales › "Así quedan" | Si eliges un jugador y después cambias el juego de arriba, la ficha elegida conserva el ELO del otro juego. La vista previa calcula sobre ese valor (CS:GO: "1000 → 1020", cuando su ELO de CS:GO era 1025). El POST va bien, con `game: csgo`. | v34 → buscar "sinvip" y elegirlo → cambiar a CS:GO. | Vaciar a los elegidos o volver a pedir su ELO al cambiar de juego. | `aj-03-cambio-a-csgo-con-elegido.png`; `AdjustmentsTab.tsx:58` (`picked` no depende de `game`) |
| 5 | bajo | Administración › Matchmaking › Métricas | Sin datos, la tarjeta queda en blanco: solo los botones 7 días y 30 días, sin explicación. En CS:GO pasa siempre (`/admin/mm/stats?game=csgo` → `[]`). En v34, con 7 días, también pasa. Es anterior a la 3b, pero ahora se ve cada vez que se elige CS:GO. | CS:GO arriba → Matchmaking → Métricas. | Un estado vacío como el de Salas ("Todavía no hubo partidas de CS:GO en estos días"). | `csgo-mm-Métricas.png`; `StatsPanel.tsx` no tiene caso vacío |
| 6 | bajo | Campana: avisos de CS:GO | "Un admin te ajustó el ELO en CS:GO" y "Subiste a nivel 6 en CS:GO" llevan a tu perfil, pero no cambian el juego. Con v34 elegido se abre el perfil de v34, sin la tarjeta de ese ajuste ni ese nivel. | `csgo_sinvip` con v34 arriba → campana → **Ver** en el aviso de CS:GO. | Que el enlace abra el perfil en el juego del aviso o lo cambie. | `j-v34-campana.png`; `model.ts:746` (`link: profile`) |
| 7 | bajo | Manual `admin/elo-y-mixes`, "Ajustes manuales" | El manual dice que el tipo es **Cambio** o **ELO final**, y la web dice **Sumar o restar** y **Fijar en** (Cambio y ELO final son los rótulos del campo). También dice "el jugador lo ve en la campana", y la web dice "Lo ve el jugador en su historial de ELO". El historial del perfil (`elo-history`) no trae los ajustes: salen aparte, en la tarjeta "Ajustes de ELO". Es anterior a la 3b. | Leer `/help/admin/elo-y-mixes` y mirar la pestaña. | Los mismos nombres en los dos lados y un solo lugar donde se ve. | `docs/manual/admin/elo-y-mixes.md:32-38`; `AdjustmentsTab.tsx:204,216,259` |
| 8 | bajo | Tierlists, tarjetas de "Ver otras tierlists" | Dice "1 items" en singular. Es anterior a la 3b. | Perfil › Tierlists con una tierlist de un solo ítem. | "1 ítem". | `j-csgo-perfil-tierlists.png` |

### Conocido y no contado como nuevo

- **`GET /api/v1/cosmetics` → 400.**
  - En este recorrido **no salió en Administración › Clips**: lo revisé en v34 y en CS:GO, con las pestañas Clips y Para revisar.
  - **Sí sale en `/equipo` (Quiénes somos)**, en los dos juegos y en cada pasada. La causa es la ficha de `csgo_prueba` (VIP, por eso está en la lista): su id `00000000-0000-0000-0000-0000000c5601` no pasa `z.uuid('Id de ficha inválido')` de `web/backend/src/schemas/shop.ts:54`.
  - `shop.ts` no tiene cambios en el worktree, así que **es anterior a esta etapa** y viene de los datos de QA. Toda lista que incluya a `csgo_prueba` pierde la cosmética de todos.
  - Lo mismo hace que `POST /admin/elo/adjustments` rechace a `csgo_prueba`.
- **El buscador por alias no encuentra nombres con `_`.** `searchTerm` cambia el `_` por un espacio: "csgo_sinvip" no da resultados y "sinvip" sí. Es anterior a la 3b y vale para todas las búsquedas.

## Lo que sí funciona (comprobado)

- **Servidores y ELO:**
  - El resumen de arriba es del juego: en CS:GO, "0 de 1 · CS:GO local de pruebas"; en v34, "0 de 7".
  - Servidores, Demos (`/admin/demos` y `/summary` con `game`) y Mixes por revisar (`/matches?review=pending&game=` y `/mixes/live?stale=true&game=`) también.
  - Reglas del ELO dice "Son las mismas para todos los juegos".
- **Ajustes manuales:**
  - El texto del formulario nombra el juego.
  - El POST lleva `game`, y el ajuste se guarda con la clave `csgo:…`.
  - El historial se filtra (v34: 71, en 4 páginas; CS:GO: solo los de CS:GO). La API acepta `game` y rechaza un juego que no existe con un 400 claro.
- **Perfil › Resumen:** la tarjeta "Ajustes de ELO" muestra los del juego (`/players/{id}/elo-adjustments?game=`). En v34 no aparecen los de CS:GO.
- **Matchmaking:** Servidores, Salas, Métricas y Aceptaciones piden `?game=`. General, Mapas (`/admin/mm/maps/5v5`) y Sonidos, no.
- **Tierlists (API y web):**
  - Se crean en el juego elegido ("De CS:GO, el juego elegido arriba"), con el banco del ranking de CS:GO.
  - Una de CS:GO rechaza un equipo de v34: "Uno de los equipos es de otro juego: esta tierlist es de CS:GO". El buscador del editor pide `/teams?…&game=csgo`.
  - El tope de 10 es por juego: la 11.ª de CS:GO se rechaza y una de v34 entra igual. La copia también respeta el tope del juego.
  - Hay una destacada por juego: destacar una de CS:GO no quita la de v34.
  - La copia es del juego de la original.
  - La página muestra la insignia del juego, y el nivel en sus comentarios es el del juego de la tierlist, aunque arriba esté el otro juego.
  - A 390 de ancho se ve bien.
- **Nivel junto al nombre:**
  - En el muro, las visitas (`/me/profile-visits?game=`), los comentarios de una tierlist y `/staff?game=`, sale el del juego elegido.
  - En CS:GO, quien no tiene ELO sale sin insignia (`level: null`).
  - Las acciones del muro y de las visitas mandan `game`, así que la respuesta no pisa el caché del otro juego.
- **Clips:**
  - Administración › Clips: en CS:GO filtra (`/admin/clips?game=csgo`) y muestra el aviso. **Para revisar** no se filtra por juego, como dice el manual (solo hay videos de v34).
  - Mi perfil › Clips en CS:GO avisa: "los de acá son tus jugadas de CS:S v34".
  - En la barra del perfil público no aparece la pestaña Clips en CS:GO (salvo el caso del hallazgo #1).
- **Avisos:** `elo_adjusted` (también al deshacer) y `level_changed` llevan `game: "csgo"`, y la campana dice "en CS:GO". Los de v34 no lo dicen.
- **Manual:** las 9 páginas cargan sin errores, y lo que dicen de la 3b coincide con la web, salvo el #7.
- **La base quedó como estaba:**
  - 34 tierlists, 71 filas en `elo_adjustments` y 0 filas de `player_elo` con `:`.
  - El md5 de `player_elo`, `tierlists` y `elo_adjustments` es igual al del principio.
  - `profile_comments` está en 34 y `tierlist_comments` en 6.

## Lo que quedó creado

Nada sin deshacer. Lo creado y borrado:

- **Ajustes de ELO de CS:GO a `csgo_sinvip`:** ids 82 (+25), 83 (+200) y 84 (+30). Se deshicieron por la API y quedaron fuera de `elo_adjustments`. La fila `player_elo` `csgo:76561190000000002` que dejaron (hallazgo #3) se borró a mano.
- **10 avisos de `csgo_sinvip`** (ids 27532–27541), borrados.
- **13 tierlists `QA …`** (12 de `csgo_sinvip` y la copia del admin), borradas con sus ítems y comentarios. Una más, "QA cs 10", se borró antes por la API.
- **2 comentarios en el muro de `csgo_sinvip`**, borrados.
- **1 visita de `csgo_sinvip` al perfil de daniloev**, borrada.
- **`profile_visits` pasó de 3259 a 3250 filas.** No fue un borrado del QA: `profile_visit` borra sola las visitas viejas cuando entra una nueva, y la más vieja que queda es del 2026-11-08.
- Las pruebas temporales y `test-results/qa-csgo` se borraron. Las capturas quedan en `web/frontend/e2e/qa/capturas/qa-csgo-3b/`, que git ignora.

## Ideas (no son bugs)

- **Demos › "Espacio en R2" en CS:GO:** dice "0 B". El bucket es uno solo: convendría decir "de CS:GO" o mostrar el total.
- **Mi perfil › Clips en CS:GO:** el botón **Ver mi ficha** lleva al perfil público en CS:GO, donde no está la pestaña Clips. Podría abrir la ficha en v34.
- **Términos, "Demos, clips y transmisiones":** dice que las mejores jugadas "se graban como clips". Para CS:GO hoy solo se anotan. Si se quiere ser exacto, una línea "(en CS:GO, todavía sin video)".
- **Nivel en v34:** quien no tiene ELO de v34 sale con nivel 4 (el ELO inicial) en el muro y en los comentarios, y con "—" en Inicio. Es lo decidido en el plan (solo fuera de v34 va `null`), pero los dos juegos se comportan distinto.
