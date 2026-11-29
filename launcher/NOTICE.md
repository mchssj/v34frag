# Licencia y código de terceros del launcher

El launcher de CMLeague (esta carpeta, `launcher/`) es software libre: se puede usar, estudiar, cambiar y redistribuir bajo la **GNU General Public License, versión 3 o posterior** (GPL-3.0-or-later). El texto completo está en [`LICENSE`](LICENSE). Pasó a GPL el 2026-11-29 (pedido de Agus) para incluir el motor de grabación y el editor de Clippy.

La licencia cubre el **código** del launcher. No da permiso para usar el nombre "CMLeague", sus logos ni su marca para identificar versiones modificadas. El resto del repositorio (la web, la API, el servidor, el agente del anticheat) son programas aparte y no cambian de licencia.

## Clippy

`src-tauri/src/clippy/` es código de **Clippy** (<https://github.com/santiremedi/clippy>, commit `be07adf`, versión 0.4.5), © Santiago Remedi, bajo GPL-3.0-or-later:

| Qué | Dónde |
|---|---|
| Grabación: captura con DXGI Desktop Duplication, conversión a NV12, codificador H.264 de Media Foundation, buffer en la RAM, audio por WASAPI, MP4 | `src-tauri/src/clippy/record/` |
| Editor de clips (egui): pistas, fundidos, velocidad, exportar | `src-tauri/src/clippy/editor/` |
| Estilo, ventanas, íconos y sonidos | `src-tauri/src/clippy/ui_kit/` |
| Media Foundation, caché de clips, configuración, idiomas, registro, títulos de ventana | `src-tauri/src/clippy/mf.rs`, `clipcache.rs`, `config.rs`, `i18n.rs`, `log.rs`, `app/mode.rs` |

**Cambios para CMLeague** (2026-11-29), anotados también al principio de cada archivo:

- Rutas dentro de `crate::clippy` y un `mod.rs` que los junta.
- Sin los modos de prueba (`devtools`), la bandeja, los ajustes, las actualizaciones ni los atajos globales de Clippy: eso lo hace el launcher.
- Sin el nombre "Clippy" en textos, carpetas y archivos, como pide su licencia para versiones modificadas: los clips se llaman `CMLeague_…`, los datos del motor van a `%APPDATA%\lat.cmleague.launcher\grabadora` y los clips a `Videos\CMLeague Clips`.
- `editor::media` es público, para leer la duración de un clip recién guardado.

Lo conecta con el launcher `src-tauri/src/clips/mod.rs` (`start_engine`, `engine_config`, `clips_open_editor`). El editor se abre con `CMLeague.exe --editor [archivo]`.

## Otras piezas

- **ffmpeg** (solo si el jugador prende la cámara o los filtros del micrófono): el build LGPL de BtbN, que el launcher baja de `descargas.cmleague.lat` la primera vez. Su código: <https://ffmpeg.org>.
- **Modelo de RNNoise** (`src-tauri/resources/rnnoise-sh.rnnn`), de <https://github.com/GregorR/rnnoise-models>: según su README, no está sujeto a derechos de autor.
- Las dependencias de Rust y de JavaScript tienen sus propias licencias (MIT, Apache-2.0 y similares, compatibles con la GPL-3.0), en `Cargo.lock` y `pnpm-lock.yaml`.

## Código fuente

El código de cada versión publicada del launcher está en este repositorio (<https://github.com/mchssj/v34frag>, carpeta `launcher/`).
