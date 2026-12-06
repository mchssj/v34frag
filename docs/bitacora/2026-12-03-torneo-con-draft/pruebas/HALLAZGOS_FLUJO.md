# Prueba del flujo completo en la copia local (2026-12-04)

Torneos de prueba en la base local: **"Flujo automático"** (`0c492684-…`, draft cerrado con 4 equipos inscritos y la siembra hecha) y **"Flujo 2"** (`c0d1b741-…`, esperando a los capitanes: s!ck aceptó y bant1 rechazó). Se probó con un admin (kyan), un moderador (Cypee-THOR), un organizador (Venom), capitanes (SANDeerz, musul, lephyxzx, juanma^.^), jugadores (s!ck, bant1, saiko) y sin sesión. Los demás jugadores los movió `simular.sh`.

```mermaid
flowchart LR
  A[Crear con draft] --> B[Invitaciones] --> C[40 anotados] --> D[Cierre y vista previa]
  D --> E[Mover a mano] --> F[Capitanes aceptan o rechazan] --> G[Draft en vivo]
  G --> H[Turno vencido: al azar] --> I[Pausa y reanudar] --> J[Suplentes]
  J --> K[Cerrar y sumar un libre] --> L[Renombrar y reportar] --> M[Siembra]
```

## Corregido

| # | Qué pasaba | Arreglo |
|---|---|---|
| 1 | El capitán de un equipo del draft podía darlo de baja y sacaba del torneo a los 5 que eligió | `event_unregister`: en un torneo con draft solo da de baja quien lo gestiona (173) |
| 2 | Al cerrar el draft, cada jugador recibía un segundo aviso (`event_lineup`) que además salía sin texto | El draft no manda `event_lineup` (173). La web ahora le da texto a `event_lineup` en todos los torneos (antes nunca lo tuvo) |
| 3 | "Nuevo torneo: X — Ya puedes inscribir a tu equipo" en un torneo con draft | El aviso lleva `team_source` y dice "Se arma con draft de capitanes…" y lleva a la pestaña Draft |
| 4 | Las invitaciones de un torneo borrado seguían pendientes en la campana y en Pendientes | Trigger `event_drafts_gone`: al borrar el torneo, sus avisos `draft_*` quedan cancelados (también se limpiaron los viejos de la base local) |
| 5 | "0/null equipos" en Torneos activos de la portada | Sin cupo dice "N equipos inscritos" o "Inscripciones abiertas" |
| 6 | Después de aceptar o rechazar la capitanía solo había un toast | Aviso fijo "Aceptaste ser capitán" / "Rechazaste ser capitán" |
| 7 | "Para llegar a 7 equipos: completo" con 4 equipos (en eliminación se baja a potencia de 2) | Muestra el próximo escalón ("Para llegar a 8 equipos: faltan N") o "Cupo: completo (4 equipos)". El formulario avisa "7: en eliminación se juega con 4" |
| 8 | Los botones "Mover" de los bombos quedaban cortados | Las tablas de los bombos no muestran ELO y van en 3 columnas solo en pantallas anchas |
| 9 | "Cierre" mostraba la fecha programada aunque se cerró antes | "Cierra en" (cuenta atrás) o "Cerró" (la hora real del cierre) |
| 10 | La sección del draft aparecía antes del Nombre en el formulario | Va después de los datos básicos |
| 11 | "Ver el draft" estando en la pestaña Draft | No se muestra ahí |
| 12 | Con el draft cerrado, Administración seguía abriendo en Draft | Abre en Siembra, el paso siguiente |
| 13 | "(lo sumó el organizador)" cuando lo sumó un admin | "(lo sumó la organización)" |
| 14 | La inversa del 173 fallaba por el trigger nuevo | Borra el trigger antes; ida y vuelta (inversa → 173 → prueba) bien |

`prueba_173.sql`: **65 de 65** (suma la baja bloqueada, sin `event_lineup` y la limpieza al borrar). Front: typecheck, lint y 933 pruebas bien.

## Para decidir (Daniel)

- **Moderadores y soporte que juegan el draft ven "Intermedios" y "Malos"** (aciart y juanma^.^ estaban en el pozo). ¿Se les oculta la vista previa cuando están anotados, o se acepta?
- **Siembra de equipos de draft "Por ranking":** los equipos nuevos no tienen ranking, así que el orden es arbitrario. Se podría sembrar por el ELO promedio del plantel o por el orden de los capitanes.
- **Avisos de antes sin texto** (no son del draft): `season_ending`, `team_dissolved`, `code_redeemed`, `code_reverted`, `vip_granted`, `vip_revoked` y `vip_expiring` salen como "Novedad en …".
- **"Juegas en Equipo X"** guarda el nombre del momento: si el capitán lo renombra, el aviso viejo sigue con el anterior.
