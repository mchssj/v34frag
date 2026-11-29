// Basado en Clippy (https://github.com/santiremedi/clippy, commit be07adf), © Santiago Remedi, GPL-3.0-or-later.
// Modificado para el launcher de CMLeague el 2026-11-29: rutas dentro de `crate::clippy`, sin los modos de prueba,
// y sin el nombre "Clippy" en textos, carpetas y archivos (lo pide su licencia para versiones modificadas). Ver
// launcher/LICENSE y launcher/NOTICE.md.
//! Piezas de interfaz compartidas: estilo y widgets, ventanas nativas, íconos y sonidos.

pub mod icon;
pub mod sound;
pub mod theme;
pub mod watch;
pub mod window;
