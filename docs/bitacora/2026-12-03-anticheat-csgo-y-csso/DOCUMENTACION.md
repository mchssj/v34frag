# El anticheat en CS:GO y CSSO: documentación

> Todo vive en `csgo_port/` (y el Bridge también en `csso_port/`) y **no está aplicado ni desplegado**: va después del 178, que espera el visto bueno de Daniel.

## Qué hace

El agente del anticheat 0.7.3 reconoce, además de ClientMod, **CS:GO** y **CS Source Offensive**, y se lo dice a la API en cada latido. Un servidor de CS:GO o de CSSO exige que esté abierto **su** juego; en v34 todo sigue igual.

```mermaid
flowchart LR
  G[csgo.exe / csso_win*.exe junto a su carpeta] --> A[Agente 0.7.3]
  A -->|latido: game.csgo, game.csso| API --> B[(ac_devices)]
  S[Bridge 1.4.1-juegos] -->|ac_bridge_player| B
  B -->|el juego del servidor está abierto| OK[Juega]
  B -->|no| K[game_not_seen: expulsado]
```

## El agente 0.7.3

- `GameScan` busca primero ClientMod (`CMLauncher.exe`), como antes. Si no está, busca `csgo.exe`, `csso_win64.exe` o `csso_win32.exe`, y los acepta solo si junto al ejecutable está la carpeta del juego (`csgo\` o `csso\`). Si Windows no deja leer la ruta, lo acepta igual.
- El latido suma `"csgo"` y `"csso"` dentro de `game`.
- Las capturas, la lista de módulos y los puertos usan el proceso del juego que esté abierto. El EAC y los archivos de `clientmod.ini` siguen siendo solo de ClientMod.
- Se compila igual que la 0.6.2, en 64 y 32 bits.

## La base: replanteo 181

| Cambio | Detalle |
|---|---|
| `ac_devices` | `game_csgo` y `game_csso` (del último latido; null con un agente anterior a 0.7.3) |
| `ac_heartbeat` | Los guarda |
| `ac_bridge_player` | El juego que tiene que estar abierto es el del servidor (`game_servers.game`). En CS:GO y CSSO no cuentan hl2.exe ni el EAC de ClientMod |

Las dos funciones se cambian sobre su definición vigente, con reemplazos que tienen que encontrarse una sola vez (si no, aborta). La definición de antes queda en `replanteo181_funciones` para la inversa.

## La API

`POST /api/v1/anticheat/heartbeat` acepta `game.csgo` y `game.csso` y se los pasa a la base. Nada más cambia.

## El Bridge 1.4.1-juegos

En CS:GO y CSSO vuelve a exigir el agente (la 1.5.0, de CSSO, no se lo exigía a nadie porque el agente no reconocía el juego). Es el mismo plugin en `csgo_port/` y `csso_port/`.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | En los servidores de CS:GO y CSSO también se pide el anticheat abierto, con ese juego abierto. Sin comandos nuevos | La del anticheat (**pendiente al desplegar**, junto con los ports) |
| Admin | Publicar el agente 0.7.3 y subir `agent_min_version` a `0.7.3`; el Bridge 1.4.1-juegos en los servidores de CS:GO y CSSO | `admin/comandos-en-el-servidor.md` (sin comandos nuevos) |
| Capitán, organizador, moderador, streamer, dueño de un servidor externo | Nada | — |

## Términos y privacidad

**Pendiente al desplegar**, junto con los ports: en `/privacidad` (y su `.html`), que el anticheat también registra si están abiertos CS:GO o CSSO. No se tocó porque no hay nada aplicado.

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Agente | `csgo_port/agent/agente_0.7.3_juegos.patch` (sobre el 0.7.2 de `agent/`) |
| Replanteo y su inversa | `csgo_port/supabase/181_anticheat_juegos.sql`, `csgo_port/supabase/reversas/181_anticheat_juegos.sql` |
| API | `csgo_port/web/181_anticheat_juegos.patch` |
| Bridge | `csgo_port/scripting/cml_anticheat_bridge.sp` y `csso_port/scripting/cml_anticheat_bridge.sp` (1.4.1-juegos) |
| Pruebas | `csgo_port/pruebas/prueba_181.sql` y `pruebas/` de esta carpeta |
