# Vincular el anticheat sin tener el SteamID: guía de implementación

Hecho el 2026-11-28, el mismo día del despliegue del anticheat.

## Qué cambió respecto del plan

| Plan | Qué se hizo | Por qué |
|---|---|---|
| (No estaba) | Bridge 1.4.1: 90 segundos para el `!claim` (`CLAIM_GRACE`), en lugar de 1 minuto. `AC-0` sigue en un minuto | Daniel (2026-11-28) |

## Pruebas hechas

| Qué | Cómo | Resultado |
|---|---|---|
| El error del jugador | `pruebas/vincular_sin_steamid.sql` en la copia local, sin la `161`, con una cuenta sin SteamID | "Primero vincula tu SteamID a tu perfil", también con la máquina baneada |
| Bridge 1.4.1 | `spcomp` 1.8 del servidor de pruebas | Compila sin advertencias. No se probó en un servidor |
| Con la `161` | Lo mismo con la `161` aplicada en la transacción, y `rollback` | La PC limpia se vincula (`device_name`) y queda en la cuenta; la baneada responde `{"blocked": true}` |

## Qué no se probó

- El canje del código por el agente (`ac_link_claim`): pide el secreto de la API y no cambia.
- De punta a punta con un jugador nuevo en un servidor: el Bridge todavía no está en #1, #2 ni #3.

## Despliegue

1. La `161` como `supabase_admin` en el VPS (hecho el 2026-11-28). Solo reemplaza `ac_link_approve`: no bloquea tablas.
2. `desplegar.sh api`, por el manual.
3. El Bridge 1.4.1 va a #1, #2 y #3 con el paso 7 del despliegue del anticheat ([guía](../2026-11-27-anticheat-sin-eac/GUIA_IMPLEMENTACION.md)), en lugar de la 1.4.0.

## Cómo revertir

La inversa (`reversas/161_anticheat_vincular_sin_steamid.sql`) como `supabase_admin`.
