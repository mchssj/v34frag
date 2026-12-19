# Cuenta oficial de Steam para jugar CS:GO: documentación

## Qué hace

En CS:GO cada jugador vincula su **cuenta oficial de Steam** desde la web, con el inicio de sesión de Steam. Sin eso no puede buscar partida de CS:GO: al tocar **Buscar partida** sale una ventana que se lo ofrece.

En CS:S v34 (ClientMod) y en CSSO no cambia nada: se usa el SteamID que da el juego, con `!claim`. Ese SteamID **no es** una cuenta de Steam, y por eso los dos se guardan y se buscan por separado.

Que la cuenta tenga CS:GO no se valida: es gratis y queda a cargo del jugador.

```mermaid
sequenceDiagram
  participant W as Web
  participant A as API
  participant S as Steam
  participant B as Base
  W->>A: POST /steam/link
  A->>B: Guarda el hash del state (10 min)
  A-->>W: Dirección de Steam
  W->>S: Inicio de sesión en la página de Steam
  S-->>W: Vuelve a /steam-return
  W->>A: POST /steam/link/complete
  A->>B: Gasta el state (un solo uso)
  A->>S: ¿La respuesta es auténtica?
  S-->>A: Sí
  A->>B: steam_link_save
  A-->>W: Cuenta vinculada
```

## Reglas

| Regla | Detalle |
|---|---|
| Una por ficha | Una cuenta de Steam por jugador y un jugador por cuenta. No cuenta en el tope de SteamID de v34 |
| Cambiarla o quitarla | Solo un admin, con motivo y registro |
| Buscar partida de CS:GO | La necesitan todos los del grupo. La regla está en la base (`mm_join` y `mm_replace_take`), no solo en la ventana |
| Equipos y torneos de CS:GO | Piden la cuenta de Steam donde los de v34 piden el SteamID |
| Quién la ve | Es información pública (Daniel, 2026-12-18, como en FACEIT): queda en los datos de partidas y ELO, que se leen sin sesión. Las pantallas de la web solo se la muestran al dueño y al staff. Reemplaza lo que decía el plan |
| `!claim` en CS:GO | Solo avisa: dice si la cuenta de Steam ya está vinculada o dónde vincularla. No vincula, ni con un código válido (Daniel, 2026-12-18; el plan lo dejaba como alternativa) |

## Los dos espacios de SteamID

El mismo número puede ser el SteamID de ClientMod de una persona y la cuenta de Steam de otra. Por eso todo lo que busca de quién es un SteamID lo hace en el espacio de su juego.

| Espacio | Juegos | Dónde está |
|---|---|---|
| `v34` | CS:S v34 y CSSO | `players.steam_id` y `player_extra_steam_ids` |
| `csgo` | CS:GO | `player_steam_accounts` |

- **ELO:** la clave de CS:GO es `csgo:` más la cuenta de Steam. Si un admin cambia la cuenta, el ELO y el historial siguen en la ficha; si la quita, se van con la cuenta.
- **Baneos:** el de una ficha alcanza a su cuenta de Steam. Un baneo por SteamID vale en el espacio de su juego. El de CS:GO sigue al número aunque la cuenta pase a otra ficha, como en v34. En la lista pública, ese número lo ve solo el staff.
- **Borrar una ficha:** primero hay que quitarle la cuenta de Steam y levantar un baneo activo de todos los juegos.

## Base de datos (replanteo 190)

| Objeto | Qué es |
|---|---|
| `player_steam_accounts` | La cuenta de cada ficha: `player_id`, `steam_id`, `source` (`openid`, `admin`), `linked_at`, `linked_by`. La leen el dueño y el staff |
| `steam_account_log` | Cada vinculación, cambio o baja, con quién y por qué. Solo admin |
| `steam_link_states` | Vinculaciones en curso: solo el SHA-256 del `state`, el usuario y el vencimiento. Solo la API |
| Esquema `interno` | Las funciones que resuelven de quién es un SteamID. La API de la base no lo publica: en `public`, cualquiera podría preguntar de quién es una cuenta |
| `steam_link_begin`, `steam_link_take`, `steam_link_save` | Las tres etapas de la vinculación |
| `admin_set_steam_account`, `admin_remove_steam_account` | Cambiar y quitar |

## API

| Ruta | Qué hace |
|---|---|
| `GET /api/v1/steam/account` | Mi cuenta |
| `POST /api/v1/steam/link` | Empieza y devuelve la dirección de Steam (10 por minuto por cuenta) |
| `POST /api/v1/steam/link/complete` | Verifica lo que devolvió Steam y guarda |
| `GET` y `PUT /api/v1/admin/players/{id}/steam-account` | Ver, poner y cambiar la de una ficha |
| `POST …/steam-account/remove` · `GET …/steam-account/log` | Quitar · registro paginado |

Errores nuevos: `STEAM_NOT_LINKED` (403, con a quién le falta) y `STEAM_ACCOUNT_TAKEN` (409).

**Seguridad:** la API confirma la respuesta con Steam (`check_authentication`) y revisa la dirección de Steam, la de regreso, los campos firmados y la forma del SteamID. El `state` es del usuario que empezó, vence a los 10 minutos y sirve una vez. No usa clave de API de Steam. La API necesita `SUPABASE_SERVICE_KEY`; sin ella, vincular responde 501.

## Web

- **Jugar:** la ventana, solo con CS:GO elegido. Con v34 no se hace ninguna consulta a `/steam/`.
- **Mi perfil › Vinculación:** con v34, lo de siempre; con CS:GO, la cuenta de Steam.
- **`/steam-return`:** donde vuelve Steam. Al terminar regresa a donde se empezó; no entra solo a la cola.
- **Administración › Jugadores › Fichas:** sección "Cuenta de Steam (CS:GO)".
- **Launcher:** Steam se abre en el navegador, donde hay que tener la sesión de CMLeague abierta. La ventana del launcher consulta cada 4 segundos y se actualiza sola.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | En CS:GO vincula su cuenta de Steam desde la web, y la necesita para buscar partida. En v34, nada | `jugador/vincular-steamid.md`, `jugador/buscar-partida.md`, `jugador/jugar-en-csgo.md`, `jugador/crear-cuenta.md`, `jugador/comandos-en-el-servidor.md`, `jugador/anticheat.md`, `jugador/equipo.md` |
| Capitán | Para un equipo o un torneo de CS:GO, cada jugador necesita su cuenta de Steam | `jugador/equipo.md` |
| Moderador y soporte | Nada que hacer | — |
| Admin | Pone, cambia y quita la cuenta de una ficha | `admin/usuarios-y-fichas.md`, `admin/anticheat.md` |
| Organizador, streamer y dueño de un servidor externo | Nada | — |

## Términos y privacidad

- **Privacidad:** dato nuevo (la cuenta de Steam y sus cambios), Steam como servicio externo, que es información pública y cuánto se guarda. También dice que el número queda en los datos públicos de cada partida: las tablas `match_player_stats`, `player_elo`, `elo_adjustments` y `live_match_players` son legibles sin sesión, igual que con los SteamID de v34, aunque la web no lo muestre.
- **Términos:** para el matchmaking de CS:GO hace falta una cuenta de Steam propia, una por jugador; tener el juego corre por cuenta del jugador; un baneo alcanza a esa cuenta.

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Base | `csgo_port/supabase/190_steam_oficial_csgo.sql` y su inversa en `reversas/` |
| Prueba de la base | `pruebas/prueba_190.sql` |
| API | `web/backend/src/routes/steam.ts`, `src/lib/steam-openid.ts`, `src/schemas/steam.ts` |
| Web | `web/frontend/src/features/steam/`, `src/routes/_app/steam-return.tsx` |
| Plugins y cfg | `csgo_port/scripting/`, `csgo_port/servidor/csgo/cfg/sourcemod/csstv_reporter.cfg` |
