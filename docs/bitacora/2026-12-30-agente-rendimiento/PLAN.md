# Plan: agente que busca cuellos de botella

> Planeación original. Estado: **aprobada** por Daniel (2026-12-30), con el usuario de Postgres en producción.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Cuántos agentes | Uno, `rendimiento`. Mide y propone; arreglar sigue el camino normal (PLAN, pruebas y despliegue) |
| De dónde salen los datos | De producción: los dos cuellos grandes (replanteos `115` y `202`) salieron de medir ahí, no de leer código |
| Cómo entra | Solo con `deploy/vps/medir.sh`, que lee y no escribe nada en el VPS |
| Base de datos | Rol propio `rendimiento`, que solo ve estadísticas. Sin contraseña: entra únicamente desde dentro del contenedor |
| Datos personales | El script junta los pedidos por ruta y no devuelve IPs, tokens, ids ni nombres |
| Pruebas de carga | Solo en local, nunca en producción |
| Cuándo corre | A pedido. Automático, si un par de reportes demuestran que sirve |

## 1. El flujo completo

```mermaid
flowchart LR
  M[medir.sh] -->|solo lectura| V[VPS: base, logs y CPU]
  V -->|sin datos personales| A[Agente rendimiento]
  A --> C[Causa en el código y EXPLAIN en local]
  C --> R[Reporte con propuestas]
  R --> D{Daniel elige}
  D --> P[PLAN, pruebas y despliegue]
```

## 2. Base de datos

`deploy/supabase/rendimiento.sql`: el rol, con `pg_read_all_stats`, solo lectura por defecto, 2 conexiones y corte a los 10 s. Sin permisos sobre las tablas.

## 3. El script

`medir.sh [horas]` manda `medir.py` por SSH, sin instalar nada. Corre con la prioridad más baja y muestra:

- CPU, memoria, contenedores y tareas programadas;
- consultas más pesadas y tablas leídas enteras;
- tiempos y errores por ruta de la API y de la base, separando los servidores de juego;
- cada final de partida contra los minutos de antes, con la misma cuenta que se usó para el `202`.

## 4. Requisitos antes de empezar

El acceso SSH de `ubuntu`, que ya existe.

## 5. Orden de implementación

1. El rol en el VPS y comprobar qué puede y qué no.
2. El script y su prueba.
3. El agente y su excepción en `docs/qa/PROTOCOLO.md`.
4. Documentación, pendientes y `CLAUDE.md`.
