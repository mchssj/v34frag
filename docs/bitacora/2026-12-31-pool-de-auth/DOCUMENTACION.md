# Auth conserva sus conexiones a la base: documentación

## Qué hace

La API consulta a Auth en cada pedido con sesión. Auth (GoTrue v2.197.0) no tenía pool configurado y, en ese caso, no conserva conexiones: abría una nueva a Postgres por consulta, y eso tardaba mucho más que la consulta. Ahora mantiene hasta 10 abiertas y las reusa.

```mermaid
flowchart LR
  A[Pedido a la API con sesión] --> G[Auth]
  G ==>|hasta 10 conexiones, reusadas| P[(Postgres)]
```

## La configuración

En `deploy/supabase/cmleague.yml`, servicio `auth`:

| Variable | Valor | Qué es |
|---|---|---|
| `GOTRUE_DB_MAX_POOL_SIZE` | `10` | Tope de conexiones a la vez. Antes no había |
| `GOTRUE_DB_MAX_IDLE_POOL_SIZE` | `10` | Cuántas quedan abiertas sin uso. Antes, ninguna |

La base acepta 100 conexiones. Si el registro de Auth dice `Consider doubling the max DB pool size`, el tope quedó chico.

## Qué cambia para cada rol

Nada para los usuarios, salvo que las páginas con sesión responden más rápido.

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| La configuración | `deploy/supabase/cmleague.yml` y `/srv/supabase/cmleague.yml` en el VPS |
| Los límites que aplicó | `sudo docker logs supabase-auth`, "applying connection limits" |
