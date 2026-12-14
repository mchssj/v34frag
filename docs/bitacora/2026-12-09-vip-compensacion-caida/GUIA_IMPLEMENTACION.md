# Devolver el VIP de los días de la caída de MVZG: guía de implementación

## Estado

Aplicado en producción el 2026-12-09 a las 16:31 UTC (11:31 en Colombia): 17 períodos.

## Archivos

| Archivo | Cambio |
|---|---|
| `pruebas/compensacion_vip.sql` | Nuevo: arma la lista, inserta los períodos y muestra el resultado; termina en `rollback` |

## Despliegue (hecho el 2026-12-09)

1. Túnel a la base de producción (`ssh -L 5433:127.0.0.1:5432 ubuntu@$VPS_HOST`, con el `ssh` de Windows).
2. Prueba con `rollback`: 17 cuentas, revisadas con Daniel.
3. Con su visto bueno, la misma corrida con `commit`:

   ```bash
   sed 's/^rollback;$/commit;/' pruebas/compensacion_vip.sql | psql -h localhost -p 5433 -U "$PG_USER" -d "$PG_DATABASE" -v ON_ERROR_STOP=1
   ```

## Pruebas

### Producción

- Antes del `commit`: la lista de cuentas, el fin de VIP actual y el nuevo, y `is_vip()` verdadero en las 17.
- Después: 17 filas con la nota de la compensación, creadas el 2026-12-09 16:31:39 UTC.
- Volver a correr el script (con `rollback`): `SELECT 0` e `INSERT 0 0`, o sea que no duplica.

| Cuenta | Vencía | Vence ahora |
|---|---|---|
| JESHO | 2026-12-07 12:34 | 2026-12-12 11:31 |
| juanma^.^ | 2026-12-13 21:55 | 2026-12-17 21:55 |
| nedvěd | 2026-12-17 13:15 | 2026-12-21 13:15 |
| zgalact1ck¡? | 2026-12-17 20:10 | 2026-12-21 20:10 |
| before | 2026-12-17 23:52 | 2026-12-21 23:52 |
| Venom | 2026-12-19 11:53 | 2026-12-23 11:53 |
| Artemis | 2026-12-21 12:06 | 2026-12-25 12:06 |
| saiko | 2026-12-22 14:26 | 2026-12-26 14:26 |
| flinkssd | 2026-12-23 16:37 | 2026-12-27 16:37 |
| 1GRIM | 2026-12-25 00:29 | 2026-12-29 00:29 |
| nachyz | 2026-12-27 23:45 | 2026-12-31 23:45 |
| next | 2027-01-02 19:50 | 2027-01-06 19:50 |
| Pegaré? | 2027-01-03 16:04 | 2027-01-07 16:04 |
| aciart | 2027-01-04 21:41 | 2027-01-08 21:41 |
| tam | 2027-01-12 00:45 | 2027-01-16 00:45 |
| flow | 2027-02-03 19:34 | 2027-02-07 19:34 |
| sT | 2027-03-01 23:43 | 2027-03-05 23:43 |

Horas de Colombia.

## En qué se apartó del plan

Ninguno.

## Cómo revertir

Revocar los períodos de la compensación (no se borran filas de `vip_memberships`):

```sql
begin;
update vip_memberships
   set revoked_at = now(), revoke_reason = 'Se deshace la compensación de la caída'
 where note = 'Compensación por la caída de MVZG (2026-12-05 al 2026-12-09)' and revoked_at is null;
commit;
```
