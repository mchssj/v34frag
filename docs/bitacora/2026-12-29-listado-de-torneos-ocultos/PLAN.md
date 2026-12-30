# Plan: el listado de torneos muestra los que no son públicos

> Planeación original. Estado: **aprobada** por Daniel (2026-12-29) para prepararla, sin desplegar.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Causa | El replanteo `185` recreó `event_list` con `create or replace view … as`, sin `with (security_invoker = true)`. Sin esa opción la vista corre con los permisos de su dueño y no aplica la política de `events` |
| Arreglo | Devolverle la opción a la vista. Sin tocar la API ni la web |
| `pcw_post_list` | Perdió la misma opción, pero no muestra nada de más: los anuncios de PCW son públicos. Queda anotado, fuera de este cambio |

## 1. El flujo completo

```mermaid
flowchart LR
  U[Quien mira] --> A[GET /events] --> V[event_list]
  V -->|hoy: permisos del dueño| T[Todos los torneos]
  V -->|203: permisos de quien mira| P[Solo los que puede ver]
```

## 2. Base de datos: replanteo `203`

`alter view public.event_list set (security_invoker = true)`.

## 3. Requisitos antes de empezar

La Supabase local con el replanteo `198`.

## 4. Orden de implementación

1. Replanteo `203` y su inversa.
2. Pruebas por rol, en una transacción con rollback, y la de integración que ya lo detectaba.
3. Despliegue, cuando Daniel lo pida: solo la base.
