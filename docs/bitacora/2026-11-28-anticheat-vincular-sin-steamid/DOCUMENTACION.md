# Vincular el anticheat sin tener el SteamID: documentación

## Qué hace

Desde el replanteo `161`, un jugador puede vincular CMLeague Anticheat con su cuenta aunque todavía no tenga el SteamID vinculado. Antes, `ac_link_approve` respondía "Primero vincula tu SteamID a tu perfil".

Lo reportó un jugador el 2026-11-28, con **Anticheat obligatorio** prendido: la cola no lo dejaba buscar sin el agente, el agente no se vinculaba sin el SteamID, y el SteamID se vincula con `!claim` en la primera partida.

```mermaid
flowchart LR
  A[Agente vinculado a la cuenta] --> B[La cola deja buscar]
  B --> C[Entra a la sala]
  C --> D{SteamID vinculado?}
  D -- sí --> E[Juega]
  D -- no --> F[90 s para !claim]
  F -- lo escribe --> E
  F -- no --> G[AC-1]
```

## La regla

- El equipo queda en la cuenta (`ac_devices.user_id`). La cola (`mm_state`) mira eso, no el SteamID.
- En el servidor, el Bridge reconoce al jugador por su SteamID (`steam_owner`). Si no está vinculado, le da **90 segundos** para el `!claim` y lo revisa de nuevo apenas lo escribe. Era 1 minuto en la 1.4.0 ([`2026-11-27-anticheat-sin-eac`](../2026-11-27-anticheat-sin-eac/)); Daniel lo subió a 90 segundos el 2026-11-28 (Bridge 1.4.1, `CLAIM_GRACE`). El minuto de gracia de `AC-0` (SteamID que no se lee) no cambia (`JOIN_GRACE`).
- Una máquina baneada sigue sin poder vincularse (`{blocked: true}`, `AC-5`). Sin ficha con SteamID, `ac_evasion_ban` no tiene a quién banear, igual que antes.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Puede vincular el anticheat antes de su primera partida, sin el SteamID. En el servidor tiene 90 segundos para el `!claim` (antes 1 minuto) | [`jugador/anticheat.md`](../../manual/jugador/anticheat.md), [`jugador/vincular-steamid.md`](../../manual/jugador/vincular-steamid.md) |
| Admin | El código `AC-1` por SteamID sin vincular llega a los 90 segundos | [`admin/anticheat.md`](../../manual/admin/anticheat.md) |

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Archivo | Qué es |
|---|---|
| `supabase/replanteo/161_anticheat_vincular_sin_steamid.sql` | `ac_link_approve` sin el control del SteamID |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/161_anticheat_vincular_sin_steamid.sql` | La inversa (la de la `158`) |
| `pruebas/vincular_sin_steamid.sql` | La prueba, con `rollback` |
| `server/addons/sourcemod/scripting/cml_anticheat_bridge.sp` (y su `.smx`) | Bridge 1.4.1: `CLAIM_GRACE` 90 |
