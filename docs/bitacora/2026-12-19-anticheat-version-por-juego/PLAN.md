# Plan: versión mínima del anticheat por juego

> Planeación original. Estado: **aprobado** por Daniel el 2026-12-19.

Pedido por Daniel el 2026-12-19: que quien solo juega CS:S v34 pueda seguir con la 0.7.1, y que CS:GO exija la versión que lo reconoce.

## Cómo está hoy

- **Una sola mínima:** `ac_config.agent_min_version`, en `0.7.0`, para todos los servidores.
- **Publicada: 0.7.1.** Los 94 jugadores que usaron el anticheat en los últimos 14 días tienen esa. No reconoce CS:GO.
- **Se actualiza solo**, cuando el jugador no está en una partida. La base le ofrece la publicada a cualquiera que tenga **otra**, aunque la suya sea más nueva: a una 0.7.3 la devolvería a la 0.7.1.
- **La cola no mira la versión**, solo que el anticheat esté abierto. Con una vieja se encuentra partida de CS:GO y el servidor expulsa al entrar (`AC-4`).
- **El CS:GO #1 no controla nada:** su Bridge está en `disabled/`.
- **La 0.7.3 está escrita, sin compilar:** `csgo_port/agent/agente_0.7.3_juegos.patch`, que aplica limpio sobre la 0.7.2 de `main`.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Mínima en v34 | **0.7.1** |
| Mínima en CS:GO | **0.7.3** |
| Actualización automática | Para todos, también los de v34: la nueva trae el arreglo de la 0.7.2, que quita marcas graves falsas (39 jugadores) |
| Si la actualización falla | En v34 se sigue jugando. En CS:GO, la cola pide descargarla |
| Control en v34 | No cambia |

## 1. El flujo completo

```mermaid
flowchart TD
  A[Busca partida] --> B{¿De qué juego?}
  B -->|v34| C{¿0.7.1 o más?}
  B -->|CS:GO| D{¿0.7.3 o más?}
  C -->|sí| E[Entra a la cola]
  D -->|sí| E
  C -->|no| F[Le pide actualizar el anticheat]
  D -->|no| F
```

## 2. Base: replanteo `197`

- **`ac_config.agent_min_by_game`** (`jsonb`), por ejemplo `{"csgo": "0.7.3"}`. Un juego que no está ahí usa `agent_min_version`, que pasa a `0.7.1`.
- **`ac_bridge_player`:** compara con la mínima del juego del servidor.
- **`mm_block_reason`:** si el anticheat está abierto con una versión menor a la de ese juego, no deja entrar a la cola. Vale también para quien no lo necesita, porque el servidor expulsa igual a una versión vieja. Como lo usan la cola, el grupo y los reemplazos, cubre los tres.
- **`mm_my_live`:** estado nuevo `outdated`, para avisar en Jugar antes de buscar.
- **`ac_heartbeat`:** ofrece la actualización solo si la versión del jugador es **menor** que la publicada. Consecuencia: para volver atrás no alcanza con publicar la anterior; hay que sacar un número más alto.
- **`ac_admin_agent_config` y `ac_admin_set_agent_config`:** leen y guardan la mínima por juego.
- Con su inversa. Las cinco funciones de producción son iguales a las locales (comparadas el 2026-12-19).

## 3. API y web

- **Administración › Anticheat › Agente:** dos casillas, **Versión mínima en CS:S v34** y **en CS:GO**.
- **Jugar:** con una versión vieja, "Actualiza CMLeague Anticheat para jugar CS:GO", con el botón para descargarlo.

## 4. El programa (0.7.3)

- Aplicar el parche a `agent/` y compilarlo para 64 y 32 bits con `agent/build.bat`.
- Reconoce `csgo.exe` junto a su carpeta `csgo`. En v34 revisa lo mismo que la 0.7.2.
- Los `.exe` van a `descargas.cmleague.lat/anticheat/0.7.3/`.

## 5. Servidor de CS:GO

Pasar el Bridge (`cml_anticheat_bridge.smx`) de `disabled/` a `plugins/` en el CS:GO #1. Los servidores de v34 (#1 a #4) no se tocan.

## 6. Pruebas

| Caso | Esperado |
|---|---|
| 0.7.1 busca en v34 | Entra |
| 0.7.1 busca en CS:GO | Le pide actualizar |
| 0.7.3 busca en los dos | Entra |
| 0.7.0 busca en v34 | Le pide actualizar |
| Grupo de CS:GO con uno en 0.7.1 | No busca, y dice quién es |
| Cuenta que no necesita el anticheat y lo tiene cerrado | Entra en los dos |
| Servidor de v34 con 0.7.1 y 0.7.3 | Deja jugar |
| Servidor de CS:GO con 0.7.1 | `AC-4` |
| A una 0.7.3, con la 0.7.1 publicada | No le ofrece cambiar |
| La 0.7.1 instalada, con la 0.7.3 publicada | Se actualiza sola, fuera de partida |

Con el programa de verdad, en la PC de Daniel: CS:GO y ClientMod, cada uno abierto y cerrado. El de 32 bits se comprueba solo hasta donde deje esa PC, que es de 64.

## 7. Orden para producción

Cada paso, con la aprobación de Daniel.

1. Base `197`, con ensayo, **sin** poner todavía la mínima de CS:GO. Después, API y web.
2. Subir los dos `.exe` al R2 y **sumar** sus hashes a los permitidos, sin sacar los de la 0.7.1. Sin este paso, la 0.7.3 se expulsa por modificada.
3. Daniel instala la 0.7.3 a mano y juega en un servidor de v34.
4. Activar el Bridge en el CS:GO #1, vacío, y poner la mínima de CS:GO en `0.7.3`. Daniel prueba ahí.
5. Publicar la 0.7.3 para todos, fuera del horario de más partidas, y mirar en Administración cuántos se actualizan.
6. Mínima de v34 en `0.7.1`.

**Vuelta atrás:** en CS:GO, el Bridge otra vez a `disabled/`. En v34, quitar la 0.7.3 de la actualización: los que ya la tienen siguen jugando, porque supera la mínima.

## 8. Qué cambia para cada rol

- **Jugador:** `anticheat.md` (qué versión pide cada juego y `AC-4`) y `jugar-en-csgo.md`.
- **Admin:** `anticheat.md` (las dos mínimas).
- **Los demás:** sin cambios.

**Términos y privacidad:** el programa pasa a revisar también CS:GO, con las mismas capturas y listas que en ClientMod. Al implementar se comprueba que `/terminos` y `/privacidad` lo digan así, y si no, se corrigen.

## 9. Requisitos antes de empezar

- Visual Studio Build Tools con C++ en la PC de Daniel, que ya se usó para la 0.7.2.
- Acceso al R2 de las descargas, para el despliegue.

## 10. Orden de implementación (en local)

1. Replanteo `197`, su inversa y sus pruebas.
2. API y web, con sus pruebas.
3. Parche y compilación de la 0.7.3, y prueba en la PC de Daniel.
4. Manual, documentación, guía y changelog.

## 11. Fuera de este plan

- CS Source Offensive: el programa lo reconoce, pero no hay servidores.
- Encender los modos de CS:GO: es aparte, después de la partida real.
