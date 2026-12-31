# Agente que busca cuellos de botella: guía de implementación

## Estado

**Listo el 2026-12-30.** El rol de Postgres está en producción. Primer reporte: [`2026-12-30-rendimiento.md`](../../qa/reportes/2026-12-30-rendimiento.md).

## Archivos

| Archivo | Cambio |
|---|---|
| `.claude/agents/rendimiento.md` | Nuevo: el agente |
| `deploy/vps/medir.sh`, `deploy/vps/medir.py` | Nuevos: la medición |
| `deploy/supabase/rendimiento.sql` | Nuevo: el rol |
| `docs/qa/PROTOCOLO.md`, `CLAUDE.md` | La excepción para mirar producción y cómo usarlo |

## Despliegue

El rol, creado el 2026-12-30 en el VPS, en una transacción:

```bash
ssh ubuntu@<VPS> 'sudo docker exec -i supabase-db psql -U postgres -v ON_ERROR_STOP=1 -1' < deploy/supabase/rendimiento.sql
```

Nada más: `medir.py` viaja en cada corrida y no queda en el VPS. No toca la web, la API ni los servidores de juego. En un VPS nuevo hay que volver a crear el rol.

## Pruebas

- `python deploy/vps/medir.py --prueba`: rutas, percentiles y finales de partida. Bien.
- El rol ve las 880 consultas guardadas. Leer `profiles` y `players`, crear una tabla y entrar sin contraseña desde fuera de `127.0.0.1`: rechazado.
- Medición de 6 horas en 22 s y de 1 hora en unos 11 s. La salida no trae IPs, SteamID, ids, tokens ni correos.
- El agente, de punta a punta: su primer reporte, el mismo día.

## Primera medición (2026-12-30, 15:33 a 21:33 UTC)

| Medida | Valor |
|---|---|
| CPU en la hora más cargada | 27 % de media; peor tramo de 10 min, 35 % |
| Errores `PGRST003` | 0 |
| `/auth/v1/user` | 33.000 pedidos y 10.539 s en total: lo que más tiempo suma |
| `mm_tick` y `mm_my_live` | 25 % del tiempo de la base cada una |
| Primer minuto después de un final | 10 % más lento: 4,11 s, sin 5xx (2 finales). Antes del `202`: 7,54 s, con 503 (37 finales) |

Dos finales no alcanzan para dar por medido el `202`.

## En qué se apartó del plan

- El rol tiene `pg_monitor` y no `pg_read_all_stats`: `postgres` no puede dar la segunda sin el superusuario. Suma ver la configuración de la base.
- Los finales se reconocen por los avisos del Bridge del anticheat: el tamaño del envío no distingue el resultado de la foto por ronda.

## Cómo revertir

1. Borrar los archivos de la tabla y sus menciones.
2. En la base, como `postgres`: `revoke usage on schema extensions from rendimiento; drop role rendimiento;`
