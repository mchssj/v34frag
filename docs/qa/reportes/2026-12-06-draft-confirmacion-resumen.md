# QA de confirmación del draft: resumen (2026-12-06)

Tercera tanda, solo del torneo con draft (replanteos `173` y `175`), para confirmar los arreglos de la segunda ([`2026-12-05-draft-resumen.md`](2026-12-05-draft-resumen.md)) y probar lo nuevo: **Tu equipo de draft** en Mi equipo (`GET /me/draft-teams`) y la marca de baneado en el tablero y en **Sumar un libre**. Reportes: [admin](2026-12-06-draft-confirmacion-admin.md), [moderador](2026-12-06-draft-confirmacion-moderador.md), [soporte](2026-12-06-draft-confirmacion-soporte.md), [organizador](2026-12-06-draft-confirmacion-organizador.md) y [usuario](2026-12-06-draft-confirmacion-usuario.md).

## Confirmación de la tanda anterior

| Rol | Hallazgos | Arreglados | A medias | Siguen | Sin cambios a propósito |
|---|---|---|---|---|---|
| Admin | 25 | 18 | 4 | 1 | 1 (y 1 sin comprobar del todo) |
| Moderador | 9 | 7 | 2 | 0 | 0 |
| Soporte | 11 | 9 | 1 | 0 | 1 |
| Organizador | 13 | 11 | 1 | 0 | 1 |
| Usuario | 20 | 17 | 2 | 0 | 1 |

Lo nuevo funciona: Mi equipo (capitán, elegido y suplente; arriba del equipo oficial o en "Aún no tienes equipo"; un libre no lo ve; la lista pagina y sin sesión da 401) y la marca de baneado (tablero y Sumar un libre, sin botón; la API rechaza con 409). Los permisos del soporte y del organizador sobre el draft están bien.

## Hallazgos nuevos, sin repetir

| # | Sev. | Qué | Lo vieron |
|---|---|---|---|
| 1 | alto | **Turno con solo un baneado en el bombo:** el capitán ve "Te toca elegir" sin nadie elegible; el reloj, al vencer, elige al baneado y queda inscrito (`order by draft_banned(...), random()` en la `175`). Contradice el manual y la regla de Daniel. **Decisión de Daniel** | admin, moderador, usuario |
| 2 | medio | **Moderador capitán y los reportes del nombre de su equipo:** ve quién reportó, los descarta, le llegan los avisos y renombra su equipo desde Administración sin la espera | moderador |
| 3 | medio | Borrar un torneo con draft antes del cierre o en curso no avisa a los anotados (cancelar sí) | soporte |
| 4 | medio | "Rechazar" ser capitán sin confirmación en la campana y en Pendientes | usuario |
| 5 | medio | Capitán invitado y baneado: ve **Aceptar** (la API da 403 con un texto confuso). El admin puede fijar a un baneado como capitán | admin |
| 6 | medio | Torneo cancelado con el draft en curso: la pestaña dice "Los equipos quedaron inscritos…" con 0 equipos | admin |
| 7 | medio | Pendientes sigue con "Fase de suplentes… antes de las…" con el draft cerrado | usuario |
| 8 | medio | **Quitar** en el panel de un equipo de draft (la API da 404) y su historial no registra los renombres (`tg_team_audit_teams` solo oficiales) | moderador |
| 9 | medio | Celular: Mi equipo corta el nombre del equipo y del torneo; la cabecera de la vista previa queda en una palabra por renglón | usuario, admin, moderador |
| 10 | medio | `/events`: los torneos sin fecha van al final, después de los terminados | usuario |
| 11 | bajo | Equipo de draft: "Roster 6/10", `members: 0` (en `/teams/{id}` y `/admin/teams`), "Líder", miga "Ranking", título angosto en el celular, "Torneos jugados 0" | todos |
| 12 | bajo | "A mano" del capitán no se ve en el tablero público (solo en la vista previa) | admin |
| 13 | bajo | Publicar un draft no dice que invita a todo el ranking; "Cierre de la inscripción" muestra la fecha configurada después del cierre; "Inscripciones" en el encabezado de Administración durante todo el draft; "Equipos si cerrara ahora" con el draft sin cupo; `turn: 8` en `built` | admin, usuario |
| 14 | bajo | Al moderador anotado: "No gestionas este torneo." sin el motivo, y la API dice "Solo el organizador o un admin…" | moderador |
| 15 | bajo | Id que no existe: 403 "Solo quien gestiona" en vez de 404; `PATCH` con `team_source` lo ignora sin avisar; la OpenAPI dice "no se cambia con la inscripción abierta" | organizador |
| 16 | bajo | El elegido baneado no lleva marca en la tarjeta del equipo; el capitán que cierra el draft no recibe "quedó inscrito"; avisos de reportes sin leer tras resolverlos; aviso de logo quitado de un equipo borrado | admin, moderador, usuario, soporte |
| 17 | bajo | "Tu equipo de draft" (manual) contra "Tus equipos de draft" (web); "Formato primero" en Crear torneo no coincide con el orden | usuario, organizador |
| 18 | bajo | Con `place` y `pot` del pool público se deduce un cambio de bombo a mano | usuario |
| 19 | bajo | 1280 px: en Intermedios, Malos y Libres, **Mover** y Rating quedan fuera de la vista; `/veto-turn` 404 después de borrar (una vez); "Draft en pausa" al reanudar (una vez) | admin |

## Qué se arregló (2026-12-06)

Decisiones de Daniel: el turno sin elegibles elige en el acto a otro no baneado (o deja el lugar vacío), el moderador que juega en un equipo no lo modera, y antes de producción solo lo medio. Del 1 al 10, en la `175` y la web: ver "Tercera tanda" en la [`DOCUMENTACION.md`](../../bitacora/2026-12-05-arreglos-qa/DOCUMENTACION.md). Del 11 al 19 (bajo) quedan como deuda en `docs/PENDIENTES.md`; del 9, el celular de Mi equipo y de la vista previa se arregló, y del 5, también que no se fije a un baneado como capitán.

## Restos

- Baneos "QA prueba" levantados (Slave To The Rythm, Venom, nachinn): quedan en su historial. Mientras duraron, nachinn pudo salir como baneado en el tablero de "Torneo RELAMAPAGO"; Venom ya estaba elegido ahí.
- Avisos `event_cancelled` y del draft en las campanas de los anotados de la copia local (no se borran por API).
- Los drafts protegidos solo se miraron. Ningún agente corrió `draft_tick(null)`.
