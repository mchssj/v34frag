# Devolver el VIP de los días de la caída de MVZG: documentación

## Qué hace

Los servidores #1, #2 y #3 (MVZG) estuvieron caídos desde la tarde del 2026-12-05 hasta la mañana del 2026-12-09 (hora de Colombia): el último mix en MVZG se guardó el 2026-12-05 a las 03:27, y en esos días solo se jugaron 2 mixes en el #4 (el 2026-12-06). Para devolverles a los jugadores con VIP el tiempo que no pudieron usar, se les sumó un período de VIP en `vip_memberships`.

Es una carga de datos hecha una sola vez, no una función nueva: no cambia el esquema, la API ni la web.

```mermaid
flowchart LR
  A[VIP vigente durante la caída] --> B{¿Lifetime?}
  B -- Sí --> X[Nada]
  B -- No --> C{¿Sigue vigente hoy?}
  C -- Sí --> D[+4 días al final de su VIP]
  C -- No --> E[3 días desde el 2026-12-09]
```

## Reglas

| Caso | Qué recibió |
|---|---|
| VIP con fecha de fin, vigente en algún momento entre el 2026-12-05 12:00 y el 2026-12-09 08:00 (Colombia), y todavía vigente | Un período de **4 días** que empieza donde termina su último período (si tenía otro encadenado, después de ese) |
| VIP que venció durante la caída (solo JESHO, código de 3 días que venció el 2026-12-07) | Un período de **3 días** desde el 2026-12-09 11:31 |
| Lifetime | Nada |

Cada período nuevo tiene `source = 'manual'`, `granted_by` vacío y la nota `Compensación por la caída de MVZG (2026-12-05 al 2026-12-09)`. Por esa nota se pueden encontrar y revocar, y el script no vuelve a dárselo a quien ya lo tiene.

Se compensaron **17 cuentas**: JESHO, juanma^.^, nedvěd, zgalact1ck¡?, before, Venom, Artemis, saiko, flinkssd, 1GRIM, nachyz, next, Pegaré?, aciart, tam, flow y sT. Los 7 lifetime (kyan, Cypee-THOR, instt, romanxz, KilluaZ, SANDeerz y daniloev) quedaron igual.

No hubo aviso en la web (decisión de Daniel: avisa por Discord). El aviso `vip_expiring` ya tiene en cuenta el período que sigue, así que no avisa del vencimiento viejo.

## Qué cambia para cada rol

Nada para los usuarios: los VIP afectados ven en su perfil la nueva fecha de vencimiento, y los admins ven el período nuevo en Administración, con su nota.

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Script (termina en `rollback`) | `pruebas/compensacion_vip.sql` |
| Períodos cargados | `vip_memberships` de producción, con la nota de la compensación |
