# Plan: arreglos de la primera tanda de QA por rol

> Planeación original. Estado: **aprobado** por Daniel el 2026-12-05 ("encárgate de arreglar todo lo que encontraron los subagentes").

La primera tanda de los cinco subagentes de QA (2026-12-04, [`docs/qa/reportes/`](../../qa/reportes/2026-12-04-resumen.md)) dejó unos 90 hallazgos. Este requerimiento los arregla. Lo que es del draft de capitanes y todavía no está desplegado va igual acá, sobre el replanteo `173`.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Tope del baneo con fecha | Quien no es admin banea hasta **un año**. Más que eso, o permanente, solo un admin | Con "Hasta una fecha" un moderador ponía el 9999: un permanente que además podía cambiar y levantar. Las reglas de moderación recomiendan hasta 30 días para lo no permanente |
| Minutos del soporte | Sin el minuto de tolerancia: hasta los minutos exactos (con 30 s de margen) | La API aceptaba 121 y lo recortaba a 120 sin avisar |
| Staff anotado en un draft | **Quien está anotado como jugador no gestiona ese draft** (`draft_manager`), aunque sea admin o moderador: lo ve como un jugador y otro lo gestiona | Veía el pozo con ELO y categorías privadas y podía moverse de categoría. Era una decisión pendiente del draft |
| Imágenes denunciadas | Las resuelve también el **soporte**, como comentarios y tierlists | La web se las mostraba y la API las negaba; `canSupport` ya decía "quitar fotos de perfil y logos" |
| Quitar foto | Saca también el avatar propio equipado (VIP) | Es el que se ve: si no, el soporte quitaba la foto de abajo y nada cambiaba |
| Iniciar partida | Solo con el torneo aprobado | Un organizador podía ocupar un servidor con un torneo sin aprobar |
| Fechas y cupo del torneo | La base rechaza fin antes del inicio, cierre de inscripciones después del inicio o en el pasado, y un cupo que no calza con el suizo o los grupos. El formulario avisa antes | El error aparecía recién al generar el fixture |
| Avisos de lo borrado | Al borrar un torneo o una partida se borran sus avisos (queda el de "cancelado" o "mix borrado", sin link). Se limpian una vez los huérfanos | Llevaban a "no existe" |
| "Torneo por aprobar" | Al aprobarlo o rechazarlo queda resuelto ("Aprobado" o "Rechazado") y leído para todos | Les seguía saliendo sin leer a los demás admins |
| Listas sin paginar | Medallas, Tienda, Torneos, sanciones y exclusiones del matchmaking pasan a paginar, filtrar y ordenar en el servidor | Regla de las listas |
| Voseo | Se pasa a tuteo lo que vieron los QA (baneos, torneos, PCW, partidas). El resto de la base (unas 90 funciones, muchas del matchmaking) queda como deuda en `PENDIENTES.md` | Cambiar funciones del matchmaking va en las tres ramas y no es parte de esto |
| Motivos de los ajustes de ELO | Sin cambios: son públicos a propósito | Se anota como idea para Daniel |

## 1. El flujo

```mermaid
flowchart LR
  A[Reportes de QA] --> B[Base: replanteo 175]
  A --> C[API]
  A --> D[Web]
  A --> E[Manual y legales]
  B & C & D & E --> F[Pruebas: prueba_175, vitest, typecheck]
  F --> G[Otra tanda de QA para confirmar]
```

## 2. Base de datos (`175_arreglos_qa.sql`)

1. `ban_create` y `ban_update`: tope de un año para quien no es admin, minutos exactos del soporte y tuteo.
2. `draft_manager(p_event)` en las 12 funciones del draft que usaban `can_manage_event` y en las políticas de sus tablas.
3. Trigger `events_zz_check`: fechas y cupo.
4. `match_start`: torneo aprobado y 404 para una partida que no existe.
5. Triggers `events_gone_notifications` y `matches_gone_notifications`, la limpieza de huérfanos y `event_review` que resuelve el "por aprobar".
6. `profile_media_reports_admin` y `profile_media_report_resolve` con `is_support()`; `staff_remove_photo` con el avatar propio.

## 3. API

- Los mensajes de error de la base llegan tal cual (el rechazo del draft decía "un moderador, solo históricos").
- `runList`: una página que pasa del final responde una lista vacía, no 500.
- Paginación en `/admin/mm/penalties`, `/admin/mm/bans`, `/admin/medals/definitions`, la tienda y los torneos.
- Imágenes denunciadas con `requireSupport`.
- Moderar equipos: el motivo es obligatorio también en la API.
- Torneos ocultos: 404 en todas las rutas (equipos históricos, volver a enviar, reserva de la partida).
- Tuteo en los mensajes.

## 4. Web

- Baneos: guardar los cambios, `max` en la fecha, textos al día (el servidor echa al baneado), errores en rojo, la pestaña Imágenes para el soporte, el motivo de 3 letras y las InfoTips.
- Avisos: texto para `vip_*`, `code_redeemed`, `season_ending` y `team_dissolved`; `pcw_cancelled` con los equipos; el de nombre reportado lleva a Moderar equipos; "Aprobado"/"Rechazado"; sin link si el torneo se borró; Pendientes sin lo vencido; contadores "100+"; `role_changed` refresca la sesión.
- Torneo con draft: marca "Draft", anotados en vez de equipos, cupo y estado propios, el aviso de testing y el texto del cupo.
- Moderar equipos: filtros "Nombre reportado" y "De draft" y los reportes con Descartar o Cambiar nombre.
- Torneos: abrir en Resumen mientras no haya inscritos, confirmar W.O. y Anular, la hoja que se actualiza, "Volver a la siembra" apagado con partidas jugadas, el histórico sin "0/5" ni horarios, las reglas por defecto al día, "inscritos" y "Terminado" en todos lados, y "Volver" en el diálogo de cancelar.
- Refrescos: quitar foto y la insignia de verificado.
- Celular: tablas con desplazamiento visible y columnas prioritarias; el buscador no tapa la miga.
- Detalles: claves de React (`HowItWorks`, `Podium`), el puesto real del podio, la inicial con emoji, PCW en tuteo, privacidad, el launcher en local, la ayuda de otro rol y la racha V/D.

## 5. Manual y legales

- Las páginas del draft que faltaban (jugador, capitán y admin) y la línea de privacidad del plan del draft.
- Al día: baneos (el servidor echa, el tope de un año), soporte (imágenes, el límite variable, Actividad), aprobar torneos (dónde llegan los avisos), pines y premios, crear torneo.

## 6. Orden de implementación

1. Replanteo `175` e inversa, con su prueba.
2. API.
3. Web.
4. Manual, legales y changelog.
5. Typecheck, lint, vitest y una tanda de QA para confirmar.
