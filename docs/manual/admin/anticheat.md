---
titulo: Anticheat
resumen: Elegir a quién se le exige, revisar las sesiones, las marcas y la evidencia, buscar un programa entre todos los jugadores, cargar firmas, el baneo automático por un cheat conocido, elegir qué servidores lo exigen, configurar el agente y banear una máquina.
orden: 11
---

El anticheat se maneja en Administración › [Anticheat](/admin/anticheat). Tiene seis pestañas: **Quién lo necesita**, **Sesiones**, **Marcas**, **Firmas y hashes**, **Servidores** y **Agente**.

> **Ojo:** nada de lo que ves acá se le cuenta a un jugador. Ni qué revisa el agente, ni qué marca, ni qué firmas hay cargadas. Con esa información, un cheater busca cómo esquivarlo. Al jugador solo le llega un código (la tabla está al final).

## Elegir a quién se le exige

En **Quién lo necesita**, arriba de todo, una frase dice si el anticheat es obligatorio y para quiénes, con los números de ahora. Por ejemplo: "El anticheat es obligatorio para 83 de las 159 cuentas activas: 80 cuentas con menos de 10 partidas, 3 que comparten IP con un baneado y 0 en Siempre se le pide". Cuentan las cuentas activas en los últimos 30 días (en la web, en los servidores o con el agente). Debajo dice cuántas de ellas ya tienen el agente vinculado.

En **¿A quién se le exige el anticheat?** eliges una de tres opciones. Vale para la cola del matchmaking y para los servidores:

- **Nadie**: se juega sin el anticheat. Es lo mismo que tener apagado "Anticheat obligatorio" en Matchmaking.
- **Todos**: nadie entra a la cola ni juega en los servidores sin el anticheat abierto y vinculado, menos las cuentas de **Nunca se le pide**. Es la opción de entrada.
- **Solo las cuentas en riesgo**: lo necesitan las cuentas que cumplen algún motivo, cada uno con su interruptor:
  - **Cuentas nuevas**: las que tienen menos de las partidas que elijas (cuentan las de todos los SteamID de su ficha). A ellas, Jugar les dice cuántas les faltan.
  - **Comparten IP con un baneado**: las que en los últimos días que elijas usaron la misma IP que una ficha con un baneo activo, en la web, en los servidores o con el agente. También las que tienen una excepción a un baneo por IP. La IP tiene que ser la misma, no del mismo rango.
  - Y siempre, las de **Siempre se le pide**.

Mientras cambias algo, abajo aparece **Con estos cambios: N cuentas lo necesitan (hoy: M)**, con la frase nueva, antes de guardar. **Guardar** pide confirmación si cambias la opción o si el número cambia mucho. Le llega a la cola en el momento y a los servidores en la próxima revisión de cada jugador (al entrar y cada minuto). Queda registrado quién lo cambió.

A una cuenta que no lo necesita, el servidor la deja jugar sin el agente. Si lo abre igual, queda con su sesión como las demás. `AC-3`, `AC-4` y `AC-5` expulsan a todos, lo necesiten o no. Un SteamID que no está vinculado a ninguna cuenta lo necesita siempre.

> **Ojo:** al jugador no se le dice por qué lo necesita, salvo que sea por tener pocas partidas. Si pregunta, dile que el staff lo pide para su cuenta, nunca que comparte IP con alguien.

### Las dos listas

- **Siempre se le pide**: aunque tenga partidas y ninguna IP en común con un baneado. Sirve con un jugador reportado o que volvió de un baneo.
- **Nunca se le pide**: aunque sea nueva, comparta IP o esté elegido **Todos**. Sirve con un hermano de un baneado, un cibercafé o alguien de confianza que recién llega.

Con **Agregar cuenta** la buscas por nick, correo o SteamID, eliges la lista, escribes una nota (opcional, la ve solo el staff) y hasta cuándo (sin vencimiento, 7, 30 o 90 días). Una cuenta está en una lista o en la otra: si la agregas a la otra, se mueve. **Quitar** la saca. Al vencer, deja de contar sola.

### Las cuentas que lo necesitan

Debajo de las listas están las cuentas que lo necesitan con lo guardado, con el motivo de cada una, sus partidas, si tiene el agente vinculado y su última actividad. Filtras por motivo, por agente vinculado o no, por actividad (los últimos 30 días, 7 o todas) y por nick o correo, y ordenas por nick, por menos partidas o por última actividad. **Nunca se le pide**, en cada fila, la pone en esa lista.

En la ficha de cada jugador (Administración › [Jugadores](/admin/players)), la sección **Anticheat** dice si su cuenta lo necesita y por qué, con los botones para ponerla en una lista o sacarla.

## Revisar una sesión

1. En **Sesiones**, escribe en el buscador parte del nick del jugador o su SteamID completo. Se combina con el filtro de estado: para ver todas sus sesiones, elige **Todas**. Se muestran 50 por página, de la más nueva a la más vieja, con **Anterior** y **Siguiente** abajo. La columna **Marcas** dice cuántas tiene sin revisar, y el punto rojo indica que hay alguna grave.
2. Toca la sesión. La evidencia se ordena así:
   - **Marcas** sin revisar, con su gravedad (de 1, leve, a 3, grave), el archivo y su hash.
   - **Máquina**: las cuentas que usaron esa PC, sus baneos y los intentos de entrar estando baneada.
   - **Acceso a la memoria del juego**: los programas que abrieron el juego, con qué permisos y si es el programa que lo abrió (un launcher, por ejemplo).
   - **Overlays**: las ventanas que se dibujan encima del juego y cuánto lo tapan.
   - **Archivos del juego**, **drivers** que no son de Microsoft, **módulos** del juego y **programas**.
   - Las **capturas**: una cada 30 a 35 segundos. Con el juego al frente, de toda la pantalla. Si el jugador estaba en otra ventana (Alt+Tab), dice **Solo la ventana del juego**: sale el juego y nada más. Con el juego minimizado no hay captura, y sale la siguiente apenas vuelve.
3. Con cada marca que ya miraste, escribe una nota (opcional, pero ayuda al siguiente que la mire: qué era y qué decidiste) y toca **Revisada**.

Una marca no es una prueba. Un overlay puede ser Discord o el contador de FPS, y un programa con acceso a la memoria puede ser el launcher. Mira la captura del mismo momento antes de decidir.

Para una captura en el momento, en **Pedir una captura** escribe el motivo y toca **Pedir**. **El jugador no se entera.** Si el juego está minimizado, la captura espera hasta 4 minutos a que vuelva; si no vuelve, la solicitud queda como que no se pudo tomar.

## Marcas de todas las sesiones

En **Marcas** ves las de todos los jugadores, de las más graves a las más leves. Arriba eliges **Todas**, **Revisar y graves** (gravedad 2 y 3, la opción de entrada) o **Solo graves**, y con **Solo sin revisar** escondes las que ya se revisaron.

| Gravedad | Ejemplos |
|---|---|
| 3, grave | Un programa con una firma de trampa, un agente modificado, un programa sin firma que abrió la memoria del juego |
| 2 | Un módulo o un driver sin firma, un overlay sin firma, un archivo del juego distinto del original, un aim muy raro, una PC parecida a otra baneada |
| 1, leve | El launcher con acceso al juego, un overlay firmado, un puerto que no coincide, una IP que no se pudo comparar (el anticheat llegó por IPv6 y el juego por IPv4), muchos headshots |

Las marcas de aim las crea el servidor al terminar el mapa, solo desde 10 kills. **Nunca expulsan solas.**

## Buscar un programa entre todos los jugadores

En **Firmas y hashes** › **Buscar un hash**, pega un hash (SHA-256) y toca **Buscar**. Ves todos los jugadores y sesiones donde apareció. Cualquier hash del panel es un enlace a esta búsqueda.

Sirve para saber si un programa raro es de un solo jugador o lo tienen todos (y entonces es algo normal).

## Cargar una firma

En **Firmas y hashes** › **Cargar una firma**:

1. El **SHA-256** o, si lo dejas vacío, el **nombre del archivo**. Con el hash es más seguro: un nombre se cambia fácil.
2. En qué tipo de evento vale (módulos, drivers, overlays…), si no es en todos.
3. **Qué es**, por ejemplo "Cheat X 2.1" o "Overlay de Discord".
4. Toca uno de los dos botones:
   - **Cargar como trampa**: cada vez que aparezca, se crea una marca grave.
   - **Cargar como conocido**: deja de marcar. Úsalo con los programas normales (overlays de Discord, de la placa de video) y con los archivos originales de ClientMod.

En **Firmas cargadas** está la lista, con **Borrar** en cada una.

## Baneo automático por un cheat conocido

Algunas firmas de trampa banean solas. Hoy son las de **L Project**, un wallhack para ClientMod v34 que se reparte por Telegram: su hash y la ventana que dibuja encima del juego, aunque le cambien el nombre al archivo. Si el anticheat ve una de ellas en la sesión de un jugador:

1. Queda la marca grave de siempre, con toda la evidencia.
2. Su ficha (todas sus SteamID) queda baneada **para siempre**, por **Cheats confirmados**, con la descripción "Proceso malicioso detectado por CMLeague Anticheat" y el programa. Si ya tenía un baneo permanente, se usa ese.
3. Su PC queda baneada: las otras cuentas que abran el anticheat ahí quedan baneadas por evasión.
4. La IP con la que estaba conectado el anticheat queda baneada para siempre (solo esa IP, no el rango).

En **Baneos**, esos baneos aparecen con el origen **Anticheat**, puestos por "CMLeague Anticheat". El servidor lo expulsa cuando sincroniza la lista de baneos.

Si fue un error, levanta el baneo de la cuenta (y con él su IP) en Baneos, y el de la PC en la evidencia de la sesión, en **Máquina**.

Para sumar otro cheat que banee solo (por hash o por la clase de su ventana), pídeselo a quien maneja el anticheat: desde el panel solo se cargan firmas que marcan.

Para que se marquen los archivos del juego modificados, tienen que estar cargados como **conocidos** los hashes de los archivos originales de ClientMod. Si no, esa regla no marca nada, y cada sesión se llena de marcas de módulos sin firma, porque los archivos del juego no tienen firma digital. Se cargan todos juntos con cada versión nueva de ClientMod: pídeselo a quien maneja el anticheat.

## Elegir qué servidores exigen el anticheat

En **Servidores** está cada servidor activo con su modo.

Los **servidores que toman salas del matchmaking** (hoy #1, #2 y #3) no se cambian acá: siguen a **¿A quién se le exige el anticheat?** de **Quién lo necesita**. Con **Todos** o **Solo las cuentas en riesgo** están en **Siempre**; con **Nadie**, en **No lo exige**. En la fila dice "Lo decide el matchmaking". Así la cola y el servidor piden lo mismo.

En cualquier servidor en **Siempre**, a quién se le exige es lo de **Quién lo necesita**: con **Solo las cuentas en riesgo**, el servidor deja jugar sin el agente a quien no lo necesita.

En los demás lo cambias con el menú de cada fila:

- **Siempre**: exige el anticheat desde que el jugador entra, también en el calentamiento. Es el de los servidores de partidas: así nadie queda afuera con la partida empezada.
- **No lo exige**: no abre sesiones ni expulsa a nadie por el anticheat, ni siquiera por los códigos graves.

Si un servidor aparece con **Solo en la partida**, ese modo ya no se usa: cámbialo a **Siempre**. Con él, quien entraba sin el anticheat jugaba el calentamiento y el servidor lo sacaba recién al arrancar la partida.

El cambio le llega al servidor en la próxima revisión de cada jugador, que es al entrar y cada minuto. Queda registrado quién lo cambió.

Si el anticheat tiene problemas en medio de una noche de partidas, no hace falta cambiar el modo: **Abrir mixes**, arriba, deja jugar sin él por los minutos que elijas. `AC-3`, `AC-4` y `AC-5` siguen expulsando igual.

## Configurar el agente

En **Agente** cambias lo que revisa el agente y cada cuánto, sin sacar otra versión. Les llega a todos en el próximo latido:

- Qué revisa y cada cuánto, y qué archivos del juego.
- **Capturas**: cada cuántos segundos (al azar entre el mínimo y el máximo, desde 30), a los cuántos días se borran (7 por defecto) y a los cuántos el resto de la evidencia. Una sesión conservada por un caso abierto no vence.
- **Versión mínima en CS:S v34** y **en CS:GO**: con una versión anterior, Jugar no deja buscar partida de ese juego y el servidor expulsa con `AC-4`. Vale también para quien no necesita el anticheat, si lo tiene abierto. Sube la de v34 recién cuando la mayoría ya se actualizó. La de CS:GO tiene que ser 0.7.3 o más, que es la que reconoce ese juego; si la dejas vacía, usa la de v34.
- **Actualización**: la versión, el enlace (tiene que ser de `cmleague.lat`) y el hash del `.exe` nuevo. El agente se actualiza solo cuando no está en partida, y nunca a una versión anterior a la suya: para volver atrás hay que publicar una con un número más alto. Debajo van el enlace y el hash de la versión para Windows de 32 bits (`CMLeagueAC32.exe`), de la misma versión: si los dejas vacíos, los que usan esa versión no se actualizan solos.
- **Hashes permitidos**: los `.exe` oficiales del agente. Si la lista tiene alguno, cualquier otro agente queda marcado como modificado y se expulsa con `AC-4`. Cada versión nueva va acá **antes** de publicarla, con los dos hashes: el de 64 y el de 32 bits.

## Banear una máquina

El baneo de una cuenta no alcanza si la persona se crea otra o cambia el SteamID. En la evidencia de su sesión, en **Máquina**:

1. Escribe el motivo y toca **Banear la máquina**.
2. Desde ese momento, cualquier cuenta que abra el anticheat en esa PC queda **baneada por evasión**, y el servidor la expulsa con `AC-5`. Eso incluye las cuentas nuevas.

En la misma sección:

- **Levantar el ban de la máquina**. Los baneos por evasión que ya se crearon siguen: levántalos desde el baneo de cada cuenta.
- **PC compartida**, al lado de una cuenta: la deja jugar en la máquina baneada, por ejemplo si es de un hermano que usa la misma PC. Puedes dejar una nota.

Si una cuenta usa una PC **parecida** a una baneada, pero no la misma, no se banea: queda una marca para que la revises.

## Códigos que ve el jugador

| Código | Qué pasó | Expulsa |
|---|---|---|
| `AC-0` | El servidor no pudo leer su SteamID. Le da 1 minuto desde que entró, porque Steam a veces tarda | Según el modo del servidor |
| `AC-1` | No tiene el anticheat abierto y vinculado, o no responde, o juega desde otra IP. También si su SteamID no está vinculado: ahí le pide el `!claim` (en CS:GO, vincular su cuenta de Steam en la web) y le da 90 segundos desde que entró (Bridge 1.4.1) | Según el modo del servidor |
| `AC-2` | El anticheat no ve el juego en esa PC | Según el modo del servidor |
| `AC-3` | Tiene abierto un `hl2.exe`: solo se juega con ClientMod | Siempre, aunque abras los mixes con `sm_ac_open` |
| `AC-4` | Su anticheat está modificado o es una versión anterior a la que pide ese juego | Siempre |
| `AC-5` | Su PC está baneada | Siempre |
| `AC-6` | Abrió ClientMod con su anticheat (EAC), que no se puede usar en nuestros servidores | Según el modo del servidor |

"Según el modo del servidor" es en cualquier momento con **Siempre**, y nunca con **No lo exige**. Con **Solo las cuentas en riesgo**, solo a las cuentas que lo necesitan. Antes de expulsar, el servidor le avisa en el chat y le da 20 segundos.

Si un jugador te pregunta por un código, dile qué hacer (cerrar el otro juego, actualizar el anticheat, abrirlo y vincularlo, apagar el EAC de ClientMod), **nunca qué detectó ni cómo**. El motivo exacto está en su sesión. Al jugador le explica los códigos [Jugar con CMLeague Anticheat](/help/jugador/anticheat).
