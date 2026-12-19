---
titulo: Servidores y sus usos
resumen: Dar de alta un servidor, su token y su licencia, para qué se usa (torneos, PCW, matchmaking) y el HUD para streamers.
orden: 1
---

Los servidores se manejan en Administración › [Servidores y ELO](/admin/servers), pestaña **Servidores**. Arriba ves cuántos están en línea, las licencias por vencer y lo que hay por revisar.

## Dar de alta un servidor

1. Toca **Nuevo servidor**.
2. Completa los datos:
   - **Nombre público** (de 2 a 40 caracteres), por ejemplo "CM League #4". Lo ve todo el mundo: el inicio, la sala de la partida y los avisos. Usa siempre un nombre genérico.
   - **Nombre interno** (opcional, de 2 a 60), por ejemplo "flow" o "MVZG": cómo lo llamamos nosotros. Solo se ve en Administración, y el buscador de la lista también lo encuentra.
   - **Mostrar en el inicio**: si sale en "Ahora en los servidores" de la página de inicio. Viene prendido.
   - **Dirección para conectarse**, la que usa el botón **Conectar**. Solo la ven los jugadores de la sala o de la partida, los moderadores y los admins: el inicio no la muestra.
   - **Modo** y **Región**.
   - **Juego**: **CS:S v34** o **CS:GO**. Una sala solo toma un servidor de su juego, y el servidor solo acepta partidas de su juego. Ver **Servidores de CS:GO**, más abajo.
   - **Puerto de SourceTV**. El botón **Ver en TV** solo les sale al soporte, a los moderadores, a los admins y a los streamers, porque muestra la IP del servidor.
   - **Licencia vence**: la fecha hasta la que el servidor puede subir partidas.
3. Guarda. La web genera el **token** del servidor y las líneas para pegar.
4. Pega esas líneas en `cfg/sourcemod/csstv_reporter.cfg` del servidor y cambia de mapa.

Si es un servidor de otra persona, el detalle te da también lo necesario para su build licenciado (ver la sección **Dueño de un servidor externo** de la ayuda).

> **Ojo:** el token es la llave del servidor para subir partidas. No lo pegues en Discord ni en ningún lado público. Si se filtra, genera uno nuevo.

## El detalle de un servidor

Toca un servidor de la lista para ver sus datos, la licencia, el token, la IP permitida y sus últimas partidas. Desde ahí:

- **Guardar** cambios en sus datos.
- **Generar token nuevo:** el viejo deja de andar. Reemplázalo en el `csstv_reporter.cfg` y cambia de mapa.
- **Revocar** el servidor: deja de poder subir partidas. Un servidor con partidas no se borra: se revoca.
- **Mostrar en el inicio:** apágalo en los servidores que ya no se usan pero conservan sus partidas (los históricos). Siguen con su nombre en las partidas viejas, pero no salen en la página de inicio. En la lista llevan la marca **Oculto en el inicio**.

La lista se filtra por **En línea**, **Con avisos** y **Revocados**.

## Usos del servidor

En **Usos del servidor** marcas para qué sirve cada uno:

| Uso | Qué hace |
|---|---|
| **Torneos** | Aparece en **Iniciar la partida** de los organizadores |
| **PCW** | Lo toma la fila de PCW cuando los dos equipos están listos |
| **Matchmaking** | Recibe las salas de la cola |

Un servidor libre sirve para cualquiera de sus usos: el primero que lo pide se lo queda hasta terminar. La sección muestra si está libre, con una sala, reservado, en vivo o sin consultar.

## Servidores de CS:GO

Un servidor de CS:GO se da de alta igual que uno de v34, con **Juego › CS:GO**. En la lista, los que no son de v34 llevan el nombre de su juego.

- El juego de un servidor se cambia desde su detalle. No se puede si ya tiene partidas de otro juego (para no mezclar el ELO) ni si tiene una sala abierta; en ese caso no se guarda ningún otro cambio que hayas hecho en el formulario.
- Los modos de CS:GO del matchmaking están apagados hasta que haya un servidor de CS:GO. Se prenden en Administración › **Matchmaking**, en los modos de la cola: hasta que no estén ahí, los jugadores no ven CS:GO en **Jugar**.
- El ELO de CS:GO es aparte del de v34. Cada temporada cierra una tabla por juego, con su propio reinicio (ver [Temporadas](/help/admin/temporadas)).
- En Administración › **Servidores y ELO**, el resumen de arriba, la lista, las demos, los ajustes y los mixes por revisar son del juego elegido arriba. Ver [ELO y mixes](/help/admin/elo-y-mixes).

## Habilitar o deshabilitar un juego

En la pestaña **Juegos** prendes o apagas cada juego. **CS:S v34** siempre queda habilitado; el interruptor de **CS:GO** se puede cambiar.

1. Toca el interruptor del juego.
2. Lee lo que va a pasar y toca **Habilitar** o **Deshabilitar**.

Mientras un juego está **deshabilitado**:

- Sale apagado, con la marca "Deshabilitado", en el selector de juego de arriba. Quien lo tenía elegido pasa solo a CS:S v34, y vuelve a CS:GO cuando lo habilitas.
- Nadie puede buscar partida en sus modos. Al deshabilitarlo, se saca de la cola a quien estaba buscando. Las salas y las partidas que ya empezaron siguen hasta el final.
- Su tienda no vende, no deja poner ni ajustar cuchillos, guantes y skins, ni guardar o usar presets. La pestaña **CS:GO** de la Tienda y del Inventario sale apagada. Lo comprado se conserva.
- Tú, como admin, lo puedes seguir eligiendo arriba para preparar sus servidores, sus modos y el matchmaking antes de abrirlo. La tienda y la cola te lo rechazan igual.
- Los servidores de juego no se tocan.

Al cambiarlo se avisa a todos en la campana y en **Pendientes** de Para ti ("Ya se puede jugar CS:GO" o "Se deshabilitó CS:GO por ahora"). Sale como máximo **un aviso de cada tipo por juego y por día**: si lo prendes y lo apagas diez veces en un día, se manda un aviso de habilitado y uno de deshabilitado. Al guardar, la web te dice si se avisó o si ese día ya se había avisado. Quien apagó las **Novedades** en sus preferencias no recibe estos avisos.

## HUD para streamers

En el detalle del servidor, **HUD para streamers** prende el HUD de OBS para ese servidor:

1. Elige el **puerto del relay** y prende el HUD.
2. Genera la clave y toca **Copiar líneas**.
3. Pega esas líneas en el `csstv_hud.cfg` del servidor. El relay lo toma en 30 segundos.

La sección dice si están llegando datos y cuántos streamers lo están transmitiendo. **Sacar el HUD** lo apaga: el relay deja de atender ese servidor y los streamers que lo transmitían quedan sin datos.

Quién puede transmitir se decide en [Usuarios, roles y fichas](/help/admin/usuarios-y-fichas).
