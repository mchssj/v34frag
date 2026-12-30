# Plan: nadie escribe en los servidores por una vista pública

> Planeación original. Estado: **aprobada** por Daniel (2026-12-30), con despliegue en producción.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Causa | `game_servers_public` y `admin_demo_worker_list` corren con los permisos de su dueño y son vistas simples, por las que Postgres deja escribir. `anon` y `authenticated` tenían permiso de escritura, el que Supabase da por defecto a todo lo nuevo de `public` |
| Arreglo | Quitar la escritura a `anon` y `authenticated`. La lectura y `service_role` siguen igual |
| `security_invoker` | No: la vista existe para mostrar datos de `game_servers`, que nadie lee directo |
| Orden | Primero, antes que el `202` y el `203`: es un agujero abierto y no depende de ellos |

## 1. El flujo completo

```mermaid
flowchart LR
  U[Cualquiera, sin sesión] -->|leer| V[game_servers_public]
  U -.->|escribir: rechazado| V
  V --> G[game_servers]
  A[Admin] --> F[API y funciones] --> G
```

## 2. Base de datos: replanteo `204`

El `revoke` y, en la misma transacción, dos controles: que no quede otra vista con el mismo problema y que nadie haya perdido la lectura. Si uno falla, no se aplica nada.

## 3. Requisitos antes de empezar

Autorización de Daniel para la base de producción.

## 4. Orden de implementación

1. Probar en local por rol, por HTTP y con las pruebas de la API.
2. Aplicar en producción y verificar.
3. Documentación y commit.
