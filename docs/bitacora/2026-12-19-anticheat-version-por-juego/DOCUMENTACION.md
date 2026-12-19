# Versión mínima del anticheat por juego

**Estado (2026-12-19): base, API y web en producción; el programa 0.7.3, sin publicar.** Las mínimas siguen como antes (`0.7.0` para los dos). Van a quedar en 0.7.1 para CS:S v34 y 0.7.3 para CS:GO.

## Cómo funciona

```mermaid
flowchart LR
  A[Juego elegido] --> B{¿Tiene mínima propia?}
  B -->|sí| C[agent_min_by_game]
  B -->|no| D[agent_min_version]
  C --> E[Cola: pide actualizar]
  D --> E
  C --> F[Servidor: AC-4]
  D --> F
```

- **Dónde se configura:** Administración › Anticheat › Agente, una casilla por juego. CS:GO vacío usa la de v34.
- **La cola y el servidor usan la misma función** (`ac_min_version`), así que nadie encuentra una partida de la que lo van a expulsar.
- **A quién alcanza:** a todo el que tenga el anticheat **abierto** con una versión vieja, lo necesite o no, porque el servidor expulsa igual. A quien no lo necesita y lo tiene cerrado, no.
- **En un grupo,** el mensaje dice el nick de quien tiene que actualizar.
- **Actualización automática:** se ofrece solo a una versión **menor** que la publicada. Antes se ofrecía a cualquiera distinta, y una 0.7.3 habría vuelto a la 0.7.1.

## El programa (0.7.3)

Es la 0.7.2 (sin las marcas falsas de `csrss` y `lsass`, nunca publicada) más el reconocimiento de CS:GO y de CS Source Offensive. `csgo_port/agent/agente_0.7.3_juegos.patch` ya está aplicado en `agent/`.

Si encuentra ClientMod y además CS:GO o CS Source Offensive, sigue informando ClientMod y le avisa al jugador con un globo de Windows y, mientras sigan los dos, con un recuadro en la ventana, que deje abierto solo el juego del servidor donde va a jugar (Daniel, 2026-12-19, después de un `AC-2` en el CS:GO #1 con los dos abiertos).

## Qué cambia para cada rol

- **Jugador:** `anticheat.md` (la versión de cada juego, `AC-4` y el aviso de los dos juegos en `AC-2`) y `jugar-en-csgo.md`.
- **Admin:** `anticheat.md` (las dos mínimas, y que una versión publicada no devuelve a nadie a una anterior).
- **Los demás:** sin cambios.

## Términos y privacidad

- **Términos:** que en los servidores de CS:GO se abre CS:GO, y que cada juego pide una versión mínima.
- **Privacidad:** sin cambios. Ya dice que informa si está abierto ClientMod, CS:GO o CS Source Offensive.
- **Las dos (Daniel, 2026-12-19):** la sección del anticheat pierde "Todavía no disponible", porque ya se usa en los servidores. Última actualización: 19 de diciembre de 2026.
