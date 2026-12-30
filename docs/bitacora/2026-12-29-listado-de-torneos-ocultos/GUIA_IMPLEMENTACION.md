# El listado de torneos muestra los que no son públicos: guía de implementación

## Estado

Preparado y probado en local (2026-12-29). **Sin desplegar.** En producción los 5 torneos estaban aprobados ese día: no había nada oculto a la vista.

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/203_listado_de_torneos_ocultos.sql` | Nuevo: `security_invoker` en `event_list` |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/203_listado_de_torneos_ocultos.sql` | Nuevo: la inversa |

## Despliegue (pendiente)

Solo la base, por el túnel. No depende del `202`, pero conviene aplicarlos juntos por el costo del listado. Después, abrir Torneos sin sesión y ver los 5.

## Pruebas

### Base (local, `pruebas/c203.sh`, termina en rollback)

- Con un torneo de cada estado, cada rol ve lo que dice la regla: admin, moderador, soporte, el dueño, otro organizador, un jugador y sin sesión.
- Los 57 torneos públicos salen iguales para todos, con todos sus datos.
- La inversa deja la vista como estaba.
- El listado pasa de 3 a unos 18 ms (10 a 14 con el `202`), con 62 torneos: ahora revisa los permisos.

### Integración, con el `202` y el `203` aplicados

8 archivos de torneos: 46 de 49. `historicos-testing`, que fallaba por esto, ahora pasa. Las 3 que fallan (dos de `equipo-torneos` y una de `tournaments`) fallan igual sin estos replanteos.

## En qué se apartó del plan

Ninguno.

## Cómo revertir

La inversa. Ojo: el listado vuelve a mostrar los torneos ocultos.
