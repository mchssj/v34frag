---
titulo: Configurar el matchmaking
resumen: Abrir y cerrar la cola, los modos, quién puede jugar, los grupos, los tiempos, la ventana de ELO, los reemplazos, las sanciones, los mapas, las contraseñas, las salas y cuánto tarda cada uno en aceptar.
orden: 3
---

El matchmaking se configura en Administración › [Matchmaking](/admin/matchmaking).

> **Ojo:** los tiempos, el tamaño del grupo y la escalera de sanciones que cambies acá se ven al instante en la ayuda de los jugadores: el manual lee los valores de la configuración.

**Por juego:** **Servidores**, **Salas**, **Métricas** y **Aceptaciones** muestran los del juego elegido arriba (**CS:S v34** o **CS:GO**): cámbialo para ver los del otro. **General**, **Mapas** y **Sonidos** son de los dos juegos (los mapas se eligen por modo, y cada modo es de un juego).

## General

| Sección | Qué cambias |
|---|---|
| **Cola** | Abierta o cerrada. Cerrarla impide entrar, sin cancelar las salas armadas. También qué modos están habilitados y cuáles dan ELO |
| **Quién puede jugar** | Mixes mínimos jugados y días de cuenta mínimos. En 0 no se exige. Y **Anticheat**: dice si es obligatorio. Si es obligatorio y para quiénes (todos o solo las cuentas en riesgo) se elige con **Cambiar**, que lleva a Anticheat › **Quién lo necesita**: vale para la cola y para los servidores que toman salas, desde que el jugador entra, también en el calentamiento. Ver [Anticheat](/help/admin/anticheat) |
| **Bloqueo de compañeros** | Cuántos jugadores puede bloquear cada cuenta para que no le toquen en su equipo (en contra sí). En 0 está apagado. **Margen de ELO de armado**: si respetar los bloqueos empeora la diferencia entre los equipos más que esto (en total), se ignoran los menos posibles (los más recientes primero) y se le avisa al que bloqueó; un grupo nunca se separa. **Cambios por semana**: cuántas veces puede bloquear a alguien nuevo en 7 días (0: sin límite). Estos límites (y el de VIP) no valen para los admins: en **Jugar › Bloqueo** bloqueas a todos los que quieras. Ahí mismo, con el escudo de cada bloqueado, lo marcas como **super bloqueo** (etiqueta "Super"): ese se respeta siempre, aunque los equipos queden desparejos y sin mirar el margen. Solo si es imposible (están en el mismo grupo) se rompe y te avisamos. Si dejas de ser admin, vuelve a contar como un bloqueo normal |
| **Preveto de mapas (VIP)** | Cuántos mapas prevetan los VIP como máximo por partida, de 0 a 10 (hoy, {{mm.preveto_max}}). Cada VIP elige en Jugar un mapa del pool del modo; al empezar el veto se banean los más votados de la sala y, entre empatados, se elige al azar. Siempre quedan al menos 2 mapas para los capitanes. En 0 está apagado: los VIP no ven la opción y no se preveta nada. El cambio vale para las salas que todavía no empezaron el veto |
| **Grupos** | Tamaño máximo (1 = sin grupos; 2 = dúo) y la diferencia de ELO máxima dentro del grupo. Al bajar el máximo, los grupos más grandes se desarman al guardar: los que estaban buscando salen de la cola, y a todos les llega un aviso. Los que están en una sala siguen hasta que la sala termina, y ahí se desarman. Las invitaciones que ya no se pueden aceptar se vencen |
| **Tiempos** | Para aceptar, por turno del veto, para conectarse, esperando servidor, para volver si se desconecta y el cierre de la cola antes de que termine la temporada |
| **Ventana de ELO** | Con qué diferencia de ELO empieza a emparejar, cuánto se abre y cada cuánto, el tope y después de cuánto tiempo se empareja sin límite |
| **Equipos parejos con el rating** | Encendido, los equipos se reparten con un ELO de armado: el ELO más un ajuste por el rating 5v5 de los últimos días. Se elige cuántos puntos da cada 1,00 de rating, el tope del ajuste, los mapas de corrección (acercan a 1,00 el rating de quien jugó poco) y los días que se miran. Valores de entrada desde el 2026-11-07: 400 puntos, tope de 200 y 3 mapas de corrección (con los mixes jugados, así se predice mejor quién gana que con 200, 100 y 5). El formulario muestra un ejemplo con los valores. Quién entra a la sala, el capitán, el veto y el ELO que se gana o pierde siguen con el ELO. Apagado, todo queda como antes |
| **Ajuste manual del armado** | No está en este panel: se pone solo desde la base, y hay que pedírselo a Daniel. Le suma o le resta a un jugador entre 1 y 300 puntos de ELO de armado, después del ajuste por el rating, con un motivo y un vencimiento (30 días por defecto, 180 como máximo). Sirve para una cuenta nueva de alguien conocido, un smurf o alguien que vuelve después de mucho tiempo. Es de un juego: el de v34 no cambia cómo se arma una sala de CS:GO, y al revés. Por defecto nadie tiene ajuste. No cambia su ELO, su rating ni lo que gana o pierde, y el jugador no lo ve. Cada alta, cambio o baja queda en un historial por un año |
| **Reemplazos** | Encendido, cuando alguien abandona una sala en vivo sale un aviso en #avisos (el mismo webhook y rol `@player` que el aviso de la cola) con un link de un solo uso para entrar en su lugar. Se elige cuántos minutos dura el link, con cuántas rondas por jugar ya no se llama, y el voto de `!callreplace`: el porcentaje que hace falta (más de), cuánto dura, cuánto espera un equipo entre dos votos y cuántos segundos tiene que llevar desconectado un jugador para que se pueda pedir su reemplazo (90 por defecto: antes no aparece en el menú). Apagado, el abandono funciona como antes y `!callreplace` no se puede usar |
| **ELO del que abandona** | Cuánto ELO pierde quien abandona, según la parte de la partida que no jugó (a un reemplazo se le cuenta desde que entró; irse al principio da el máximo, cerca del final el mínimo). Si su equipo ganó, entre un mínimo y un máximo (hoy, {{mm.abandono_ganado_min}} y {{mm.abandono_ganado_max}}). Si perdió o empató, entre otro mínimo y máximo (hoy, {{mm.abandono_perdido_min}} y {{mm.abandono_perdido_max}}), pero nunca menos que una derrota normal, para que irse no salga más barato que perder. La sanción fuerte es la espera de **Sanciones** |
| **Sanciones** | Los minutos de cada escalón, separados por coma. Se baja un escalón cada 7 días sin faltas |

Guarda con **Guardar cambios**. Aquí también cambias la **imagen del MVP**, el fondo de la tarjeta del mejor jugador de cada partida.

## Mapas y sonidos

- **Mapas:** cuáles entran en el veto del matchmaking y en qué orden. De ahí salen también las opciones del preveto de los VIP: si sacas un mapa que alguien eligió, ese preveto no cuenta hasta que el mapa vuelva.
- **Sonidos:** los avisos que suenan en Jugar (partida encontrada, por ejemplo). Puedes subir, escuchar y borrar.

## Servidores y contraseñas

La pestaña **Servidores** muestra cada servidor del matchmaking, su estado (sala asignada, reservado, mix en vivo, sin conexión) y la **contraseña vigente**. Con el servidor libre puedes **Rotar ahora**: el servidor pone una nueva en unos segundos. El historial dice cada contraseña y quién la puso.

Para que un servidor reciba salas, márcalo con el uso **Matchmaking** (ver [Servidores y sus usos](/help/admin/servidores)).

## Salas

La pestaña **Salas** lista las salas en curso, con su modo, estado, mapa y servidor. Puedes cancelar una sala si quedó trabada.

**Ver sala** (a la izquierda de **Cancelar**) abre la sala tal como la ven los jugadores, igual que la pestaña "Tu última partida" de Jugar: el marcador, los dos equipos, el veto, el mapa y el estado. Mientras la sala sigue abierta, se actualiza sola cada 5 segundos. Además tienes:

- **Administración:** el ID de la sala (**Copiar ID**), cuántos jugadores están conectados, **Actualizar** y **Cancelar sala**, que pide confirmación. Cancelar libera el servidor y no sanciona a nadie.
- **Servidor:** la IP y la contraseña de la sala, con **Conectar** y **Copiar connect**, para entrar a moderar.
- **Ver en CM League TV**, con la partida en vivo.
- **Banear** (el ícono al lado del ELO de cada jugador): abre el mismo baneo de Administración › Baneos, que vale en todos los servidores.

No ves el chat de la sala ni puedes reportar o elogiar desde ahí. Para volver a la lista, toca **Salas** arriba a la izquierda.

## Reportes y sanciones

- **Reportes:** están en Administración › Baneos, pestaña **Jugadores**. Ver [Revisar reportes de jugadores](/help/admin/reportes-matchmaking).
- Las sanciones de la cola y las exclusiones están en Administración › Baneos, pestaña **Matchmaking** (ver [Revisar y levantar sanciones del matchmaking](/help/moderador/sanciones-matchmaking)).

## Métricas

La pestaña **Métricas** resume: salas armadas, jugadas, porcentaje de canceladas y por qué (no aceptaron, no se conectaron, sin servidor, por un admin), abandonos, la espera promedio y la diferencia de ELO entre equipos.

## Aceptaciones

La pestaña **Aceptaciones** sirve para ver quién usa una extensión o un programa que acepta la partida solo. Para cada jugador muestra, en los últimos 7, 30 o 90 días:

| Columna | Qué es |
|---|---|
| **Aceptadas** | Cuántas partidas aceptó tocando **Aceptar**, y cuántas de esas en menos de 1,5 s. No entran el **Autoaceptar** de los VIP ni los reemplazos |
| **Mediana** | Lo que tarda normalmente, desde que se arma la sala |
| **Más rápida** | Su aceptación más rápida |
| **Dispersión** | Cuánto cambia de una vez a otra |
| **Antes de tiempo** | Cuántas veces tocó **Aceptar** antes de 0,8 s. Esas no cuentan: siguió sin aceptar |
| **Última** | Cuándo aceptó por última vez |

Una persona tarda distinto cada vez, casi siempre más de 2 segundos (con lo jugado hasta el 2026-11-20, nadie bajó de 1,25 s). Un programa tarda muy poco o siempre lo mismo. Por eso hay tres señales:

- **Antes de tiempo:** tocó **Aceptar** antes de 0,8 s alguna vez.
- **Muy rápido:** la mitad de las veces acepta en menos de 1,5 s (con 3 aceptadas o más).
- **Siempre igual:** tarda casi lo mismo cada vez, con menos de 0,5 s de diferencia (con 5 aceptadas o más).

Con **Solo con señales** ves solo a esos. Toca el título de una columna para ordenar por ella, y el nick para abrir su perfil.

> **Ojo:** las señales son para mirar, no sancionan. Si decides que alguien hace trampa, sanciónalo como siempre (exclusión del matchmaking o baneo). Un clic hecho por una extensión ya no acepta la partida, así que lo que se ve acá son sobre todo programas que llaman a la web directo.
