# Plan: clips en el launcher (como Medal)

> Planeación original. Estado: **propuesta**, pendiente de aprobación.
>
> Las decisiones las tomó Agus el 2026-11-28 respondiendo preguntas, antes de implementar. El plan se escribió por
> escrito después del prototipo, en la misma sesión (Agus se fue una hora y pidió avanzar "todo lo que se pueda"):
> lo que difiere de esta propuesta va en la guía de implementación.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Dónde vive | Dentro del launcher (Tauri), en una ventana propia **Clips** | Un solo programa; graba solo con el juego abierto |
| Cómo se graba | Anillo de video en la PC con la GPU (como Medal o ShadowPlay), sin inyectarse en el juego | Lo más liviano y compatible con el anticheat de CMLeague y el de ClientMod |
| Qué dispara un clip | Tecla (**F8** de fábrica) y, si el jugador lo prende, 3K/4K/ACE y clutch | Agus: "si es difícil, que solo lo active el jugador": los automáticos vienen apagados |
| Detección de los automáticos | Los dos caminos, sin conexión aparte: la consola del juego (`-condebug`) para las kills, y el anuncio de clutch de `csstv_qol` en el chat de los servidores de CMLeague (que también va a la consola) | 100 % local, sirve en cualquier servidor, y en los nuestros el clutch es exacto |
| Qué pasa con el clip | **Solo local**: `Videos\CMLeague Clips`. Sin subida | Agus: "solo quiero que sea local" |
| Calidad de fábrica | 30 s, hasta 1080p, 60 fps | Agus |
| Audio | El del juego de fábrica; micrófono opcional | Agus: "configurable, solo el juego por defecto" |
| Cuándo graba | Solo con ClientMod abierto, con un interruptor **Grabar clips** | Agus: "automático y con botón de encender/apagar" |
| Disco | Avisar al pasar 10 GB, sin borrar nada | Agus |
| Galería | Ver, borrar, recortar, favoritos, renombrar y filtrar por mapa y tipo | Agus |
| Aviso al guardar | Un sonido corto | Sin inyección no se puede dibujar encima del juego; y el anticheat marca las ventanas encima del juego (`overlay`) |
| ffmpeg | Se baja la primera vez que se prenden los clips, desde `descargas.cmleague.lat`, verificado con SHA-256 | El instalador del launcher no crece 140 MB para quien no use clips |
| Commit | Sin commit: queda en el worktree `v34frag-clips` (rama `feat/launcher-clips`, desde `origin/main`) | Agus |

## 1. El flujo completo

```mermaid
sequenceDiagram
    participant J as Jugador
    participant G as ClientMod
    participant L as Launcher
    participant F as ffmpeg
    participant W as Windows
    G-->>L: aparece la ventana "CS:S v34 ClientMod"
    L->>F: graba el anillo (ddagrab + NVENC/AMF/QSV/MF)
    W-->>F: imagen del monitor (Desktop Duplication)
    W-->>L: audio del proceso del juego (WASAPI)
    L->>F: audio por stdin
    F->>F: segmentos de 2 s, se reusan los nombres
    J->>L: F8 (o 3K/4K/ACE/clutch en console.log)
    L->>F: pega los últimos segmentos sin recodificar
    F-->>L: Videos\CMLeague Clips\fecha mapa tipo.mp4
    L-->>J: bip
```

## 2. Captura y codificación

- `ddagrab` de ffmpeg (Desktop Duplication de Windows): la imagen queda en la GPU. No abre el proceso del juego ni lo toca.
- Codificador: el primero que ande entre `h264_nvenc`, `h264_amf`, `h264_qsv` y `h264_mf`. Con NVENC y AMF la imagen no pasa por la CPU.
- Anillo de segmentos MPEG-TS de 2 s (`-f segment -segment_wrap`), con un cuadro clave por segmento. Guardar es un `concat` con `-c copy`.

## 3. Audio

- Captura del proceso del juego con WASAPI (`wasapi`, `new_application_loopback_client`), con el PID de la ventana del juego (sin abrir el proceso). Si falla, todo lo que suena en la PC.
- Micrófono opcional, mezclado en el launcher.
- Un reloj rellena con silencio para que el audio no se desfase del video.

## 4. Clips automáticos

- El launcher agrega `-condebug` a `Params=` de `clientmod.ini` (y lo saca al apagarlos), y lee `cstrike\console.log`.
- Kills del jugador (su `name` de `cstrike\cfg\config.cfg`): "Nombre killed Otro with arma.". 3 o más seguidas con menos de 20 s entre una y otra.
- Clutch: "[Tag] ¡Nombre ganó el clutch 1 vs N!" de `csstv_qol` (1 vs 2 o más).

## 5. La ventana de Clips

- Página local `launcher/local/clips.html`, con su capacidad propia (`capabilities/clips.json`).
- Los videos y miniaturas por un protocolo propio `clip://` que solo responde a esa ventana (la web no los lee).
- En la bandeja, **Clips**.

## 6. Requisitos antes de empezar

- Subir el ffmpeg a R2 (`launcher/ffmpeg/`) con el nombre y el hash del código.
- Compilar el launcher (GitHub Actions o una PC con Rust).

## 7. Orden de implementación

1. Probar a mano ffmpeg en una PC con el juego: captura, codificación, anillo, audio, armado, recorte.
2. Módulo `clips` del launcher: configuración, grabación, tecla, consola, galería y protocolo.
3. Ventana de Clips.
4. Manual del jugador, changelog, bitácora y pendientes.
5. Compilar, probar con el juego en una partida real y publicar.
