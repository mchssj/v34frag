# Respaldos más livianos: guía de implementación

## Estado

**Desplegado el 2026-12-31 (16:42 UTC).**

## Archivos

| Archivo | Cambio |
|---|---|
| `deploy/supabase/respaldar.sh` | `--exclude` de `ac-evidence` |
| `deploy/supabase/restaurar.sh` | No borra `ac-evidence` del disco |
| `deploy/supabase/README.md`, `respaldo.env.example` | Plazo y contenido |

## Despliegue

Los dos scripts en `/usr/local/bin/` del VPS (los anteriores, con fecha, en `/root/`). La regla de 14 días (`delete-backups`) se reemplazó por la de 7.

Después, a pedido de Daniel, se quitó la evidencia de los respaldos ya hechos ([`limpiar_respaldos_viejos.py`](pruebas/limpiar_respaldos_viejos.py), corrido en el VPS a las 16:47 UTC):

- Del 25 al 31 (9): `storage.tar.gz` rehecho sin `ac-evidence`, con las demás entradas comprobadas una por una y `SHA256SUMS` nuevo, en R2 y en el VPS.
- Del 18 al 24 (9, ya vencidos con la regla de 7 días): se borró su `storage.tar.gz`; el resto lo borra la regla.
- `base.dump` y `permisos.sql` no se tocaron. R2 pasó de 32,1 a 9,95 GB.

## Pruebas

- Respaldo `20261231T164015Z`: base 0,58 GB y archivos 67 MB, `SHA256SUMS` correcto, sin `ac-evidence`, subido a R2.
- El borrado selectivo de `restaurar.sh`, en una carpeta de prueba. **No se probó una restauración completa** con el formato nuevo.

## Encontrado de paso

El `cmleague-restaurar` instalado era anterior al 2026-12-13: no creaba el rol `elo_worker`. Quedó al día. El rol `rendimiento` (2026-12-30) no se recrea al restaurar: hay que volver a correr `deploy/supabase/rendimiento.sql`.

## Cómo revertir

Volver a instalar los scripts de `/root/cmleague-*.20261231` y poner la regla en 14 días. Lo que venció no se recupera.
