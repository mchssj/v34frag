# Clips en el launcher: guía de implementación

> Estado al 2026-11-28: **escrito y sin compilar.** En esta PC no hay Rust (CLAUDE.md: lo instala Daniel o va por GitHub Actions). Lo que se probó de verdad es ffmpeg con los mismos argumentos que arma el código (abajo). Sin commit, en el worktree `C:\Users\Agus\Documents\v34frag-clips`, rama `feat/launcher-clips` creada desde `origin/main` (`8f220040`), porque el `main` local está 26 commits atrás y tiene cambios sin commit.

## Archivos

| Archivo | Qué |
|---|---|
| `launcher/src-tauri/src/clips/mod.rs` | Nuevo: configuración, ciclo de la grabación con el juego, F8, bip, consola, comandos `clips_*` y protocolo `clip://` |
| `launcher/src-tauri/src/clips/media.rs` | Nuevo: argumentos de ffmpeg, prueba de codificador, anillo, armado, miniatura, recorte, descarga con SHA-256 |
| `launcher/src-tauri/src/clips/audio.rs` | Nuevo: WASAPI (proceso del juego, salida o micrófono), mezcla y reloj |
| `launcher/src-tauri/src/clips/console.rs` | Nuevo: kills, clutch, mapa y rachas desde `console.log` |
| `launcher/src-tauri/src/clips/library.rs` | Nuevo: índice, lista, nombres, Papelera, hora local |
| `launcher/local/clips.html` | Nuevo: ventana de Clips (galería y configuración) |
| `launcher/src-tauri/capabilities/clips.json` | Nuevo: comandos de la ventana `clips` |
| `launcher/src-tauri/src/lib.rs` | `mod clips`, estado, protocolo `clip`, bandeja, comandos, arranque y `RunEvent::Exit` |
| `launcher/src-tauri/src/status.rs` | **Clips** en el menú de la bandeja |
| `launcher/src-tauri/src/game.rs` | `GAME_WINDOW` visible para los clips y `set_param` (`-condebug`), con prueba |
| `launcher/src-tauri/build.rs` | Los 10 comandos nuevos |
| `launcher/src-tauri/Cargo.toml` | `sha2 = "0.10"` (ya estaba en `Cargo.lock`), `wasapi = "0.27"` (nuevo, del 2026-11-06) y funciones de `windows-sys` (también `Win32_System_Diagnostics_ToolHelp`, para la lista de procesos) |
| `launcher/src-tauri/resources/rnnoise-sh.rnnn` | Nuevo: el modelo de RNNoise para **Con IA** (291 KB, SHA-256 `70bb6685…fdec0`), de GregorR/rnnoise-models ("somnolent-hogwash-2018-09-01"); según su README, sin derechos de autor |
| `docs/manual/jugador/grabar-clips.md` | Nueva, **oculta** hasta publicar |
| `web/frontend/src/features/legal/pages/PrivacyPage.tsx`, `TermsPage.tsx`, `terms/privacidad.html`, `terms/terminos.html` | **Clips del launcher**, "En preparación" |

## Lo que se probó (2026-11-28, PC de Agus, RTX 2060)

Con el ffmpeg LGPL de BtbN (`N-129349-g67240ca40f-20261128`, SHA-256 `855ed7ea…68f0`, en el scratchpad de la sesión):

| Prueba | Resultado |
|---|---|
| `ddagrab` + `h264_nvenc` a 1080p60, anillo de segmentos de 2 s | Anda. CPU 0,23 %, RAM 89 MB, GPU 9 %, NVENC 23 % |
| Prueba de codificador (`probe_encoder`) | NVENC y Media Foundation andan; AMF y QSV fallan (no hay placa AMD ni Intel): el orden de reserva funciona |
| Tamaño del monitor del log de `ddagrab` | "1920x1080" |
| Audio por stdin (`f32le`, 48 kHz) con el video | Anda. Desfase de 21 ms |
| `concat` de los segmentos con nombres relativos | 0,3 s, sin recodificar |
| Miniatura y duración (`ffmpeg -i`) | Anda |
| Recorte sin recodificar | Anda (5,2 s de 2 a 7) |
| `scale_d3d11` y `scale_cuda` después de `ddagrab` | **No andan** en esta build: escalar va por la CPU (`hwdownload`) |
| Ventana `clips.html` con un launcher simulado (navegador del panel) | Galería, filtros, reproductor, configuración y guardado de opciones andan |
| Filtros del micrófono con voz del sintetizador de Windows más ruido blanco, rosa y de 50 Hz | Ruido de fondo de -32,6 a -52,5 dB (**Fuerte**) y -57,3 dB (**Con IA**), sin tocar la voz. Ver la tabla en la documentación |
| `arnndn` con el modelo `rnnoise-sh.rnnn` | Anda con voz. Con un tono puro también lo borra (no es habla): por eso se probó con voz |
| Grabación con 3 canales por stdin (`-ch_layout 3.0`), micrófono filtrado y mezclado (`asplit`, `pan`, `amix`, `alimiter`) y la captura real | Anda: video 1080p60 y AAC estéreo; el juego al nivel esperado (-35 dB para el tono de prueba) |
| `-ch_layout stereo` en la entrada en crudo | Anda |
| **Probar micrófono** (`original.wav` y `filtrada.wav` desde stdin) | Anda: ruido de -32,6 a -54,8 dB con **Con IA** y todo prendido |
| Cámara encima de la captura real, con una cámara simulada (`testsrc2` en tiempo real) en lugar de DirectShow | Anda: abajo a la derecha, espejada, a 30 fps. CPU 9,7 % y RAM 242 MB a 1080p60 |
| Lista de DirectShow en esta PC | Solo el micrófono USB: **no hay cámara** para probar una de verdad |
| Grafos con el reloj compartido (`RTCTIME`) y la entrada de audio sin análisis, con la captura real a `null` | Arrancan y graban, pero con el juego al frente dan **9-13 fps** (72 y 106 cuadros en 8 s): se descartó |
| La captura como entrada propia (`-f lavfi`), con el juego al frente, a `null` | 60 fps: 479 (estéreo), 478 (micrófono), 472 (cámara simulada) cuadros en 8 s |
| Prioridad de GPU de ffmpeg (`D3DKMTSetProcessSchedulingPriorityClass`) | No hizo falta: la captura sola ya daba 60 fps con el juego |
| Cortes de la captura con el juego abierto, 60 s | 2 cortes (`887a0026`) mientras Agus iba del juego a Chrome |
| Dos tramos sintéticos pegados sin recodificar, y sacar 2 s (`cut_ranges`) | 8,03 s → 6,00 s en 1,06 s, video y audio bien |
| Tira de miniaturas (`filmstrip`) | 2560x90, 16 cuadros |
| Timeline en la ventana (launcher simulado, video real) | Arrastrar las manijas, clic para ir, `I`/`O`, flechas, la tira, "Ver el recorte" y el recorte con inicio y fin |
| Desfase de audio con un destello y un clic | **Sin terminar**: Agus estaba jugando y la captura era el juego. La primera medición (antes del arreglo) dio ~0,9 s, sin estar seguro de haber detectado el destello |
| **Motor y editor de Clippy** (commit `f96feb6f`), en GitHub Actions | Compiló a la primera: pruebas de Rust, instalador (5,55 MB), "Abre y no se cierra" y "Configuración se guarda" en verde (corrida `46223769937`). **Falta probarlo con el juego** (F8, el editor, el renombre, la duración) |
| Ventana con apps, micrófonos, cámaras y las pruebas (launcher simulado) | Sumar y sacar apps, el juego fijo, la puerta que oculta su umbral, "Primero elige una cámara", elegir DroidCam y **Probar micrófono** andan |

**No se probó:** compilar; la ventana dentro del launcher; el protocolo `clip://` y el `Range`; WASAPI (audio del proceso del juego, de las apps elegidas, la salida y el micrófono, y la lista de sesiones de audio y de micrófonos); una cámara real o DroidCam por DirectShow (no hay en esta PC); la lista de procesos con `CreateToolhelp32Snapshot`; F8 con el juego en pantalla completa; `-condebug` y la lectura de `console.log` con ClientMod de verdad (que CS:S v34 escriba "X killed Y with arma." en la consola es lo esperable del motor, pero falta verlo); el anuncio de clutch en la consola; la Papelera; el "job" que cierra ffmpeg; un monitor que no sea el principal; el juego en pantalla completa exclusiva con `ddagrab` (con Windows 10 y 11 suele andar; si sale negro, ventana sin bordes).

Las pruebas de Rust (`cargo test`) se escribieron para `console.rs` (kills, clutch, mapa, nombre, rachas), `media.rs` (tamaños, filtros de video, argumentos con y sin micrófono y cámara, filtros del micrófono, grafo de la cámara, lista de DirectShow, lista de segmentos, logs), `audio.rs` (procesos raíz de las apps, reloj, canales, colas, silencio sin fuentes), `library.rs` (nombres, galería, índice), `mod.rs` (teclas, configuración, apps, cámara, qué reinicia la grabación, `Range`, `%`, WAV) y `game.rs` (`-condebug`). No se corrieron. Los strings de ffmpeg de las pruebas son los que se probaron a mano.

## Cómo seguir

1. **Compilar.** En una PC con Rust, o por GitHub Actions (necesita push de la rama, que no se hizo):
   ```bash
   cd launcher && pnpm install --frozen-lockfile && cargo test --manifest-path src-tauri/Cargo.toml && pnpm build
   ```
   `wasapi` es una descarga nueva de crates.io (y trae `windows` 0.62). Es lo más probable que pida ajustes de tipos: el código se escribió leyendo su fuente 0.27.0, sin compilarlo.
2. **Subir ffmpeg a R2:** el `ffmpeg.exe` de la build de arriba (`bin/ffmpeg.exe` de `https://github.com/BtbN/FFmpeg-Builds/releases/download/autobuild-2026-11-28-13-45/ffmpeg-N-129349-g67240ca40f-win64-lgpl.zip`; BtbN borra los autobuilds viejos) como `launcher/ffmpeg/ffmpeg-N-129349-lgpl.exe` en el bucket de `descargas.cmleague.lat` (`media::FFMPEG_URL`). Si se usa otro, cambiar `FFMPEG_URL` y `FFMPEG_SHA256`. Pesa 139 MB; conviene después una build recortada (solo `ddagrab`, `hwdownload`, `scale`, `format`, los 4 codificadores h264, `aac`, `segment`, `concat`, `mp4`, `mjpeg`), de unos 20 MB. Es LGPL: en la página del launcher hay que decir que se usa ffmpeg y dónde está su código.
3. **Probar con el juego:** prender los clips, abrir ClientMod, F8 en un partido; prender los automáticos, reabrir el juego y hacer un 3K contra bots (`bot_add`) en un servidor local; un clutch en un servidor de CMLeague. Además: **Probar micrófono** con cada supresión de ruido; sumar Discord en una llamada y Chrome con un video; una webcam y DroidCam, con **Probar cámara** y en un clip; desconectar la cámara y ver el aviso.
4. **Publicar** una versión del launcher (0.2.0) como dice `launcher/README.md`. Después:
   - sacar `oculta: true` de `docs/manual/jugador/grabar-clips.md`;
   - sumar **Clips** a "La bandeja" y un link a [Grabar tus clips](/help/jugador/grabar-clips) en `docs/manual/jugador/launcher.md`;
   - sacar las marcas "En preparación" de **Clips del launcher** en `/privacidad` y `/terminos` (las dos versiones);
   - desplegar la web y la API (el manual lo sirve la API);
   - publicar el changelog.

## Revertir

Todo es nuevo salvo los enganches. Para sacarlo: borrar `src/clips/`, `local/clips.html` y `capabilities/clips.json`, y deshacer los cambios de `lib.rs`, `status.rs`, `build.rs`, `game.rs` y `Cargo.toml`. En la PC de un jugador, apagar los automáticos saca `-condebug` de `clientmod.ini`. Si se desinstala el launcher con los automáticos prendidos, `-condebug` queda en `clientmod.ini` (no hace daño: solo guarda la consola en un archivo); se saca a mano de `Params=`.

## En qué se apartó del plan

- El plan se escribió después del prototipo, en la misma sesión (ver el aviso en `PLAN.md`).
- La escala por GPU no anduvo con `ddagrab` en esta build: monitores de más de 1080p y **720p** pasan la imagen por la CPU.
- La duración real de cada clip es la pedida redondeada hacia arriba a segmentos de 2 s, más hasta 2 s después de apretar la tecla (se espera a que termine el segmento en curso).
- Pedido por Agus durante la implementación (2026-11-28), después del plan: elegir el micrófono, sus filtros (supresión de ruido normal, fuerte y con IA, corte de graves, puerta, compresor y volumen) con **Probar micrófono**; grabar otras apps además del juego (que se graba siempre), con su volumen; y la cámara encima del clip (webcam, DroidCam, cámara virtual de OBS). "Selección de voz" se tomó como elegir el micrófono.
- Con micrófono, el audio va a ffmpeg en 3 canales en lugar de mezclado en el launcher, para filtrar solo la voz.
