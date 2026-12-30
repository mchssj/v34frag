# El listado de torneos muestra los que no son públicos: documentación

## Qué hace

`GET /events` vuelve a mostrar a cada uno solo los torneos que puede ver. Desde el replanteo `185` mostraba a cualquiera, incluso sin sesión, los que están en pruebas, pendientes o rechazados. El detalle de esos torneos seguía dando 404.

```mermaid
flowchart LR
  U[Quien mira] --> A[GET /events] --> V[event_list] --> P[Política de events] --> R[Solo los que puede ver]
```

## La regla

| Torneo | Quién lo ve en el listado |
|---|---|
| Aprobado | Todos |
| Pendiente o rechazado | Su organizador, moderadores y admins |
| En pruebas | Moderadores y admins |

## Para no repetirlo

`create or replace view … as` borra las opciones de la vista. Al recrear una con `security_invoker`, hay que repetir `with (security_invoker = true)`. `pcw_post_list` también la perdió en la `185`; no muestra nada de más, porque los anuncios de PCW son públicos, y quedó en pendientes.

## Qué cambia para cada rol

Nada en el manual: ya describía esta regla.

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Arreglo | `supabase/replanteo/203_listado_de_torneos_ocultos.sql` |
| Inversa | `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/203_listado_de_torneos_ocultos.sql` |
| Pruebas | `pruebas/c203.sh` y `web/backend/test/integration/historicos-testing.test.ts` |
