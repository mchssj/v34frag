# La web se traba al terminar una partida: documentación

## Qué hace

Al terminar una partida, los 10 jugadores vuelven a la web a la vez. Varias consultas gastaban mucha más CPU de la necesaria, la base se quedaba sin núcleos libres y todo lo demás esperaba. El replanteo `202` y un cambio en la API y la web dan las mismas respuestas con mucho menos trabajo.

```mermaid
flowchart LR
  V[Los 10 vuelven a la web] --> P[Perfil: clutches desde los SteamID de la ficha]
  V --> S[Sala: el historial de cada jugador se lee una vez]
  V --> L[Listas: torneos visibles, una vez por consulta]
  V --> D[Destacados: la foto viene con la partida]
```

## Los clutches del perfil

`player_clutches_by_game` buscaba el dueño de cada clip de la base y después filtraba por jugador. Ahora parte de los SteamID de la ficha (`player_steam_all`). CS:GO sigue por `interno.steam_owner_in`: `player_steam_accounts` solo la leen el dueño y el staff, y la vista corre con los permisos de quien mira.

## La tarjeta de jugador de la sala

`mm_player_card` lee el historial del jugador una vez y saca de ahí la racha, el mapa favorito, la tendencia de ELO y los promedios. `mm_meetings` y `mm_player_elo` leen las tablas directo, sin pasar por las vistas del perfil.

**Única diferencia:** si dos mapas empatan en porcentaje y en partidas, el favorito es el primero por nombre. Antes no estaba definido.

## El permiso de las partidas

La política `partidas: ver` calcula una vez por consulta qué torneos ve quien mira, en vez de llamar a `event_visible` por cada partida. Usa la política `torneos: ver` de `events`, que tiene la misma regla que `event_visible`: **si cambia una, hay que cambiar la otra**.

## La espera de la cola

El índice `mm_queue_log_espera` (`mode`, `left_at`, solo `matched`) sirve al tiempo estimado de `mm_my_live`.

## Las fotos de los destacados

`GET /api/v1/matches/{id}` trae `photo_url` en cada jugador: la foto de la ficha o, si no tiene, la de la cuenta. En un perfil privado, la de la cuenta solo la ven su dueño y el admin, igual que en `/players/{id}`. La página de la partida terminada ya no pide hasta 5 perfiles completos.

## Qué cambia para cada rol

Nada para los usuarios, salvo que la web responde más rápido al terminar una partida.

## Términos y privacidad

Sin cambios: no se guarda ni se publica ningún dato nuevo. La foto ya salía en la misma página, con la misma privacidad.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Vista, funciones, política e índice | `supabase/replanteo/202_lentitud_al_terminar.sql` |
| Inversa | `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/202_lentitud_al_terminar.sql` |
| La foto en la API | `web/backend/src/routes/matches.ts`, `web/backend/src/schemas/matches.ts` |
| La foto en la web | `web/frontend/src/features/mixes/lib/room.ts`, `web/frontend/src/features/mixes/components/MixHighlights.tsx` |
| Pruebas de la base | `pruebas/c202.sh` |
