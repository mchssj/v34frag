---
titulo: Desbloquear a quien hizo muchos retry
resumen: El bloqueo de 1 minuto del anticheat por reconectar rápido, y cómo levantarlo desde la web o con !desbloquear.
orden: 6
---

Si un jugador vuelve a conectar antes de 15 segundos (por ejemplo, con varios `retry` seguidos), el anticheat del servidor le bloquea la conexión durante **1 minuto**. No es un baneo de CMLeague: no aparece en la lista de Baneos, no cuenta para nada y se va solo. Si el jugador no puede esperar (por ejemplo, porque es su partida del matchmaking), lo puedes levantar tú.

Lo pueden levantar el soporte, los moderadores y los admins.

## Desde la web

1. Entra a Administración › [Baneos](/admin/bans) › **Bloqueos por reconexión**.
2. Busca al jugador por su nick. La lista muestra el servidor y hasta qué hora dura cada bloqueo, y se actualiza sola.
3. Toca **Levantar**. En menos de 5 segundos el servidor lo deja entrar: dile que vuelva a conectar **una sola vez**. Si vuelve a hacer varios `retry` seguidos, el anticheat lo bloquea de nuevo.

Como soporte, ves la IP a medias (`181.21.x.x`), que alcanza para distinguir a dos jugadores con el mismo nick. Los moderadores y los admins la ven entera. En el filtro de estado también puedes ver los **Levantados** (con quién los levantó) y los **Vencidos**.

## Desde el juego

| Comando | Qué hace |
|---|---|
| `!desbloquear` | Lista en tu chat los bloqueados ahora en los tres servidores, numerados, con el nick, el servidor y los segundos que les quedan |
| `!desbloquear <número>` | Levanta el bloqueo de ese número de la lista. Vale aunque sea de otro servidor |

Para usarlo, tu cuenta de la web tiene que tener el rol de soporte, moderador o admin, y tu SteamID tiene que estar en esa cuenta. No hace falta ningún permiso en el servidor.

Si la web no responde, `!desbloquear` solo les funciona a los moderadores y admins con permiso en el servidor, y muestra solo los bloqueos de ese servidor.

Lo que levanta el soporte queda registrado en **Actividad del soporte**, como el resto: es una pestaña de Baneos que revisan los moderadores y los admins.
