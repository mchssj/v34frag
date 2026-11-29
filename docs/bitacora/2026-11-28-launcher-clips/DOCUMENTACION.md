# Clips en el launcher: documentación

## Qué hace

Con **Grabar clips** prendido y ClientMod abierto, el launcher graba en un anillo los últimos segundos de la pantalla (30 s de fábrica, hasta 1080p y a 60 fps), con el audio del juego. Al apretar **F8** guarda esos segundos como un `.mp4` en `Videos\CMLeague Clips`, con un bip corto. Si el jugador lo prende, también guarda solo los 3K, 4K, ACE y clutches.

El jugador elige qué más se graba: otras apps (Discord, Chrome…), su micrófono (con supresión de ruido, puerta, compresor y una prueba para escucharse) y su cámara en una esquina (webcam, DroidCam, la cámara virtual de OBS). Todo queda en la PC: no se sube nada a ningún servidor. La ventana **Clips** (bandeja › **Clips**) tiene la galería (ver, recortar, renombrar, favoritos, filtrar por mapa y tipo, y borrar a la Papelera) y la configuración.

No toca el juego. La imagen sale de la duplicación de pantalla de Windows, el audio del servicio de audio de Windows y los eventos de la consola que escribe el juego. El launcher no abre el proceso del juego ni pone ventanas encima, que es lo que miran el anticheat de CMLeague (`handle_to_game`, `overlay`) y el de ClientMod.

```mermaid
flowchart LR
    G["ClientMod<br/>(ventana del juego)"] -. "título → PID<br/>(sin abrir el proceso)" .-> L
    W["Windows<br/>Desktop Duplication"] --> F["ffmpeg<br/>ddagrab + NVENC"]
    A["Windows<br/>audio del proceso"] --> L["Launcher<br/>(clips)"]
    L -- "audio por stdin" --> F
    F --> R[("Anillo<br/>segNN.ts de 2 s")]
    K["F8"] --> L
    C["console.log<br/>kills y clutch"] --> L
    L -- "concat sin recodificar" --> M[("Videos\CMLeague Clips<br/>.mp4 + miniatura")]
    M --> V["Ventana Clips<br/>(clip://)"]
```

## El motor de Clippy y la licencia (desde el 2026-11-29)

Pedido de Agus: usar el motor de grabación y el editor de **Clippy** (<https://github.com/santiremedi/clippy>, commit `be07adf`, versión 0.4.5, © Santiago Remedi, GPL-3.0-or-later). Por eso **el launcher pasa a GPL-3.0-or-later** (`launcher/LICENSE`, `launcher/NOTICE.md`, `license` en `Cargo.toml` y `package.json`). La licencia cubre el código del launcher, no la marca CMLeague, y no cambia la web, la API ni el servidor.

| Qué | Cómo |
|---|---|
| Código | `launcher/src-tauri/src/clippy/`: su grabadora (`record/`), su editor (`editor/`), `ui_kit/`, `mf.rs`, `clipcache.rs`, `config.rs`, `i18n.rs`, `log.rs` y `app/mode.rs`. Cada archivo dice de dónde viene y qué se cambió |
| Cambios | Rutas en `crate::clippy`; sin sus modos de prueba, bandeja, ajustes, actualizaciones ni atajos; sin el nombre "Clippy" en textos, carpetas y archivos (su licencia lo pide para versiones modificadas): clips `CMLeague_…`, datos en `%APPDATA%\lat.cmleague.launcher\grabadora`; `editor::media` público |
| Cuándo graba | **Por defecto, el motor de Clippy**: DXGI Desktop Duplication → D3D11 NV12 → H.264 de la placa por Media Foundation, con el buffer **en la RAM** (el máximo de segundos sale de la RAM de la PC: un cuarto, como mucho) y el audio en crudo por fuente, que mezcla y pasa a AAC al guardar. No hace falta bajar nada |
| Cuándo graba ffmpeg | Con la **cámara** o los **filtros del micrófono** (`clips::needs_ffmpeg`): ahí se usa lo de abajo, que necesita bajar ffmpeg |
| Configuración del motor | `clips::engine_config`: duración, fps, resolución (1080/720/monitor), bitrate (la misma tabla), volumen del juego, "otras apps" → **el escritorio entero menos el juego** (`desktop_audio`), micrófono (el mismo id de WASAPI), sonido al guardar. Se escribe en su `config.json`, de donde la lee el editor |
| Guardar | F8 y los automáticos llaman a `Recorder::save()`; al avisar `Saved`, el launcher lo renombra (fecha, mapa, tipo), lee la duración con `editor::media::probe`, saca la miniatura si hay ffmpeg y lo suma a la galería |
| Editor | El de Clippy (egui): pistas, fundidos, velocidad, imán, deshacer y exportar. Se abre en su propio proceso (`CMLeague.exe --editor [clip]`) desde **Abrir el editor** o **Editar en el editor**. Reemplaza a la timeline propia |
| Instalador | 5,55 MB (antes 3,64 MB): el editor suma ~1,9 MB |

**Lo que el motor de Clippy todavía no hace** (con ffmpeg sí): sacar del clip los ratos con Alt+Tab (el motor no se corta con los Alt+Tab, pero tampoco los saca), elegir apps sueltas (graba el escritorio entero menos el juego) y la miniatura de la galería.

## Consumo medido

En la PC de Agus (RTX 2060, 12 hilos, monitor 1920x1080), el 2026-11-28, con ffmpeg grabando el anillo a 1080p60 con NVENC:

| Qué | Cuánto |
|---|---|
| CPU de ffmpeg | 0,23 % del total |
| RAM de ffmpeg | 89 MB |
| GPU | 9 %, y 23 % del codificador NVENC (un chip aparte del que dibuja el juego) |
| Disco del anillo | ~60 MB fijos (18 segmentos de 2 s a 12 Mbit/s) |
| Guardar un clip | 0,3 s (pegar los segmentos, sin recodificar) |
| Un clip de 30 s | ~45 MB |

Con la imagen en la GPU no hay copia a la CPU. Escalar (monitor de más de 1080p, o **720p**) y los codificadores QSV y Media Foundation sí la pasan por la CPU (`hwdownload`): cuesta más, pero sigue siendo poco.

## La grabación

- **Cuándo:** desde el 2026-11-29 graba **toda la pantalla mientras el launcher está abierto y Grabar clips está prendido, con o sin el juego** (Agus: "que grabe toda la pantalla, no solo el clientmod"). F8 anda también sin el juego. El hilo de los clips mira cada 2 s si está la ventana `CS:S v34 ClientMod` (`FindWindowW`, el mismo título que usa `game_running`) solo para el audio del juego, que sale de su proceso: cuando el juego se abre o se cierra, ffmpeg se vuelve a arrancar enseguida con lo grabado hasta ahora (otro tramo). Antes grababa solo con el juego abierto.
- **Codificador:** se prueba en orden `h264_nvenc`, `h264_amf`, `h264_qsv` y `h264_mf` con 3 cuadros, y queda el primero que anda (por sesión y por monitor). La misma prueba da el tamaño del monitor ("with dimensions 1920x1080" del log de `ddagrab`).
- **Anillo:** `-f segment -segment_time 2 -segment_wrap N` en `%LOCALAPPDATA%\lat.cmleague.launcher\clips-anillo\`, con la lista `buf.csv` de los segmentos terminados. N es la duración del clip más 3 segmentos. Se vacía cada vez que arranca.
- **Si Windows corta la captura** (`AcquireNextFrame failed` en el log, `DXGI_ERROR_ACCESS_LOST`), `ddagrab` no se recupera solo. Pasa cada vez que el juego entra o sale de pantalla completa (un **Alt+Tab** con el juego en pantalla completa), cambia de resolución, aparece el UAC de CMLauncher, se bloquea la PC, o aparece una ventana "siempre arriba" de pantalla completa. Medido el 2026-11-28 en la PC de Agus: 2 cortes en 60 s mientras iba del juego a Chrome. El launcher vuelve a arrancar en 1 s (5 s si pasa más de 20 veces en un minuto), con el mismo codificador y el tamaño de ahora, y **lo grabado antes queda**: ver "Tramos".
  - Con la captura como entrada propia (`-f lavfi -i ddagrab`), el corte **no cierra ffmpeg**: sigue vivo con el audio solo y el segmento abierto no termina nunca. Pasó el 2026-11-29: los clips traían los 2 a 6 s de antes de que el juego pasara a pantalla completa (el escritorio con el launcher). Por eso el launcher también lee `ffmpeg.log` cada 2 s con ffmpeg vivo, y si dice `AcquireNextFrame failed` lo mata (el segmento a medias se descarta) y sigue como con un corte.
- **Prioridad de la captura (2026-11-29):** ffmpeg arranca con prioridad alta en el procesador y, en cuanto usa la placa, con la clase "realtime" del programador de la GPU (`D3DKMTSetProcessSchedulingPriorityClass`, como OBS; Windows la deja sin admin: probado en la PC de Agus). Con el motor de Clippy, la de la placa va al launcher. Sin esto, con ClientMod al frente (arranca con `-high`), los clips decían 120 fps pero tenían un cuadro nuevo cada 4 o 5 (unos 24 por segundo): `ddagrab` rellena con copias lo que no le llega a tiempo.
- **Si ffmpeg se corta por otra cosa**, la ventana muestra la primera línea del log que dice qué falló (`ffmpeg.log`), se vuelve a probar el codificador y se reintenta a los 30 s.
- **Si el launcher se cierra mal**, Windows cierra ffmpeg (está en un "job" con `KILL_ON_JOB_CLOSE`): no queda grabando solo. Al salir bien (**Salir**), se para con `RunEvent::Exit`.

| Calidad | Qué graba | Bitrate (60 fps) |
|---|---|---|
| **Hasta 1080p** (de fábrica) | El monitor tal cual si es de 1080p o menos; si es más grande, lo baja a 1080p | 12 Mbit/s |
| **720p** | Siempre a 720p | 8 Mbit/s |
| **Monitor completo** | El monitor tal cual | 20 Mbit/s por encima de 1080p |

A 30 fps, el 60 % de esos valores; a 120 fps, el 160 %. 120 fps solo sirve con un monitor de 120 Hz o más: con uno de 60 Hz, `ddagrab` repite cuadros (`dup_frames`) y el clip pesa más sin verse mejor.

> En esta build de ffmpeg, `scale_d3d11` y `scale_cuda` no aceptan la salida de `ddagrab`: por eso escalar pasa por la CPU.

## Tramos: grabar todo, también con Alt+Tab

Cada vez que ffmpeg arranca es un **tramo** nuevo, en su propia carpeta (`clips-anillo\<n>\`). Cuando Windows corta la captura, los tramos anteriores no se borran (los de los últimos 5 minutos y medio, hasta 40), y al guardar se toman los segmentos de todos los tramos que cubren los últimos N segundos, en orden. Lo que no se grabó entre un tramo y el otro (el segundo que tarda en volver) no está en el clip.

- **El reloj:** cada tramo anota en qué momento del reloj del launcher (`mono`) fue su segundo 0 (`wall0`): cada 250 ms el launcher mira `buf.csv`, y cuando aparece un segmento nuevo calcula "ahora menos su fin"; se queda con el menor.
- Solo se pegan tramos con el mismo tamaño, codificador y fps (así el .mp4 se arma sin recodificar). Si el juego cambió de resolución, el clip tiene solo lo grabado con la resolución de ahora.
- Cuando se abre o se cierra el juego, sigue como con un corte (otro tramo). Cuando se cambia la configuración, se empieza de cero.

## Sacar lo que no es el juego

Con **Sacar lo que no es el juego** (prendido de fábrica), el launcher mira cada 250 ms si la ventana del juego está al frente (`GetForegroundWindow`), y anota cada cambio. Sin el juego abierto no se saca nada. Al guardar, los ratos con el juego atrás de 1 s o más se sacan del clip (`media::keep_ranges` y `clip_keep`) y el clip se recodifica sin ellos (`trim`/`atrim` y `concat` de ffmpeg, con el mismo codificador). Sin Alt+Tab no se recodifica nada. Probado con dos tramos sintéticos: 8 s, sacando 2 s, en 1,06 s.

## Audio y video sincronizados, a los fps pedidos

Antes el audio sonaba ~0,5 s tarde (Agus, 2026-11-28: "disparo y tarda como 0.5 segundos en sonar"). El video contaba su tiempo desde su primer cuadro y el audio desde la primera muestra que mandaba el launcher, que llegaba antes: ffmpeg tarda en iniciar la captura y el codificador, y además juntaba audio para "analizar" la entrada (`probesize` y `analyzeduration` de fábrica).

- **Primer intento (commit `df36d503`, descartado):** los dos tomaban el tiempo de `RTCTIME` (el momento en que llegaban al filtro) con `aresample`. Con el juego al frente, los clips salían a 9-13 fps (Agus, 2026-11-29: "los clips ahora se guardan en 20fps"): la captura iba en el mismo grafo que el audio, y el hilo del grafo, esperando audio, no le pedía cuadros a la captura. Medido con el juego al frente: 72 y 106 cuadros en 8 s; la captura sola, 479.
- **Ahora:** la captura es una **entrada propia** de ffmpeg (`-f lavfi -i ddagrab=…`), con su propio hilo y el tiempo de `ddagrab` (el de cada captura). El audio va en otra entrada (y, con micrófono, en otro grafo), sin análisis previo (`-probesize 32 -analyzeduration 0 -fflags nobuffer`). Medido con la captura real: 479, 478 y 472 cuadros en 8 s (estéreo, con micrófono, con cámara simulada).
- **El reanclaje:** el audio lleva el tiempo de su contador de muestras. Al arrancar, ffmpeg no lee stdin hasta que empieza a grabar, y la escritura del launcher se queda esperando. Si una escritura tarda 30 ms o más en los primeros 8 s, el launcher vuelve a arrancar su reloj en ese momento (cuando ffmpeg empieza a leer, que es cuando arranca la captura) y descarta lo capturado mientras tanto (`audio::run`, prueba `reancla_cuando_ffmpeg_arranca`). Lo que queda de diferencia es lo que entra en el pipe antes de esa espera (unos milisegundos).
- **Falta medirlo con el juego:** la prueba con un destello en pantalla y un clic en el audio no se pudo hacer porque Agus estaba jugando.

## Guardar un clip

1. **F8** o la tecla elegida. Se elige apretándola en la ventana (**Cambiar**): F1 a F24, Insert, Delete, Home, End, PageUp, PageDown, Pause, ScrollLock, el teclado numérico, la rueda y los botones laterales del mouse (Mouse3, Mouse4 y Mouse5), y letras y números solo combinados con Ctrl, Alt o Shift (solos se apretarían jugando). Se guarda como `Ctrl+Alt+Shift+Tecla` (`Hotkey::parse`). Se lee con `GetAsyncKeyState` cada 50 ms, con sus modificadores: no se "roba" la tecla al juego ni se instala un hook de teclado. Solo funciona con el juego abierto.
2. Se espera a que termine el segmento en curso (hasta 2 s) y se toman los que cubren los últimos N segundos.
3. `ffmpeg -f concat … -c copy -movflags +faststart` al `.mp4`, y la miniatura de la mitad del clip en `.miniaturas\`.
4. Nombre: `fecha hora mapa tipo.mp4` (por ejemplo `2026-11-28 19-55-09 de_dust2 4K.mp4`). El mapa sale de la web (si está en una partida del matchmaking) o de la línea "Map: …" de la consola.
5. El bip (dos tonos de 150 ms, un WAV generado en memoria con `PlaySoundW`).
6. Si la carpeta pasa el límite (10 GB de fábrica), un aviso de Windows, una vez por sesión. No se borra nada.

## Clips automáticos

Vienen apagados. Al prender **3K, 4K y ACE** o **Clutch**, el launcher agrega `-condebug` a `Params=` de `clientmod.ini` (y anota que lo puso él). Al apagar los dos, lo saca si lo había puesto él. Con `-condebug` el juego escribe su consola en `cstrike\console.log`, que el launcher lee desde el final cada 250 ms.

| Evento | Línea de la consola | Regla |
|---|---|---|
| Kill | `Nombre killed Otro with ak47.` | El nombre es el `name` de `cstrike\cfg\config.cfg`. Una línea de chat empieza con "Nombre :", así que no se puede fingir escribiendo en el chat |
| 3K, 4K, ACE | Kills del jugador seguidas | Menos de 20 s entre una y otra (la consola no dice cuándo empieza la ronda). Se guarda 4 s después de la última, por si llega otra |
| Clutch | `[CMLeague] ¡Nombre ganó el clutch 1 vs 3!` | El anuncio de `csstv_qol` en los servidores de CMLeague (`csstv_qol_clutch 1`). Solo líneas que empiezan con `[`; 1 vs 2 o más. Si coincide con un multikill, queda un solo clip, el del clutch |

```mermaid
stateDiagram-v2
    [*] --> Nada
    Nada --> Racha: kill
    Racha --> Racha: kill (< 20 s)
    Racha --> Nada: > 20 s sin kills
    Racha --> Pendiente: 3.ª kill
    Pendiente --> Pendiente: otra kill (4K, ACE)
    Nada --> Pendiente: clutch 1 vs 2+
    Pendiente --> Guardado: 4 s sin kills
    Guardado --> Nada
```

## Audio

```mermaid
flowchart LR
    G["Juego<br/>(siempre)"] --> M["Launcher<br/>mezcla con el volumen"]
    A["Apps elegidas<br/>Discord, Chrome…"] --> M
    MI["Micrófono"] --> C3["Canal 3"]
    M --> C12["Canales 1 y 2"]
    C12 --> F["ffmpeg"]
    C3 --> F
    F --> FI["Filtros del micrófono"]
    FI --> MX["amix + limitador"]
    F --> MX
    MX --> AAC["AAC 160 kbit/s"]
```

- **Juego (siempre, Agus 2026-11-28):** captura del audio de un proceso con WASAPI (Windows 10 2004 o más nuevo), con el PID de la ventana del juego (`GetWindowThreadProcessId`, sin abrir el proceso; la captura la hace el servicio de audio de Windows). Si no se puede, todo lo que suena en la PC (loopback de la salida predeterminada); ahí ya están las apps.
- **Otras apps:** el jugador elige `.exe` de la lista de las que usan el audio (sesiones de audio de las salidas de Windows). Cada 5 s el launcher busca sus procesos en la lista de Windows (`CreateToolhelp32Snapshot`, sin abrirlos) y captura los procesos "raíz" de cada una (Discord y Chrome tienen muchos procesos, y la captura de un proceso incluye a sus hijos). Las que se abren durante la partida se suman y las que se cierran se sacan. El `.exe` del juego (`CMLauncher.exe`) nunca se suma como app: saldría dos veces.
- **Volúmenes:** juego y apps, de 0 a 200 %, aplicados en el launcher al mezclar.
- **Micrófono:** el elegido o el predeterminado de Windows. Va solo en el tercer canal, para que ffmpeg le aplique los filtros antes de mezclarlo con el juego.
- **Reloj:** Windows no manda nada mientras no suena nada. El launcher cuenta las muestras contra el reloj y rellena con silencio, así el audio dura lo mismo que el video. Si una fuente se adelanta más de 200 ms, se descarta lo viejo. Se manda a ffmpeg por stdin como PCM float de 32 bits a 48 kHz: estéreo sin micrófono, o 3 canales (`-ch_layout 3.0`) con micrófono.
- En las pruebas, audio y video quedaron alineados con 21 ms de diferencia.

### Filtros del micrófono

En este orden (`media::mic_chain`), y al final, ya mezclado, un limitador (`alimiter` a 0,95) para que nada sature:

| Filtro | ffmpeg | De fábrica |
|---|---|---|
| Cortar graves | `highpass=f=90` | Sí |
| Supresión de ruido **Normal** | `afftdn=nr=12:nf=-50:tn=1` | Sí |
| Supresión de ruido **Fuerte** | `afftdn=nr=24:nf=-40:tn=1` | – |
| Supresión de ruido **Con IA** | `arnndn` (RNNoise, modelo "somnolent-hogwash" para voz grabada) y después `afftdn` normal | – |
| Puerta de ruido | `agate`, umbral de -70 a -10 dB (de fábrica -40 dB), ratio 10, 3 ms de ataque y 200 ms de salida | Sí |
| Compresor | `acompressor`, umbral 0,125, ratio 3, makeup 2 | Sí |
| Volumen | `volume`, de 0 a 200 % | 100 % |

Medido el 2026-11-28 con voz del sintetizador de Windows (System.Speech) más ruido blanco, ruido rosa (ventilador) y zumbido de 50 Hz, en los tramos sin voz:

| Cadena | Ruido de fondo | Voz |
|---|---|---|
| Sin filtros | -32,6 dB | -14,9 dB |
| Graves + **Normal** | -43,4 dB | -15,1 dB |
| Graves + **Fuerte** + puerta + compresor | -52,5 dB | -18,0 dB |
| Graves + **Con IA** + puerta + compresor | -57,3 dB | -18,0 dB |
| Lo que hace **Probar micrófono** con **Con IA** y todo prendido | -54,8 dB | – |

El orden importa: con el compresor antes de la puerta, el compresor subía el ruido de fondo y la puerta no lo cortaba (-35 dB).

El modelo de RNNoise (`resources/rnnoise-sh.rnnn`, 291 KB, de GregorR/rnnoise-models; según su README, sin derechos de autor) va adentro del launcher (`include_bytes!`) y se escribe al lado de donde corre ffmpeg, así su ruta no lleva `:` ni `\`.

**Probar micrófono** graba 5 s con el micrófono elegido (WASAPI) y guarda `original.wav` y `filtrada.wav` en `%LOCALAPPDATA%\lat.cmleague.launcher\clips-prueba\`, para escucharlos en la ventana (`clip://localhost/prueba/…`).

## Cámara

- Cualquier cámara que Windows muestre por DirectShow: webcam, **DroidCam**, la cámara virtual de OBS, Iriun… La lista sale de `ffmpeg -list_devices true -f dshow -i dummy`, y se guarda el "nombre alternativo" de cada una (la ruta del dispositivo, que no cambia y no lleva `:`).
- Va encima del juego en una esquina (abajo o arriba, a la derecha o a la izquierda), de 10 a 40 % del ancho (de fábrica 20 %), espejada o no, a 30 fps.
- Con cámara, la imagen del juego pasa por la CPU (`hwdownload` y `overlay`): en este ffmpeg no hay superposición por GPU para la captura de Windows. Medido a 1080p60 con una cámara simulada: **9,7 % de CPU** (contra 0,23 % sin cámara) y 242 MB de RAM.
- Si la cámara elegida no está al arrancar la grabación, se graba sin ella y la ventana lo avisa.
- **Probar cámara** saca un cuadro (`camara.jpg`).
- Una webcam la puede usar un programa a la vez: si la tiene Discord u OBS, la prueba lo dice.

## La galería

| Acción | Cómo |
|---|---|
| Ver | Reproductor HTML con los videos por `clip://` (en Windows, `http://clip.localhost/<archivo>`), con `Range` para adelantar |
| Renombrar y favorito | En `%LOCALAPPDATA%\lat.cmleague.launcher\clips.json` (el archivo no cambia de nombre) |
| Recortar | En la **timeline**: la tira de miniaturas del clip (16 cuadros, `clips_filmstrip`, guardada en `.miniaturas\<clip>.tira.jpg`), las marcas de tiempo, la posición y dos manijas para el inicio y el fin. Se arrastran las manijas (el video muestra ese cuadro), se hace clic para ir a un momento, `I` y `O` ponen el inicio y el fin, `Espacio` reproduce, las flechas mueven un cuadro (con Shift, 1 s) y **Ver el recorte** reproduce solo lo que queda. El recorte es exacto al cuadro (se recodifica con el mismo codificador) y se guarda como un clip nuevo; el original queda |
| Borrar | A la Papelera de reciclaje (`SHFileOperationW` con `FOF_ALLOWUNDO`), con confirmación |
| Filtrar | Por tipo (con la tecla, 3K, 4K, ACE, clutch, favoritos) y por mapa |
| Abrir carpeta | `Videos\CMLeague Clips` en el Explorador |

Los clips copiados a mano a la carpeta aparecen igual, como "con la tecla" y sin mapa.

## Seguridad

- **La web no ve los clips.** `clip://` responde solo a la ventana `clips` (`webview_label`); a cualquier otra, 403. Los comandos `clips_*` están solo en `capabilities/clips.json`, para esa ventana.
- **Solo archivos de la carpeta de clips:** nombres terminados en `.mp4`, sin `/`, `\`, `:` ni `..`, también después de decodificar el `%`.
- **ffmpeg** se baja una sola vez desde `descargas.cmleague.lat` y no se usa si su SHA-256 no es el del código (`FFMPEG_SHA256`). Se vuelve a verificar al arrancar cada sesión.
- **`clientmod.ini`:** solo se agrega o se saca `-condebug` en `Params=`, en bytes, sin tocar lo demás.
- **Apps:** solo nombres de `.exe` (sin carpetas, sin repetir, hasta 20). El launcher no abre ningún proceso, ni del juego ni de las apps: los encuentra en la lista de procesos de Windows.
- **Cámara:** solo una de la lista de Windows; un nombre con `:` o `"` (que DirectShow leería como otra entrada) no se usa. **Probar cámara** revisa que esté en la lista.
- **Pruebas:** `clip://localhost/prueba/` sirve solo `original.wav`, `filtrada.wav` y `camara.jpg`, y solo a la ventana de Clips.

## Configuración

`%APPDATA%\lat.cmleague.launcher\clips-ajustes.json`, solo desde la ventana Clips:

| Opción | De fábrica |
|---|---|
| Grabar clips | No (al prenderlo se baja ffmpeg) |
| Duración del clip | 30 s (de 10 s a 5 min) |
| Calidad | Hasta 1080p |
| Cuadros por segundo | 60 (30, 60 o 120) |
| Monitor | 1 (el principal) |
| Tecla para guardar | F8 (se elige apretándola) |
| Sonido al guardar | Sí |
| Sacar lo que no es el juego | Sí |
| Audio del juego | Siempre (volumen 100 %) |
| Otras apps | Ninguna (volumen 100 %) |
| Micrófono | No (el predeterminado de Windows, volumen 100 %) |
| Supresión de ruido | Normal |
| Cortar graves, puerta de ruido (-40 dB) y compresor | Sí |
| Cámara | No (abajo a la derecha, 20 %, espejada) |
| 3K, 4K y ACE | No |
| Clutch | No |
| Avisar al pasar | 10 GB |

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Puede grabar clips desde el launcher: F8, automáticos, galería | [`jugador/grabar-clips.md`](../../manual/jugador/grabar-clips.md) (oculta hasta publicar la versión del launcher), [`jugador/launcher.md`](../../manual/jugador/launcher.md) (la bandeja) |
| Capitán, organizador, moderador, admin, streamer, dueño de un servidor externo | Nada | – |

## Términos y privacidad

CMLeague no guarda ni publica nada nuevo: los clips, su configuración y la consola del juego quedan en la PC del jugador. Pero `/privacidad` decía que el launcher "no lee tus otros programas ni archivos", y con los clips graba la pantalla y el audio, lee `console.log` y `config.cfg` y deja `-condebug` en `clientmod.ini`. Se agregó, con la marca **En preparación** hasta publicar la versión del launcher que los trae:

| Página | Qué se agregó |
|---|---|
| `/privacidad` (`PrivacyPage.tsx` y `terms/privacidad.html`), "Launcher de escritorio" | "salvo los del juego que usan los clips" y el párrafo **Clips del launcher**: qué graba (la pantalla y el juego; las otras apps, el micrófono y la cámara solo si se eligen), qué lee, que queda en la PC y que la primera vez baja ffmpeg de `descargas.cmleague.lat` |
| `/terminos`, "Launcher de escritorio" | **El código del launcher**: es GPL-3.0 por Clippy (de Santiago Remedi); se puede usar, estudiar, cambiar y compartir según esa licencia, sin usar la marca CMLeague |
| `/privacidad`, **Clips del launcher** (2026-11-29) | Graba en la memoria; sin cámara ni filtros, "otras apps" graba todo menos el juego; la grabadora guarda su configuración y un registro técnico; ffmpeg solo para la cámara o los filtros |
| `/terminos` (`TermsPage.tsx` y `terms/terminos.html`), "Launcher de escritorio" | **Clips del launcher**: quedan en la PC, y quien comparte un clip es responsable de lo que muestra, incluidas las voces de otras personas del juego o de las apps que graba (una llamada de Discord) |

Si algún día se suben clips a la web, eso vuelve a cambiar `/privacidad`.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Módulo de clips: configuración, ciclo de la grabación, tecla, consola, comandos y `clip://` | `launcher/src-tauri/src/clips/mod.rs` |
| ffmpeg: argumentos, codificador, anillo, armado, recorte, descarga | `launcher/src-tauri/src/clips/media.rs` |
| Audio del juego y del micrófono | `launcher/src-tauri/src/clips/audio.rs` |
| Lectura de la consola: kills, clutch, mapa, rachas | `launcher/src-tauri/src/clips/console.rs` |
| Galería: índice, lista, Papelera, nombres | `launcher/src-tauri/src/clips/library.rs` |
| `-condebug` en `clientmod.ini` | `launcher/src-tauri/src/game.rs` (`set_param`) |
| Ventana de Clips | `launcher/local/clips.html` |
| Permisos de la ventana | `launcher/src-tauri/capabilities/clips.json` |
| Comandos declarados | `launcher/src-tauri/build.rs` |
| Bandeja (**Clips**) | `launcher/src-tauri/src/status.rs` |
| Registro, protocolo y cierre | `launcher/src-tauri/src/lib.rs` |
