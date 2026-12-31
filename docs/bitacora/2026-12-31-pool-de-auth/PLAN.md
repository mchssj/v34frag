# Plan: Auth conserva sus conexiones a la base

> Planeación original. Estado: **preparada** a pedido de Daniel (2026-12-31). Falta su confirmación para aplicarla en producción.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Causa | GoTrue v2.197.0 sin pool configurado no conserva conexiones: abre una nueva a Postgres por consulta. Sale del [reporte de rendimiento](../../qa/reportes/2026-12-30-rendimiento.md) del 2026-12-30 |
| Arreglo | `GOTRUE_DB_MAX_POOL_SIZE` y `GOTRUE_DB_MAX_IDLE_POOL_SIZE` en `10`, en `deploy/supabase/cmleague.yml` |
| Por qué 10 | La base acepta 100 y usaba 22 el 2026-12-31. Las consultas de Auth tardan 0,3 ms: 10 alcanzan de sobra. Hoy no hay tope, y una ráfaga puede abrir muchas a la vez |
| Lo mismo en las dos | Con menos conexiones guardadas que el tope, en una ráfaga volvería a abrir y cerrar |
| Caché del token en la API | Aparte y después de medir esto |

## 1. El flujo completo

```mermaid
flowchart LR
  A[Pedido a la API con sesión] --> G[Auth]
  G -->|hoy: conexión nueva por consulta| P[(Postgres)]
  G ==>|después: 10 conexiones guardadas| P
```

## 2. Qué se corta

Se recrea solo el contenedor de Auth. Unos segundos en los que fallan los pedidos con sesión y el inicio de sesión. Nadie pierde la sesión: los tokens siguen valiendo. La base, los servidores de juego y sus envíos no se tocan.

## 3. Requisitos antes de empezar

- Confirmación de Daniel, justo antes.
- Ninguna sala abierta ni cola con gente.

## 4. Orden de implementación

1. Medir una hora con `deploy/vps/medir.sh`.
2. Copiar el archivo de hoy como `/srv/supabase/cmleague.yml.antes_pool` y subir el nuevo.
3. `sudo sb up -d --no-deps auth`, que recrea solo Auth.
4. Comprobar: contenedor sano, `limit_max_idle_conns` en 10 en su registro, e iniciar sesión.
5. Medir una hora parecida y comparar `/auth/v1/user`.

**Para revertir:** volver a poner el archivo guardado y repetir el paso 3.
