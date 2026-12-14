# Plan: habilitar y deshabilitar juegos desde Administración

> Planeación original. Estado: **aprobado** por Daniel el 2026-12-14 (las decisiones marcadas "Daniel" las eligió él).

Pedido de Daniel (2026-12-14): habilitar juegos desde el panel de administración (por ahora CS:S v34 y CS:GO). Un juego deshabilitado sigue apareciendo en el selector, pero desactivado, y la tienda de CS:GO también. Al habilitarlo (o deshabilitarlo) se avisa a todos con una notificación, que aparece también en "Pendientes" de Para ti, como máximo una de cada tipo por día. Es parte del port de CS:GO (`csgo_port/`, rama `feat/csgo-port`): no se despliega nada.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Qué bloquea un juego deshabilitado | Todo lo suyo (Daniel): nadie lo elige arriba, así que la web no muestra nada de ese juego. La API rechaza su matchmaking (`mm_join`) y su tienda (comprar, poner, ajustar, stickers y presets), también por la API | "Mi idea de bloquear el selector era que bloqueara todo lo de ese juego" |
| CS:S v34 | Siempre habilitado (Daniel). En el panel su interruptor está fijo | Es el juego principal: la web nunca queda sin juegos |
| Admins | Pueden elegir un juego deshabilitado arriba, marcado "Deshabilitado", para prepararlo (servidores, modos, matchmaking) antes de habilitarlo. La tienda y la cola igual lo rechazan | Administración es por juego desde el 186 |
| Quien lo tenía elegido | Al deshabilitarse, la web pasa sola a CS:S v34 (salvo a un admin) | Si no, seguiría viendo el juego deshabilitado |
| Cola | Al deshabilitar, se saca de la cola a quien buscaba partida en ese juego. Las salas y partidas en curso no se tocan | Nunca se corta una partida |
| Servidores de juego | No se tocan: siguen leyendo lo puesto (`csstv_loadout`). `!knife` y `!ws` en el juego dan el error de la base | No reiniciar ni cambiar servidores |
| Avisos | Dos tipos nuevos, `game_enabled` y `game_disabled`, categoría Novedades, a todas las cuentas con `notify` (la campana y, sin leer, en Pendientes de Para ti). Como máximo uno de cada tipo por juego y por día (hora de Argentina): habilitar y deshabilitar 10 veces en un día manda uno de cada uno (Daniel) | Reutiliza las notificaciones (Daniel: "matar dos pájaros de un tiro") |
| Avisos por defecto | Las Novedades vienen apagadas por defecto (`notification_wants`); estos dos tipos vienen encendidos, salvo para quien apagó Novedades a mano | Si no, casi nadie lo vería |
| Número del replanteo | `189` (el 188 es el inventario en el perfil) | |

## 1. El flujo completo

```mermaid
sequenceDiagram
  actor A as Admin
  participant W as Web
  participant API
  participant B as Base
  actor J as Jugadores
  A->>W: Servidores › Juegos › CS:GO: Habilitar
  W->>API: PUT /admin/games/csgo {enabled}
  API->>B: admin_set_game_enabled('csgo', true)
  B->>B: games.enabled = true
  alt primer "habilitado" de CS:GO hoy
    B->>J: notify(todos, 'game_enabled')
  else ya se avisó hoy
    B->>B: sin aviso
  end
  J->>W: Campana y Para ti › Pendientes: "Ya se puede jugar CS:GO"
  W->>API: GET /games
  API-->>W: CS:GO habilitado: el selector lo deja elegir
```

## 2. Base: replanteo `189_juegos_habilitables.sql` (y su inversa)

- `games.enabled` (por defecto `true`), `games.enabled_changed_at` y `games.enabled_changed_by`. `v34` no se puede deshabilitar (check).
- `game_enabled(code)`: si se puede jugar.
- Tabla `game_status_notices (game, kind, day)`, clave primaria las tres: el aviso del día ya salió.
- `admin_set_game_enabled(p_game, p_enabled)`: solo admin. Cambia el estado; si deshabilita, saca de la cola a quien buscaba en sus modos; si es el primer aviso de ese tipo del día, `notify` a todas las cuentas. Devuelve el juego y si avisó.
- Cambios a funciones existentes (con respaldo para la inversa): `notification_category` (los dos tipos, `news`), `notification_wants` (encendidos por defecto), `mm_join`, `shop_buy`, `loadout_set`, `item_mods_target`, `csgo_preset_save` y `csgo_preset_apply`: "CS:GO está deshabilitado por ahora".
- Prueba `pruebas/prueba_189.sql` con `begin;` y `rollback`: el tope diario, los bloqueos, v34 fijo, permisos, la cola y la ida y vuelta.

## 3. API (parche `csgo_port/web/juegos_habilitables.patch`, después de `inventario_en_perfil.patch`)

| Ruta | Qué hace |
|---|---|
| `GET /api/v1/games` | Los juegos con `enabled`, público, con `page` y `per` |
| `PUT /api/v1/admin/games/{code}` | `{ enabled }`, solo admin. Responde el juego y `notified` |

## 4. Web (mismo parche)

- `shell/lib/game.ts`: el juego elegido cae a v34 si está deshabilitado (salvo admin); el selector muestra los deshabilitados apagados, con "Deshabilitado".
- Tienda e Inventario: la pestaña CS:GO apagada, con el motivo, si CS:GO está deshabilitado.
- Administración › Servidores, pestaña **Juegos**: cada juego con su interruptor (v34 fijo), la última vez que cambió y una confirmación que dice que se avisa a todos (una vez por día).
- Notificaciones: los textos de `game_enabled` ("Ya se puede jugar CS:GO", lleva a Jugar con ese juego) y `game_disabled`. En Pendientes entran como cualquier aviso sin leer.
- Pruebas de vitest.

## 5. Manual, términos, privacidad y changelog

- Manual: `admin/` (la pestaña Juegos), `jugador/jugar-en-csgo.md` (qué pasa si CS:GO está deshabilitado) y la página de notificaciones si lista los tipos.
- Términos: un juego se puede deshabilitar por un tiempo; lo comprado se conserva. Privacidad: sin cambios (no se guarda nada nuevo de los jugadores).
- `CHANGELOG_DISCORD.txt`.

## 6. Orden de implementación

1. Replanteo 189, inversa y prueba en la base local.
2. API y pruebas (`pnpm test`).
3. Web y pruebas.
4. Manual, términos, changelog, parche, README del port, documentación, guía e índice.
