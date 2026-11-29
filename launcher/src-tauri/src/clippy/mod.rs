//! El motor de grabación y el editor de clips de Clippy (https://github.com/santiremedi/clippy, commit be07adf),
//! © Santiago Remedi, GPL-3.0-or-later. Graba en la RAM con DXGI Desktop Duplication y el codificador de la placa por
//! Media Foundation (sin ffmpeg), y su editor (egui) se abre como ventana aparte con `--editor`. Lo usa
//! `crate::clips`. Cambios: ver el aviso de cada archivo y launcher/NOTICE.md.
#![allow(dead_code, unused_imports, clippy::all)]

pub mod app;
pub mod clipcache;
pub mod config;
pub mod editor;
pub mod i18n;
pub mod log;
pub mod mf;
pub mod record;
pub mod ui_kit;
