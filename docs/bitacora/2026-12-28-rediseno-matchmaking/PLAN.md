# Plan: rediseño de la experiencia de matchmaking

> Estado: **propuesta pendiente de aprobación**. Rama de trabajo: `kyan/newcmleague`. No se implementan cambios de interfaz hasta aprobar este plan.

## Decisiones de diseño

| Tema | Decisión | Motivo |
|---|---|---|
| Alcance | Experiencia completa: página Jugar, equipo/grupo, configuración de cola, búsqueda, aceptación, sala y veto. | Mejorar el recorrido de matchmaking de punta a punta. |
| Estilo | Identidad original de CMLeague, construida sobre el lenguaje visual que ya usa el frontend. No replicar FACEIT ni otra plataforma. | Que el matchmaking se sienta parte del producto y tenga personalidad propia. |
| Colores | Usar exclusivamente los tokens actuales: naranja de marca, negro/grises, superficies del tema y colores semánticos existentes. | Mantener coherencia con el frontend real. |
| Rosa | No usar rosa ni recuperar la paleta anterior. | Decisión explícita del usuario. |
| Prioridad | Desktop-first. Diseñar y ajustar primero la experiencia de escritorio; después adaptar el resultado a tablet y móvil sin perder funciones. | La prioridad de diseño y composición es escritorio. |
| Funcionalidad | Preservar contratos, reglas, permisos, consultas, sockets, mutaciones y estados actuales. | Es un rediseño visual/UX, no un replanteo de matchmaking ni de backend. |
| Dependencias | No agregar ni actualizar paquetes. | Resolver con componentes y utilidades existentes. |
| Entrega | Cambios acotados, pruebas asociadas cuando sea viable y commits Conventional Commits en español. | Facilitar revisión y reversión. |

## 1. Dirección visual

- Crear una interfaz competitiva, limpia y reconocible como CMLeague; evitar que parezca una plantilla genérica o una copia de FACEIT.
- Usar `--background`, `--foreground`, `--card`, `--muted`, `--muted-foreground`, `--border`, `--primary`, `--primary-foreground`, `--accent`, `--destructive` y `--win` desde los tokens existentes.
- Respetar tema claro y oscuro. En oscuro, el primario es el naranja de marca; en claro se conserva la variante naranja definida por el frontend.
- Usar colores semánticos existentes para victoria/derrota, errores, avisos y niveles; no inventar una segunda paleta.
- No fijar hexadecimales ni crear tokens de color locales salvo que se justifique y se documente.
- Mantener tipografía, radios, bordes y componentes compartidos del frontend.
- Priorizar jerarquía, alineación, densidad de información, contraste y consistencia sobre efectos decorativos.

## 2. Áreas a revisar y mejorar

1. **Jugar / página principal**
   - Dar jerarquía clara a título, estado general, equipo y acción principal.
   - Organizar la composición desktop para que equipo y panel de búsqueda se lean como las dos áreas principales.
   - Hacer más legible la configuración de modo y región, el ELO/nivel y la disponibilidad de servidores.
   - Evitar que datos secundarios compitan visualmente con «Buscar partida».
2. **Equipo y grupo**
   - Mejorar lectura de integrantes, líder, invitaciones, solicitudes pendientes y lugares que completará la cola.
   - Unificar tamaños, alineación y estados de tarjetas sin quitar cosméticos existentes.
   - Diseñar primero la distribución de escritorio y adaptar después las tarjetas a pantallas angostas.
3. **Búsqueda en cola**
   - Diferenciar con claridad buscando, cola cerrada, sin servidor, penalización, bloqueo y espera.
   - Dar mejor jerarquía a tiempo transcurrido, espera estimada, ventana de ELO y cancelar.
   - No prometer estimaciones ni disponibilidad que no vengan de los datos existentes.
4. **Confirmación y transición a sala**
   - Revisar jerarquía y legibilidad del diálogo de aceptación, temporizador y acciones.
   - Mantener sonidos, notificaciones y comportamiento de aceptación automática.
5. **Sala y veto**
   - Mejorar lectura de ambos equipos, marcador, estado, servidor, mapa y acciones.
   - Diseñar una composición desktop clara para equipos y centro de sala, sin esconder información relevante.
   - Hacer más clara la secuencia de veto: turno, capitán, tiempo restante, mapas disponibles, baneos y picks.
   - Conservar estados en vivo, mapa final, estadísticas postpartida, chat y acciones contextuales.
6. **Adaptación responsive y accesibilidad**
   - Una vez consolidada la composición desktop, adaptar tablet y móvil: orden de contenido, apilado de columnas, navegación y controles táctiles.
   - Revisar overflow, foco, teclado, contraste y nombres accesibles.
   - Respetar `prefers-reduced-motion` y no introducir animaciones que distraigan durante el veto.

## 3. Archivos y módulos de partida

Punto de partida (la implementación puede tocar componentes hijos existentes si la auditoría lo justifica):

- `web/frontend/src/features/matchmaking/PlayPage.tsx`
- `web/frontend/src/features/matchmaking/PlayBar.tsx`
- `web/frontend/src/features/matchmaking/GroupSlots.tsx`
- `web/frontend/src/features/matchmaking/AcceptDialog.tsx`
- `web/frontend/src/features/matchmaking/VetoBoard.tsx`
- `web/frontend/src/features/matchmaking/room/MatchRoom.tsx`
- `web/frontend/src/features/matchmaking/room/RoomHeader.tsx`
- `web/frontend/src/features/matchmaking/room/RoomOverview.tsx`
- Componentes de chat y sala que sean necesarios para mantener consistencia.

## 4. Restricciones

- Rama de trabajo: `kyan/newcmleague`; `main` es solo lectura.
- No cambiar API, base de datos, migraciones, plugins, infraestructura ni configuración de producción.
- No cambiar algoritmos, criterios de emparejamiento, ELO, regiones, reglas de party, permisos ni contratos de eventos.
- No desplegar, crear PR ni hacer merge.
- No probar contra producción ni datos reales de jugadores.
- No agregar dependencias.
- No afirmar que build, typecheck, lint, pruebas o QA visual pasaron si no se ejecutaron.
- No levantar ni reiniciar servicios locales si no están disponibles.

## 5. Validación y entrega

- Comparar cada pantalla con el comportamiento actual antes de modificarla.
- Revisar primero escritorio en los anchos que permita el entorno; luego tablet y móvil.
- Añadir/ajustar pruebas de componentes o lógica solo cuando el cambio lo requiera; evitar tests frágiles basados en clases de estilo.
- Revisar tema claro/oscuro si existe un entorno local disponible y autorizado.
- Si no se puede ejecutar navegador o entorno local, registrar explícitamente la limitación; no fabricar capturas ni afirmar QA visual.
- Actualizar `DOCUMENTACION.md` y `GUIA_IMPLEMENTACION.md` con el resultado real y las limitaciones.
- Crear commits pequeños en `kyan/newcmleague`, sin PR, merge ni deploy.
