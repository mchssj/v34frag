# Agente que busca cuellos de botella: documentación

## Qué hace

`rendimiento` es un subagente de Claude Code que mide producción, busca la causa de lo que más pesa y propone cómo mejorarlo. No arregla nada: Daniel elige y cada arreglo sigue el camino normal.

```mermaid
flowchart LR
  M[medir.sh] -->|solo lectura| V[VPS]
  V -->|sin datos personales| A[rendimiento]
  A --> L[Causa en el código y en la base local]
  L --> R[docs/qa/reportes/AAAA-MM-DD-rendimiento.md]
```

Se pide por nombre: "lanza rendimiento sobre las últimas 12 horas".

## Qué mide `medir.sh`

`bash deploy/vps/medir.sh [horas]` (6 por defecto). No instala nada en el VPS y corre con la prioridad más baja.

| Parte | De dónde sale |
|---|---|
| CPU por hora, memoria y contenedores | `sar`, `free`, `docker stats` |
| Consultas más pesadas y tablas leídas enteras | `pg_stat_statements`, `pg_stat_user_tables` |
| Esperas de conexión | `PGRST003` en el registro de PostgREST |
| Duración de las tareas programadas | `journalctl` |
| Tiempos y errores por ruta | Logs de Caddy de la API y de la base, con los servidores de juego aparte |
| Finales de partida | Seis o más `ac_bridge_end` seguidos de la misma máquina |

**Qué no ve:**
- los finales de partidas sin el Bridge del anticheat;
- lo que tarda dentro del juego (para eso está `csstv_perf`);
- el HUD, que va por UDP;
- lo que tarda en dibujarse la página en el navegador.

**Cuánto para atrás:** el log de la base cubre unas 18 horas y el de la API unos 4 días. Si no alcanza, avisa.

## Datos personales

El script lee los logs enteros en el VPS, pero solo devuelve totales. Las rutas de la API salen del contrato (`schema.d.ts`) y lo que no está ahí se junta en `(otra)`. De las consultas sale el texto sin valores, y solo de lecturas y escrituras: un `ALTER ROLE` guardaría la contraseña.

## El rol `rendimiento` de Postgres

- Tiene `pg_monitor`: ve estadísticas y configuración. No puede leer ninguna tabla.
- Solo lectura por defecto, 2 conexiones y corte a los 10 s.
- No tiene contraseña: entra únicamente desde dentro del contenedor. Desde afuera lo rechaza.
- Como cualquier rol, puede llamar a las funciones de `public` abiertas a todos (`is_admin`, `game_ranking`…). El script no lo hace.

**El límite del agente es de instrucciones, no técnico:** corre en la PC de Daniel, que tiene la llave del VPS. Lo que lo limita es su archivo, el protocolo y los permisos de Claude Code.

## Qué cambia para cada rol

Nada para los usuarios.

## Términos y privacidad

Sin cambios: no se guarda ni se publica ningún dato nuevo.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| El agente | `.claude/agents/rendimiento.md` |
| La medición | `deploy/vps/medir.sh` (la PC) y `deploy/vps/medir.py` (lo que corre en el VPS) |
| El rol | `deploy/supabase/rendimiento.sql` |
| La excepción para mirar producción | `docs/qa/PROTOCOLO.md`, "Rendimiento" |
