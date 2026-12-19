---
titulo: Jugar con CMLeague Anticheat
resumen: Cuándo lo necesitas, instalarlo y vincularlo, jugar con ClientMod sin su EAC y qué hacer con cada código del servidor.
orden: 17
---

Los servidores de CMLeague pueden exigir **CMLeague Anticheat**, una aplicación para Windows que tienes que tener abierta mientras juegas. Si un servidor la exige y no la tienes, te avisa en el chat y te saca a los 20 segundos.

## Cuándo lo necesitas

El staff decide si el anticheat es obligatorio para todos o solo para algunas cuentas. Si es solo para algunas, lo necesitas cuando:

- **Tu cuenta es nueva:** hasta que completes cierta cantidad de partidas. En [Jugar](/play) te dice cuántas te faltan.
- **El staff lo decidió para tu cuenta.**

Si lo necesitas, en [Jugar](/play) te avisa y no puedes buscar partida hasta tenerlo abierto y vinculado. Si no lo necesitas, juegas sin él, y si lo abres igual, quedas protegido como el resto.

## Instalarlo y vincularlo

1. Bájalo desde [Anticheat](/anticheat), en el menú de la izquierda (también en el menú de tu cuenta y arriba en [Jugar](/play), con **Anticheat para Windows**), con **Descargar para Windows de 64 bits** (o **Descargar para Windows de 32 bits**, si tu Windows es de 32), y ábrelo: se instala solo. Windows te pide permiso de **administrador** cada vez que lo abres, igual que CM Launcher: toca **Sí**, porque sin eso no puede ver el juego. La primera vez te pide que aceptes los términos y la política de privacidad. Si Windows dice "Windows protegió tu PC", toca **Más información** y después **Ejecutar de todas formas**.
   Casi todas las PC son de 64 bits. Si no sabes cuál tienes, mira en **Configuración › Sistema › Información**, en **Tipo de sistema**. La de 32 bits no abre en un Windows de 64: te avisa que bajes la otra. Los links **Descargar CMLeague Anticheat** de [Jugar](/play) te llevan a esa página.
2. Toca **Vincular con cmleague.lat**. Se abre la web con un código: confírmalo con tu cuenta. Si no la ves, toca **Abrir la web otra vez**. Si tu PC no puede abrir el navegador, el anticheat te copia el link: pégalo en la barra de direcciones.
3. Listo. Desde ahí, ábrelo antes de jugar y déjalo abierto hasta terminar. Si dice **Todo listo para jugar**, puedes entrar al servidor.

Tiene que estar abierto **en la misma PC donde juegas**.

## Si todavía no vinculaste tu SteamID

Puedes vincular el anticheat con tu cuenta aunque todavía no tengas el SteamID: queda en tu cuenta y ya puedes buscar partida. El SteamID lo vinculas después, en tu primera partida.

El servidor sabe que el anticheat es tuyo por tu SteamID, así que tiene que estar vinculado a tu cuenta (ver [Vincular tu cuenta del juego](/help/jugador/vincular-steamid)). En CS:GO es tu cuenta de Steam y se vincula desde la web. En CS:S v34, si entras con uno que no lo está, por ejemplo en tu primera partida o desde otra PC, el servidor te avisa en el chat y tienes **90 segundos** desde que entraste para escribir el `!claim` que te muestra la sala. Apenas lo escribes, el servidor te vuelve a revisar. Si no lo escribes en ese tiempo, te saca con `AC-1`.

## ClientMod, sin su anticheat

En nuestros servidores se juega con ClientMod **con su anticheat (EAC) apagado**. Antes de abrir el juego, en CM Launcher deja **gris** el botón del anticheat: debajo de **Play** tiene que decir `Anticheat: Disabled` o `Anticheat: Not available` (las dos quieren decir que está apagado). Si está **azul** y dice `Anticheat: Enabled`, tócalo para apagarlo.

![CM Launcher con el botón del anticheat gris, a la izquierda de Play, y debajo el texto Anticheat: Not available](img/cm-launcher-anticheat.webp)

Si lo abriste con el EAC prendido, CMLeague Anticheat te lo dice con un aviso naranja. Cierra el juego, deja gris el botón del anticheat en CM Launcher (`Anticheat: Disabled` o `Not available`) y vuelve a abrirlo.

## La versión que pide cada juego

El anticheat se actualiza solo cuando no estás en una partida. Cada juego pide una versión mínima:

| Juego | Versión mínima |
|---|---|
| CS:S v34 | 0.7.1 |
| CS:GO | 0.7.3, la primera que reconoce CS:GO |

Si la tuya es anterior, en Jugar dice **Anticheat desactualizado** y no te deja buscar partida de ese juego. Descárgalo de nuevo con el enlace que aparece al lado. Si solo juegas CS:S v34 y tienes la 0.7.1, no tienes que hacer nada.

## Los códigos del servidor

Si el servidor te avisa o te saca, te da un código:

| Código | Qué hacer |
|---|---|
| `AC-0` | El servidor no pudo leer tu SteamID. Sal y vuelve a entrar |
| `AC-1` | Abre CMLeague Anticheat y revisa que esté vinculado y con conexión. Tiene que estar en la misma PC del juego. Si el servidor te pidió el `!claim`, vincula tu SteamID; en CS:GO, tu cuenta de Steam en Mi perfil › Vinculación |
| `AC-2` | Abre el juego con ClientMod (CM Launcher) en la misma PC donde está abierto el anticheat. En un servidor de CS:GO, abre CS:GO y cierra ClientMod: con los dos abiertos, el anticheat te avisa que dejes solo uno |
| `AC-3` | Cierra cualquier otro juego que corra como `hl2.exe` (por ejemplo, otro Counter-Strike: Source o Garry's Mod). Este te saca siempre |
| `AC-4` | Tu versión es anterior a la que pide ese juego: baja CMLeague Anticheat de nuevo desde la web |
| `AC-5` | Habla con el staff |
| `AC-6` | En CM Launcher, deja gris el botón del anticheat de ClientMod (EAC): debajo de **Play** tiene que decir `Anticheat: Disabled` o `Not available`. Después vuelve a abrir el juego |

> **Ojo:** si crees que te sacó por error, habla con el staff y dile el código.

Qué datos junta el anticheat y por cuánto tiempo los guarda está en la [política de privacidad](/privacidad).
