# QA del draft de capitanes: resumen (2026-12-05)

Segunda tanda, enfocada solo en el torneo con draft (replanteos 173 y 175 en la copia local), pedida por Daniel. Reportes de cada rol: [admin](2026-12-05-draft-admin.md), [moderador](2026-12-05-draft-moderador.md), [soporte](2026-12-05-draft-soporte.md), [organizador](2026-12-05-draft-organizador.md) y [usuario](2026-12-05-draft-usuario.md).

## Lo que funcionó

- Ningún rol sin permiso gestiona un draft: el soporte, el moderador anotado y los jugadores reciben 403 en cada endpoint y en cada estado, también llamando a la base directo. Un jugador nunca ve "intermedios/malos", la vista previa ni la lista de invitados.
- Solo un admin crea drafts; al crear y al editar solo se ofrecen eliminación directa y doble.
- El admin anotado gestiona; el moderador anotado no. El máximo de equipos se cambia hasta que aceptan los capitanes, sin bajar a potencia de 2 (con 9 equipos, llave de 16 con 7 byes).
- Elegir: turnos, serpiente, bombos, carreras, autopick, suplentes. El reloj ya no salta.

## Hallazgos (agrupados; el número entre paréntesis es cuántos agentes lo vieron)

| # | Gravedad | Qué pasa | Origen |
|---|---|---|---|
| 1 | alto | Administración › Equipos da 403 a todos: `admin_team_list` (security_invoker) cuenta `team_name_reports`, que `authenticated` no puede leer (3) | replanteo 173 |
| 2 | alto | Borrar un torneo con draft deja sus equipos vivos, sin torneo, ocupando el nombre ("Equipo bant1 10"), con reportes y avisos abiertos (5) | 173 |
| 3 | alto | El soporte ve **Quitar logo** en un equipo de draft y falla "No existe ese equipo" (`team_staff_remove_logo` del soporte solo mira oficiales) (1) | 173 |
| 4 | medio | Baneos y draft no tienen una regla: en la inscripción el baneo saca al jugador (`dropped`), al levantarse vuelve como invitado y no anotado, el aviso dice "Saliste del ranking" y el formulario "tienes que estar en el ranking"; después del cierre no hace nada (un capitán baneado acepta y elige) (3) | 173 |
| 5 | medio | Un moderador u organizador anotado no gestiona el draft pero sí el torneo: Configuración, testing, siembra, resultados y W.O. de su propio equipo (2) | 175 |
| 6 | medio | `team_source` se cambia con un PATCH: un moderador saca el draft de un torneo de un admin (queda la fila huérfana), un admin pasa a draft un torneo de un organizador (que pasa a gestionar el draft) o sin crear el draft (`GET /draft` 404) (3) | 173 |
| 7 | medio | Equipo de draft: `GET /teams/{id}` dice `kind: "official"`, la página muestra "Roster 0/10" (los jugadores están en la inscripción, no en el plantel), "Quitar" del plantel da 404, `/myteam` dice "Aún no tienes equipo" al capitán, anuncia el próximo cambio de nombre a 30 días (4) | 173 |
| 8 | medio | Doble clic: "Crear torneo" crea dos (y manda dos veces las invitaciones); en las acciones del draft muestra un error falso después del éxito; en "Elegir" manda dos POST (3) | web |
| 9 | medio | Los campos numéricos aplican el tope en cada tecla: escribir "10" en Máximo de equipos deja 20 (1) | web |
| 10 | medio | Cancelar el torneo con el draft en curso: nadie recibe aviso y el draft queda en `picking` (Pausar/Reanudar siguen respondiendo) (1) | 173 |
| 11 | medio | Acciones que no se deshacen sin confirmación: Cerrar ahora, Cerrar suplentes, Enviar invitaciones a los capitanes, Publicar, Rechazar ser capitán; el diálogo de borrar no dice que se pierde el draft (2) | web |
| 12 | medio | "Draft en vivo" también en un draft por turnos (`events/lib/model.ts:43`) (2) | 175 |
| 13 | medio | El campo `manual` es público (en `GET /draft` sin sesión y en `event_draft_pool`): deja ver a quién movió el organizador a un bombo. En cambio, el capitán puesto a mano no lleva la marca "A mano" en el tablero público (2) | 173 |
| 14 | medio | Turno vencido sin nadie mirando: el capitán que elige tarde lee "se eligió al azar" antes de que se elija (falta el timer del VPS, ya en PENDIENTES) (1) | 173 |
| 15 | medio | Avisos: "quedó inscrito… Lo hizo el organizador" cuando lo inscribió el draft; "(lo sumó la organización)" en un pick normal (2) | 173 |
| 16 | medio | Manual: el moderador gestiona drafts y no tiene página; la del admin dice "lo gestiona quien lo creó" y "Sumar" (es "Sumar un libre"); el manual del soporte no dice que un baneo saca de la inscripción; el del jugador dice "Te eligió capitán" (el aviso es "Juegas en…"); BO3 vs BO1 (5) | docs |
| 17 | bajo | Textos: "solo organizadores" en la vista previa (la ve el moderador), "Lo gestiona un admin", "salen ningún equipos", "Cerrar ahora" que ya no está en "Cerró sin cupo", "Anótate antes del…" a quien ya se anotó, "El draft no está corriendo" en pausa, "1 suplentes", "Tenés", "Inscripto", "intermedios/malos" en la OpenAPI pública, mensajes de draft sobre un torneo normal | varios |
| 18 | bajo | Vista: "Mover" cortado en el celular, tarjetas de elegidos en 4 a 6 renglones, nombres de equipos cortados en la siembra, cortes a 1280 px | web |
| 19 | bajo | Otros: renombrar quita tildes sin avisar, la hora del draft acepta el pasado y no se borra, el capitán reporta el nombre de su equipo, "No juego" sin invitación queda guardado, Resumen y Pines usan el cupo original en un torneo convertido | varios |

## Qué se arregló (2026-12-05)

Del 1 al 16, en la sección 8 del replanteo `175`, la API y la web ([`DOCUMENTACION.md`](../../bitacora/2026-12-05-arreglos-qa/DOCUMENTACION.md)), con las decisiones de Daniel sobre los baneos, el staff anotado, `team_source`, "A mano" y los equipos de un torneo borrado. Del 17 al 19, también, salvo lo que se explica en "No se cambió" de esa documentación. Lo de `/myteam` del 7 y el timer del VPS del 14 se hicieron después (2026-12-05 y 2026-12-06).

## Restos

- Equipos de draft huérfanos de tandas anteriores y de mis pruebas (`prueba_173`/`prueba_175` corridas sin `begin`): 16 sin tocar, más los 23 torneos "Prueba 17…".
- Avisos `event_cancelled` a los anotados de los torneos QA borrados (se quedan a propósito) y avisos de reportes de nombre de equipos ya borrados.
- Tres baneos "QA prueba" del soporte en el historial (ninguno vigente).
