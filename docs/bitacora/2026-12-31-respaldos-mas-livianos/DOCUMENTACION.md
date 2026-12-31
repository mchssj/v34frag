# Respaldos más livianos: documentación

## Qué hace

El respaldo diario guarda la base completa, los permisos y los archivos de la web (avatares, fotos, cosméticos, sonidos y comprobantes), sin los archivos de evidencia del anticheat. Pasa de 2,1 a 0,65 GB por día. En R2 duran 7 días.

Las sanciones y los registros del anticheat que están en la base sí se respaldan. Al restaurar no vuelven los archivos de evidencia, pero los que haya en el disco se conservan.

## Qué cambia para cada rol

Nada para los usuarios.

## Términos y privacidad

Sin cambios en el texto. Los respaldos dejan de guardar evidencia más tiempo del que dice `/privacidad`. A los hechos antes del 2026-12-31 se les quitó.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Respaldo y restauración | `deploy/supabase/respaldar.sh`, `restaurar.sh` |
| Plazo | Regla `respaldos-7-dias` del bucket `cmleague-respaldos` (cuenta de Agus) |
