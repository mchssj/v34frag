//! Clips (como Medal o ShadowPlay): con los clips prendidos y ClientMod abierto, el launcher graba los últimos
//! segundos de la pantalla en un anillo, y **F8** (o un 3K, 4K, ace o clutch, si el jugador lo prende) los guarda como
//! un .mp4 en `Videos\CMLeague Clips`. Todo queda en la PC: no se sube nada.
//!
//! No toca el juego: la imagen sale de la duplicación de pantalla de Windows, el audio del servicio de audio y los
//! eventos de la consola que escribe el juego (`-condebug`). No abre el proceso del juego ni pone ventanas encima, que
//! es lo que miran el anticheat de CMLeague y el de ClientMod.
//!
//! Plan y decisiones: `docs/bitacora/2026-11-28-launcher-clips/PLAN.md`.

pub mod audio;
pub mod console;
pub mod library;
pub mod media;

use std::io::{Read, Seek, SeekFrom};
use std::path::{Path, PathBuf};
use std::process::{Child, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};

/// La configuración de los clips (en la PC, `clips-ajustes.json`). Solo la cambia la ventana de Clips.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct ClipSettings {
    /// Grabar toda la pantalla mientras el launcher está abierto, con o sin el juego. Apagado de fábrica.
    pub enabled: bool,
    /// Segundos de cada clip (10 a 300: hasta 5 minutos).
    pub seconds: u32,
    /// `1080` (de fábrica: el monitor, hasta 1080p), `720` o `native` (el monitor tal cual).
    pub resolution: String,
    /// 30, 60 o 120.
    pub fps: u32,
    /// El audio del juego. Se graba siempre que haya audio (ver `has_audio`); esto solo queda por compatibilidad con
    /// la configuración de antes.
    pub game_audio: bool,
    /// Volumen del juego, en % (0 a 200).
    pub game_volume: u32,
    /// Otras apps que se graban además del juego (`.exe`: `Discord.exe`, `chrome.exe`…).
    pub apps: Vec<String>,
    /// Volumen de esas apps, en %.
    pub apps_volume: u32,
    /// El micrófono.
    pub mic: bool,
    /// Qué micrófono (id de Windows); sin él, el predeterminado.
    pub mic_device: Option<String>,
    /// Volumen del micrófono, en %.
    pub mic_volume: u32,
    /// Supresión de ruido: `off`, `normal`, `fuerte` o `ia` (RNNoise).
    pub mic_noise: String,
    /// Cortar los graves (golpes al escritorio, zumbido).
    pub mic_highpass: bool,
    /// Puerta de ruido y su umbral en dB (de -70 a -10).
    pub mic_gate: bool,
    pub mic_gate_db: i32,
    /// Compresor (empareja lo que se dice bajo con lo que se grita).
    pub mic_compressor: bool,
    /// La cámara encima del juego.
    pub camera: bool,
    /// Qué cámara (nombre alternativo de DirectShow) y su nombre para mostrar.
    pub camera_device: Option<String>,
    pub camera_name: Option<String>,
    /// `abajo-der`, `abajo-izq`, `arriba-der` o `arriba-izq`.
    pub camera_position: String,
    /// Ancho, en % del video (10 a 40).
    pub camera_size: u32,
    /// Espejada.
    pub camera_mirror: bool,
    /// Tecla para guardar un clip (`F8` de fábrica).
    pub hotkey: String,
    /// Guardar solo los 3K, 4K y ace (lee la consola del juego).
    pub auto_multikill: bool,
    /// Guardar solo los clutch de 1 vs 2 o más (el anuncio de los servidores de CMLeague).
    pub auto_clutch: bool,
    /// Un sonido corto al guardar.
    pub sound: bool,
    /// Sacar del clip lo que no fue el juego (los Alt+Tab de 1 s o más).
    pub cut_alt_tab: bool,
    /// Avisar cuando la carpeta pasa estos GB (no borra nada).
    pub disk_warn_gb: u32,
    /// Monitor que se graba (0 = el principal).
    pub monitor: u32,
    /// Si el launcher agregó `-condebug` a clientmod.ini (para sacarlo solo si lo puso él).
    pub condebug_added: bool,
}

impl Default for ClipSettings {
    fn default() -> Self {
        Self {
            enabled: false,
            seconds: 30,
            resolution: "1080".into(),
            fps: 60,
            game_audio: true,
            game_volume: 100,
            apps: Vec::new(),
            apps_volume: 100,
            mic: false,
            mic_device: None,
            mic_volume: 100,
            mic_noise: "normal".into(),
            mic_highpass: true,
            mic_gate: true,
            mic_gate_db: -40,
            mic_compressor: true,
            camera: false,
            camera_device: None,
            camera_name: None,
            camera_position: "abajo-der".into(),
            camera_size: 20,
            camera_mirror: true,
            hotkey: "F8".into(),
            auto_multikill: false,
            auto_clutch: false,
            sound: true,
            cut_alt_tab: true,
            disk_warn_gb: 10,
            monitor: 0,
            condebug_added: false,
        }
    }
}

impl ClipSettings {
    /// Lo que no tenga sentido vuelve a un valor válido.
    fn normalized(mut self) -> Self {
        self.seconds = self.seconds.clamp(10, 300);
        if !matches!(self.resolution.as_str(), "1080" | "720" | "native") {
            self.resolution = "1080".into();
        }
        if !matches!(self.fps, 30 | 60 | 120) {
            self.fps = 60;
        }
        match Hotkey::parse(&self.hotkey) {
            Ok(k) => self.hotkey = k.name(),
            Err(_) => self.hotkey = "F8".into(),
        }
        self.disk_warn_gb = self.disk_warn_gb.clamp(1, 2000);
        self.monitor = self.monitor.min(7);
        self.game_volume = self.game_volume.min(200);
        self.apps_volume = self.apps_volume.min(200);
        self.mic_volume = self.mic_volume.min(200);
        // Solo nombres de .exe: sin carpetas, sin repetir, hasta 20.
        let mut apps: Vec<String> = Vec::new();
        for a in self.apps.iter().map(|a| a.trim()) {
            let ok = a.len() <= 80
                && a.to_ascii_lowercase().ends_with(".exe")
                && !a.contains(['/', '\\', ':'])
                && a.chars().all(|c| !c.is_control());
            if ok && !apps.iter().any(|x| x.eq_ignore_ascii_case(a)) && apps.len() < 20 {
                apps.push(a.to_string());
            }
        }
        self.apps = apps;
        self.mic_device = self.mic_device.filter(|d| !d.is_empty() && d.len() <= 300);
        if !matches!(self.mic_noise.as_str(), "off" | "normal" | "fuerte" | "ia") {
            self.mic_noise = "normal".into();
        }
        self.mic_gate_db = self.mic_gate_db.clamp(-70, -10);
        // La cámara se elige de la lista de Windows: lo que llegue con caracteres que ffmpeg leería como otra
        // opción (`:` separa video y audio en DirectShow) no se usa.
        self.camera_device = self.camera_device.filter(|d| !d.is_empty() && d.len() <= 400 && !d.contains(':') && !d.contains('"'));
        if self.camera_device.is_none() {
            self.camera = false;
        }
        if !matches!(self.camera_position.as_str(), "abajo-der" | "abajo-izq" | "arriba-der" | "arriba-izq") {
            self.camera_position = "abajo-der".into();
        }
        self.camera_size = self.camera_size.clamp(10, 40);
        self
    }

    /// Siempre se graba el audio del juego (Agus, 2026-11-28).
    fn has_audio(&self) -> bool {
        true
    }

    fn mic_filters(&self) -> media::MicFilters {
        media::MicFilters {
            noise: self.mic_noise.clone(),
            highpass: self.mic_highpass,
            gate: self.mic_gate,
            gate_db: self.mic_gate_db,
            compressor: self.mic_compressor,
            volume: self.mic_volume as f32 / 100.0,
        }
    }

    fn camera_config(&self) -> Option<media::Camera> {
        let device = self.camera_device.clone().filter(|_| self.camera)?;
        Some(media::Camera { device, position: self.camera_position.clone(), size_pct: self.camera_size, mirror: self.camera_mirror })
    }

    /// Lo que, si cambia, obliga a volver a arrancar la grabación.
    fn recording_key(&self) -> String {
        let mut s = self.clone();
        s.enabled = false;
        s.hotkey.clear();
        s.auto_multikill = false;
        s.auto_clutch = false;
        s.sound = false;
        s.cut_alt_tab = false;
        s.disk_warn_gb = 0;
        s.condebug_added = false;
        s.camera_name = None;
        serde_json::to_string(&s).unwrap_or_default()
    }
}

/// La tecla (o combinación) para guardar un clip: `F8`, `Alt+F10`, `Ctrl+Shift+K`, `Mouse5`… La ventana de Clips la
/// toma apretándola.
#[derive(Debug, Clone, PartialEq)]
pub struct Hotkey {
    pub ctrl: bool,
    pub alt: bool,
    pub shift: bool,
    /// Nombre de la tecla (`F8`, `K`, `Num5`, `Mouse5`…) y su código virtual de Windows.
    pub key: String,
    pub vk: i32,
}

/// Código virtual de Windows de cada tecla que se puede usar.
fn key_vk(k: &str) -> Option<(String, i32)> {
    let up = k.trim().to_ascii_uppercase();
    if let Some(n) = up.strip_prefix('F').and_then(|f| f.parse::<i32>().ok()) {
        return (1..=24).contains(&n).then(|| (format!("F{n}"), 0x70 + n - 1));
    }
    if let Some(n) = up.strip_prefix("NUM").and_then(|f| f.parse::<i32>().ok()) {
        return (0..=9).contains(&n).then(|| (format!("Num{n}"), 0x60 + n));
    }
    if up.len() == 1 {
        let c = up.as_bytes()[0];
        if c.is_ascii_uppercase() || c.is_ascii_digit() {
            return Some((up.clone(), c as i32));
        }
    }
    let (name, vk) = match up.as_str() {
        "INSERT" => ("Insert", 0x2D),
        "DELETE" => ("Delete", 0x2E),
        "HOME" => ("Home", 0x24),
        "END" => ("End", 0x23),
        "PAGEUP" => ("PageUp", 0x21),
        "PAGEDOWN" => ("PageDown", 0x22),
        "PAUSE" => ("Pause", 0x13),
        "SCROLLLOCK" => ("ScrollLock", 0x91),
        "MOUSE3" => ("Mouse3", 0x04),
        "MOUSE4" => ("Mouse4", 0x05),
        "MOUSE5" => ("Mouse5", 0x06),
        _ => return None,
    };
    Some((name.to_string(), vk))
}

impl Hotkey {
    /// `Ctrl+Alt+Shift+Tecla`, en cualquier orden y sin importar mayúsculas.
    pub fn parse(s: &str) -> Result<Hotkey, String> {
        let mut k = Hotkey { ctrl: false, alt: false, shift: false, key: String::new(), vk: 0 };
        let parts: Vec<&str> = s.split('+').map(|p| p.trim()).filter(|p| !p.is_empty()).collect();
        let Some((last, mods)) = parts.split_last() else { return Err("Elige una tecla.".into()) };
        for m in mods {
            match m.to_ascii_lowercase().as_str() {
                "ctrl" | "control" => k.ctrl = true,
                "alt" => k.alt = true,
                "shift" | "mayús" => k.shift = true,
                _ => return Err(format!("No conozco la tecla «{m}».")),
            }
        }
        let (key, vk) = key_vk(last).ok_or_else(|| format!("No se puede usar «{last}». Prueba con F1 a F24, una combinación con Ctrl, Alt o Shift, o un botón lateral del mouse."))?;
        // Una letra o un número solos se apretarían jugando (y la tecla no se le saca al juego): con Ctrl, Alt o Shift sí.
        if key.len() == 1 && !(k.ctrl || k.alt || k.shift) {
            return Err(format!("«{key}» sola la usas jugando: combínala con Ctrl, Alt o Shift, o usa F1 a F24 o un botón del mouse."));
        }
        k.key = key;
        k.vk = vk;
        Ok(k)
    }

    pub fn name(&self) -> String {
        let mut s = String::new();
        if self.ctrl {
            s.push_str("Ctrl+");
        }
        if self.alt {
            s.push_str("Alt+");
        }
        if self.shift {
            s.push_str("Shift+");
        }
        s.push_str(&self.key);
        s
    }

    /// Si está apretada ahora (la tecla y sus modificadores).
    pub fn down(&self) -> bool {
        const VK_SHIFT: i32 = 0x10;
        const VK_CONTROL: i32 = 0x11;
        const VK_MENU: i32 = 0x12;
        key_down(self.vk)
            && (!self.ctrl || key_down(VK_CONTROL))
            && (!self.alt || key_down(VK_MENU))
            && (!self.shift || key_down(VK_SHIFT))
    }
}

fn config_file(app: &tauri::AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join("clips-ajustes.json"))
}

pub fn load(app: &tauri::AppHandle) -> ClipSettings {
    config_file(app)
        .and_then(|f| std::fs::read(f).ok())
        .and_then(|b| serde_json::from_slice::<ClipSettings>(&b).ok())
        .unwrap_or_default()
        .normalized()
}

fn save(app: &tauri::AppHandle, s: &ClipSettings) -> Result<(), String> {
    let f = config_file(app).ok_or("No encontré dónde guardar la configuración de los clips.")?;
    if let Some(d) = f.parent() {
        std::fs::create_dir_all(d).map_err(|e| format!("No pude guardar la configuración: {e}."))?;
    }
    std::fs::write(f, serde_json::to_vec_pretty(s).map_err(|e| e.to_string())?).map_err(|e| format!("No pude guardar la configuración: {e}."))
}

/// `Videos\CMLeague Clips`.
pub fn clips_dir(app: &tauri::AppHandle) -> Option<PathBuf> {
    app.path().video_dir().ok().map(|d| d.join("CMLeague Clips"))
}

fn data_dir(app: &tauri::AppHandle) -> Option<PathBuf> {
    app.path().app_local_data_dir().ok()
}

fn ffmpeg_path(app: &tauri::AppHandle) -> Option<PathBuf> {
    data_dir(app).map(|d| d.join("ffmpeg").join("ffmpeg.exe"))
}

fn buffer_dir(app: &tauri::AppHandle) -> Option<PathBuf> {
    data_dir(app).map(|d| d.join("clips-anillo"))
}

fn index_file(app: &tauri::AppHandle) -> Option<PathBuf> {
    data_dir(app).map(|d| d.join("clips.json"))
}

/// El reloj de los clips: segundos desde que arrancó el launcher. Con él se ubican los segmentos de cada tramo y los
/// momentos en que el juego estuvo al frente.
pub fn mono() -> f64 {
    static START: std::sync::OnceLock<Instant> = std::sync::OnceLock::new();
    START.get_or_init(Instant::now).elapsed().as_secs_f64()
}

/// Un tramo de grabación: lo que grabó un ffmpeg desde que arrancó hasta que se cortó (Alt+Tab con el juego en
/// pantalla completa, cambio de resolución) o se paró. Cuando Windows corta la captura, los tramos anteriores quedan y
/// al guardar se pegan con el de ahora (Agus, 2026-11-28: "que grabe todo el juego, si se altabea que también").
#[derive(Clone, Debug, PartialEq)]
pub struct Tramo {
    pub id: u32,
    pub dir: PathBuf,
    /// Tamaño del video, codificador y fps: solo se pegan tramos iguales (si no, el .mp4 sin recodificar sale roto).
    pub size: (u32, u32),
    pub encoder: String,
    pub fps: u32,
    pub kbps: u32,
    /// `mono()` en el segundo 0 de su grabación. Se mide al ver aparecer cada segmento (el menor de todos).
    pub wall0: Option<f64>,
}

/// Los segmentos de un tramo: (ruta dentro del anillo, inicio, fin) en el reloj `mono`.
pub fn tramo_segments(t: &Tramo) -> Vec<(String, f64, f64)> {
    let Some(w) = t.wall0 else { return vec![] };
    media::parse_segment_list(&std::fs::read_to_string(t.dir.join("buf.csv")).unwrap_or_default())
        .into_iter()
        .map(|seg| (format!("{}/{}", t.id, seg.file), w + seg.start, w + seg.end))
        .collect()
}

/// Los segmentos que cubren los últimos `seconds` antes de `until` (todo en el reloj `mono`), en orden.
pub fn pick_window(segs: &[(String, f64, f64)], until: f64, seconds: u32) -> Vec<(String, f64, f64)> {
    let from = until - seconds as f64;
    let mut v: Vec<(String, f64, f64)> = segs.iter().filter(|s| s.2 > from + 0.5 && s.1 < until + 0.25).cloned().collect();
    v.sort_by(|a, b| a.1.total_cmp(&b.1));
    v
}

/// Qué partes del clip (en segundos del clip, que es la suma de sus segmentos) se dejan: las que tuvieron el juego al
/// frente. Lo que no se grabó entre dos tramos ya no está en el clip.
pub fn clip_keep(segs: &[(String, f64, f64)], fg: &[(f64, bool)], min_gap: f64) -> Vec<(f64, f64)> {
    let (Some(first), Some(last)) = (segs.first(), segs.last()) else { return vec![] };
    let keep_wall: Vec<(f64, f64)> =
        media::keep_ranges(first.1, last.2, fg, min_gap).into_iter().map(|(a, b)| (a + first.1, b + first.1)).collect();
    let mut out: Vec<(f64, f64)> = Vec::new();
    let mut offset = 0.0;
    for (_, ws, we) in segs {
        for &(a, b) in &keep_wall {
            let (x, y) = (a.max(*ws), b.min(*we));
            if y - x > 0.01 {
                let (cx, cy) = (offset + x - ws, offset + y - ws);
                match out.last_mut() {
                    Some(l) if (cx - l.1).abs() < 0.05 => l.1 = cy,
                    _ => out.push((cx, cy)),
                }
            }
        }
        offset += we - ws;
    }
    out
}

struct Recorder {
    child: Child,
    stop: Arc<AtomicBool>,
    tramo: Tramo,
    /// El juego del que se graba el audio (0: sin el juego abierto). Si cambia, se vuelve a arrancar.
    pid: u32,
    /// Si ya tiene la prioridad alta en la placa (`boost_child`).
    boosted: bool,
}

impl Recorder {
    fn stop(mut self) {
        self.stop.store(true, Ordering::Relaxed);
        // Sin audio, "q" por stdin; con audio, el hilo del audio cierra stdin al parar. Los segmentos son descartables,
        // así que si no termina en 3 s se corta.
        if let Some(mut stdin) = self.child.stdin.take() {
            use std::io::Write;
            let _ = stdin.write_all(b"q");
        }
        for _ in 0..30 {
            if matches!(self.child.try_wait(), Ok(Some(_))) {
                return;
            }
            std::thread::sleep(Duration::from_millis(100));
        }
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

#[derive(Default)]
struct Inner {
    rec: Option<Recorder>,
    /// Codificador que anduvo y tamaño del monitor, por monitor.
    encoder: Option<(u32, String, (u32, u32))>,
    /// ffmpeg bajado y con el hash correcto. Se revisa de nuevo solo si el archivo cambió (`ffmpeg_seen`): así, si
    /// aparece después de una descarga fallida, se usa sin cerrar el launcher.
    ffmpeg_ok: Option<bool>,
    ffmpeg_seen: Option<(u64, Option<std::time::SystemTime>)>,
    /// "Bajando ffmpeg: 45 %".
    download: Option<String>,
    error: Option<String>,
    /// No reintentar la grabación hasta este momento (después de un error).
    retry_at: Option<Instant>,
    /// Cuándo se cortó la captura de Windows en el último minuto (para avisar solo si se corta seguido).
    capture_losses: Vec<Instant>,
    /// Volver a medir el tamaño de la pantalla al próximo arranque (después de un corte de la captura).
    recheck_size: bool,
    saving: bool,
    last_saved: Option<String>,
    disk_warned: bool,
    /// El mapa que se vio en la consola.
    console_map: Option<String>,
    /// Un aviso que no es un error (por ejemplo, "se graba sin la cámara").
    notice: Option<String>,
    /// Probando el micrófono ahora.
    mic_testing: bool,
    /// Los tramos anteriores de esta sesión de juego (el de ahora está en `rec`).
    tramos: Vec<Tramo>,
    next_tramo: u32,
    /// El próximo arranque sigue los tramos anteriores (después de un corte de la captura).
    keep_ring: bool,
    /// Cuándo el juego pasó a estar (o dejó de estar) al frente: (`mono`, al frente).
    fg: Vec<(f64, bool)>,
    /// El motor de Clippy, grabando cuando no hace falta ffmpeg, y la configuración con la que arrancó.
    engine: Option<crate::clippy::record::recorder::Recorder>,
    engine_key: String,
    /// Con qué codifica el motor ("placa de video (NVIDIA)", "procesador").
    engine_device: Option<String>,
    /// El clip que se pidió (tipo y etiqueta), hasta que el motor avise que lo guardó.
    engine_pending: Option<(String, String)>,
}

#[derive(Default)]
pub struct Clips {
    inner: Mutex<Inner>,
}

/// Ventana del juego y su proceso, sin abrir el proceso: el título de la ventana (el mismo que usa `game_running`).
#[cfg(windows)]
pub fn game_window_pid() -> Option<u32> {
    use windows_sys::Win32::UI::WindowsAndMessaging::{FindWindowW, GetWindowThreadProcessId};
    let title: Vec<u16> = crate::game::GAME_WINDOW.encode_utf16().chain(std::iter::once(0)).collect();
    let hwnd = unsafe { FindWindowW(std::ptr::null(), title.as_ptr()) };
    if hwnd.is_null() {
        return None;
    }
    let mut pid = 0u32;
    unsafe { GetWindowThreadProcessId(hwnd, &mut pid) };
    (pid != 0).then_some(pid)
}

#[cfg(not(windows))]
pub fn game_window_pid() -> Option<u32> {
    None
}

/// Si la tecla está apretada ahora.
#[cfg(windows)]
fn key_down(vk: i32) -> bool {
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::GetAsyncKeyState;
    (unsafe { GetAsyncKeyState(vk) } as u16 & 0x8000) != 0
}

#[cfg(not(windows))]
fn key_down(_vk: i32) -> bool {
    false
}

/// Dos tonos cortos que suben (WAV en memoria, 16 bits mono a 44,1 kHz).
pub fn beep_wav() -> Vec<u8> {
    let rate = 44_100u32;
    let mut samples: Vec<i16> = Vec::new();
    for (freq, ms) in [(1200.0f32, 60u32), (1600.0, 90)] {
        let n = rate * ms / 1000;
        for i in 0..n {
            let t = i as f32 / rate as f32;
            // Subida y bajada suaves para que no haga "click".
            let env = (i.min(n - i) as f32 / (rate as f32 * 0.008)).min(1.0);
            samples.push((f32::sin(t * freq * std::f32::consts::TAU) * env * 0.22 * i16::MAX as f32) as i16);
        }
    }
    let data_len = (samples.len() * 2) as u32;
    let mut w = Vec::with_capacity(44 + data_len as usize);
    w.extend_from_slice(b"RIFF");
    w.extend_from_slice(&(36 + data_len).to_le_bytes());
    w.extend_from_slice(b"WAVEfmt ");
    w.extend_from_slice(&16u32.to_le_bytes());
    w.extend_from_slice(&1u16.to_le_bytes());
    w.extend_from_slice(&1u16.to_le_bytes());
    w.extend_from_slice(&rate.to_le_bytes());
    w.extend_from_slice(&(rate * 2).to_le_bytes());
    w.extend_from_slice(&2u16.to_le_bytes());
    w.extend_from_slice(&16u16.to_le_bytes());
    w.extend_from_slice(b"data");
    w.extend_from_slice(&data_len.to_le_bytes());
    for s in samples {
        w.extend_from_slice(&s.to_le_bytes());
    }
    w
}

#[cfg(windows)]
fn play_beep() {
    use windows_sys::Win32::Media::Audio::PlaySoundW;
    static WAV: std::sync::OnceLock<Vec<u8>> = std::sync::OnceLock::new();
    let wav = WAV.get_or_init(beep_wav);
    const SND_ASYNC: u32 = 0x0001;
    const SND_NODEFAULT: u32 = 0x0002;
    const SND_MEMORY: u32 = 0x0004;
    unsafe { PlaySoundW(wav.as_ptr() as *const u16, std::ptr::null_mut(), (SND_MEMORY | SND_ASYNC | SND_NODEFAULT) as _) };
}

#[cfg(not(windows))]
fn play_beep() {}

/// Mete a ffmpeg en un "job" que Windows cierra con el launcher: si el launcher se cierra mal, ffmpeg no queda
/// grabando solo.
#[cfg(windows)]
fn kill_with_launcher(child: &Child) {
    use std::os::windows::io::AsRawHandle;
    use windows_sys::Win32::System::JobObjects::{
        AssignProcessToJobObject, CreateJobObjectW, JobObjectExtendedLimitInformation, SetInformationJobObject,
        JOBOBJECT_EXTENDED_LIMIT_INFORMATION,
    };
    static JOB: std::sync::OnceLock<usize> = std::sync::OnceLock::new();
    let job = *JOB.get_or_init(|| unsafe {
        let job = CreateJobObjectW(std::ptr::null(), std::ptr::null());
        if job.is_null() {
            return 0;
        }
        let mut info: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = std::mem::zeroed();
        const JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE: u32 = 0x2000;
        info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE as _;
        SetInformationJobObject(
            job,
            JobObjectExtendedLimitInformation,
            &info as *const JOBOBJECT_EXTENDED_LIMIT_INFORMATION as *const core::ffi::c_void,
            std::mem::size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as u32,
        );
        job as usize
    });
    if job != 0 {
        unsafe { AssignProcessToJobObject(job as _, child.as_raw_handle() as _) };
    }
}

#[cfg(not(windows))]
fn kill_with_launcher(_child: &Child) {}

/// Prioridad alta para la captura, como OBS: en la placa de video (la clase "realtime" del programador de la GPU, que
/// Windows deja sin admin) y en el procesador. Sin esto, con el juego al frente (ClientMod arranca con `-high`) la
/// captura llegaba tarde y `ddagrab` rellenaba con copias: el clip decía 120 fps y se veía a unos 24 (PC de Agus,
/// 2026-11-29). La de la placa solo se puede poner cuando el proceso ya usa la placa: `false` si todavía no.
#[cfg(windows)]
fn boost_capture(process: *mut core::ffi::c_void) -> bool {
    #[link(name = "gdi32")]
    extern "system" {
        fn D3DKMTSetProcessSchedulingPriorityClass(process: *mut core::ffi::c_void, priority: i32) -> i32;
    }
    #[link(name = "kernel32")]
    extern "system" {
        fn SetPriorityClass(process: *mut core::ffi::c_void, class: u32) -> i32;
    }
    const HIGH_PRIORITY_CLASS: u32 = 0x80;
    const GPU_REALTIME: i32 = 5;
    const GPU_HIGH: i32 = 4;
    unsafe {
        SetPriorityClass(process, HIGH_PRIORITY_CLASS);
        D3DKMTSetProcessSchedulingPriorityClass(process, GPU_REALTIME) == 0
            || D3DKMTSetProcessSchedulingPriorityClass(process, GPU_HIGH) == 0
    }
}

#[cfg(windows)]
fn boost_child(child: &Child) -> bool {
    use std::os::windows::io::AsRawHandle;
    boost_capture(child.as_raw_handle() as _)
}

#[cfg(not(windows))]
fn boost_child(_child: &Child) -> bool {
    true
}

/// El motor de Clippy graba dentro del launcher: la prioridad de la placa va al launcher (solo la de la placa: el
/// procesador queda como está).
#[cfg(windows)]
fn boost_self_gpu() {
    #[link(name = "gdi32")]
    extern "system" {
        fn D3DKMTSetProcessSchedulingPriorityClass(process: *mut core::ffi::c_void, priority: i32) -> i32;
    }
    let me = -1isize as *mut core::ffi::c_void;
    unsafe {
        if D3DKMTSetProcessSchedulingPriorityClass(me, 5) != 0 {
            D3DKMTSetProcessSchedulingPriorityClass(me, 4);
        }
    }
}

#[cfg(not(windows))]
fn boost_self_gpu() {}

/// El mapa de la partida: el que cuenta la web (matchmaking) o el último que se vio en la consola.
fn current_map(app: &tauri::AppHandle) -> Option<String> {
    let web = app.state::<crate::status::Shared>().status.lock().unwrap().map.clone().filter(|m| !m.is_empty());
    web.or_else(|| app.state::<Clips>().inner.lock().unwrap().console_map.clone())
}

fn start_recording(app: &tauri::AppHandle, s: &ClipSettings, pid: u32) -> Result<Recorder, String> {
    let ffmpeg = ffmpeg_path(app).ok_or("No encontré ffmpeg.")?;
    let base = buffer_dir(app).ok_or("No encontré dónde grabar.")?;
    // Después de un corte de la captura se siguen los tramos de antes (los de los últimos 5 minutos y medio); si no, el
    // anillo empieza vacío.
    let (id, kept) = {
        let state = app.state::<Clips>();
        let mut i = state.inner.lock().unwrap();
        if std::mem::take(&mut i.keep_ring) {
            let now = mono();
            i.tramos.retain(|t| tramo_segments(t).last().is_some_and(|l| l.2 > now - 330.0));
            let n = i.tramos.len();
            if n > 40 {
                i.tramos.drain(..n - 40);
            }
        } else {
            i.tramos.clear();
        }
        i.next_tramo += 1;
        (i.next_tramo, i.tramos.iter().map(|t| t.id).collect::<Vec<u32>>())
    };
    if let Ok(entries) = std::fs::read_dir(&base) {
        for e in entries.flatten() {
            let keep = e.file_name().to_str().and_then(|n| n.parse::<u32>().ok()).is_some_and(|n| kept.contains(&n));
            if !keep {
                let p = e.path();
                let _ = if p.is_dir() { std::fs::remove_dir_all(&p) } else { std::fs::remove_file(&p) };
            }
        }
    }
    let dir = base.join(id.to_string());
    std::fs::create_dir_all(&dir).map_err(|e| format!("No pude crear la carpeta del anillo: {e}."))?;

    let cached = app.state::<Clips>().inner.lock().unwrap().encoder.clone().filter(|(m, _, _)| *m == s.monitor);
    let recheck = std::mem::take(&mut app.state::<Clips>().inner.lock().unwrap().recheck_size);
    let (encoder, monitor) = match cached {
        // Después de un corte de la captura (el juego cambió de resolución): el mismo codificador, con el tamaño de
        // ahora. Si la prueba falla porque la captura sigue cortada, el tamaño de antes.
        Some((m, e, size)) if recheck => {
            let size = media::probe_encoder(&ffmpeg, &e, s.monitor).unwrap_or(size);
            app.state::<Clips>().inner.lock().unwrap().encoder = Some((m, e.clone(), size));
            (e, size)
        }
        Some((_, e, size)) => (e, size),
        None => {
            let found = media::ENCODERS.iter().find_map(|e| media::probe_encoder(&ffmpeg, e, s.monitor).map(|size| (e.to_string(), size)));
            let (e, size) = found.ok_or(
                "No encontré cómo grabar en esta PC: ni la placa de video (NVIDIA, AMD o Intel) ni Windows dejaron codificar el video.",
            )?;
            app.state::<Clips>().inner.lock().unwrap().encoder = Some((s.monitor, e.clone(), size));
            (e, size)
        }
    };
    let audio = s.has_audio();
    let mic = s.mic.then(|| s.mic_filters());
    if mic.as_ref().is_some_and(|m| m.uses_rnnoise()) {
        media::write_rnnoise(&dir)?;
    }
    // La cámara elegida, si sigue conectada (si no, se graba sin ella y se avisa).
    let mut camera = s.camera_config();
    let camera_missing = camera.as_ref().is_some_and(|c| !media::list_cameras(&ffmpeg).iter().any(|(_, alt)| alt == &c.device));
    {
        let state = app.state::<Clips>();
        let mut i = state.inner.lock().unwrap();
        if camera_missing {
            camera = None;
            i.notice = Some(CAMERA_MISSING.into());
        } else if i.notice.as_deref() == Some(CAMERA_MISSING) {
            i.notice = None;
        }
    }
    let out_size = media::output_size(monitor, &s.resolution);
    let tramo = Tramo {
        id,
        dir: dir.clone(),
        size: out_size,
        encoder: encoder.clone(),
        fps: s.fps,
        kbps: media::bitrate_kbps(out_size.1, s.fps),
        wall0: None,
    };
    let plan = media::RecordPlan {
        monitor_idx: s.monitor,
        monitor,
        resolution: s.resolution.clone(),
        fps: s.fps,
        encoder,
        audio: match (audio, mic) {
            (false, _) => media::Audio::None,
            (true, None) => media::Audio::Stereo,
            (true, Some(f)) => media::Audio::WithMic(f),
        },
        camera,
        wrap: media::wrap_for(s.seconds),
    };
    let log = std::fs::File::create(dir.join("ffmpeg.log")).map_err(|e| e.to_string())?;
    let mut child = media::command(&ffmpeg)
        .args(media::record_args(&plan))
        .current_dir(&dir)
        .stdin(Stdio::piped())
        .stdout(Stdio::null())
        .stderr(Stdio::from(log))
        .spawn()
        .map_err(|e| format!("No pude abrir ffmpeg: {e}."))?;
    kill_with_launcher(&child);
    let stop = Arc::new(AtomicBool::new(false));
    if audio {
        if let Some(stdin) = child.stdin.take() {
            let opts = audio::AudioOptions {
                game_pid: (pid != 0).then_some(pid),
                apps: s.apps.clone(),
                game_volume: s.game_volume as f32 / 100.0,
                apps_volume: s.apps_volume as f32 / 100.0,
                mic: s.mic,
                mic_device: s.mic_device.clone(),
            };
            let stop = stop.clone();
            std::thread::spawn(move || audio::run(stdin, opts, stop));
        }
    }
    let boosted = boost_child(&child);
    Ok(Recorder { child, stop, tramo, pid, boosted })
}

const CAMERA_MISSING: &str = "No encontré tu cámara: se graba sin ella. Revisa que esté conectada y que no la use otro programa.";

/// Por qué se cortó ffmpeg.
#[derive(Debug, PartialEq)]
pub enum Cut {
    /// Windows cortó la duplicación de pantalla (`AcquireNextFrame failed`, casi siempre `DXGI_ERROR_ACCESS_LOST`):
    /// el juego pasó a pantalla completa o cambió de resolución, apareció un aviso de Windows (UAC) o se bloqueó la
    /// PC. `ddagrab` no se recupera solo, pero se puede volver a arrancar enseguida.
    CaptureLost,
    /// Otro error, con la línea del log que lo explica.
    Other(String),
}

/// Lee el log de ffmpeg (`-loglevel error`): la primera línea que dice qué falló, no la última ("Terminating thread
/// with error: Generic error in an external library", que no dice nada).
pub fn classify_ffmpeg_log(log: &str) -> Cut {
    let lines: Vec<&str> = log.lines().map(str::trim).filter(|l| !l.is_empty() && !l.contains("non monotonically")).collect();
    if lines.iter().any(|l| l.contains("AcquireNextFrame failed") || l.contains("DDA ReleaseFrame failed")) {
        return Cut::CaptureLost;
    }
    let useful = lines
        .iter()
        .find(|l| !l.contains("Terminating thread") && !l.contains("Task finished with error") && !l.contains("Nothing was written"))
        .or(lines.last())
        .map(|l| l.to_string())
        .unwrap_or_default();
    Cut::Other(useful)
}

fn ffmpeg_log(dir: &Path) -> String {
    std::fs::read_to_string(dir.join("ffmpeg.log")).unwrap_or_default()
}

/// Guarda un clip con lo último del anillo (en otro hilo). `kind`: manual, 3k, 4k, ace o clutch.
pub fn save_clip(app: &tauri::AppHandle, kind: &str, label: &str) {
    {
        let state = app.state::<Clips>();
        let mut i = state.inner.lock().unwrap();
        if i.engine.is_some() {
            if i.saving {
                return;
            }
            i.saving = true;
            i.engine_pending = Some((kind.to_string(), label.to_string()));
            if let Some(e) = i.engine.as_ref() {
                e.save();
            }
            return;
        }
    }
    let app = app.clone();
    let kind = kind.to_string();
    let label = label.to_string();
    std::thread::spawn(move || {
        let state = app.state::<Clips>();
        {
            let mut i = state.inner.lock().unwrap();
            if i.rec.is_none() || i.saving {
                return;
            }
            i.saving = true;
        }
        let r = save_now(&app, &kind, &label);
        let mut i = state.inner.lock().unwrap();
        i.saving = false;
        match r {
            Ok(name) => {
                i.last_saved = Some(name);
                i.error = None;
                drop(i);
                let s = load(&app);
                if s.sound {
                    play_beep();
                }
                check_disk(&app, &s);
            }
            Err(e) => i.error = Some(e),
        }
    });
}

fn save_now(app: &tauri::AppHandle, kind: &str, label: &str) -> Result<String, String> {
    let ffmpeg = ffmpeg_path(app).ok_or("No encontré ffmpeg.")?;
    let base = buffer_dir(app).ok_or("No encontré el anillo.")?;
    let out_dir = clips_dir(app).ok_or("No encontré la carpeta Videos.")?;
    std::fs::create_dir_all(&out_dir).map_err(|e| format!("No pude crear la carpeta de clips: {e}."))?;
    let settings = load(app);
    let until = mono();
    // Se espera a que termine el segmento en curso (hasta 5 s, por si el tramo recién arranca).
    for _ in 0..50 {
        let cur = app.state::<Clips>().inner.lock().unwrap().rec.as_ref().map(|r| r.tramo.clone());
        match cur {
            Some(t) if tramo_segments(&t).last().is_some_and(|l| l.2 >= until - 0.05) => break,
            None => break,
            _ => std::thread::sleep(Duration::from_millis(100)),
        }
    }
    let (tramos, fg) = {
        let state = app.state::<Clips>();
        let i = state.inner.lock().unwrap();
        let mut v = i.tramos.clone();
        if let Some(r) = &i.rec {
            v.push(r.tramo.clone());
        }
        (v, i.fg.clone())
    };
    let cur = tramos.iter().rev().find(|t| t.wall0.is_some()).cloned().ok_or("Todavía no hay nada grabado.")?;
    // Solo los tramos iguales al de ahora (mismo tamaño, codificador y fps), así se pegan sin recodificar.
    let segs: Vec<(String, f64, f64)> = tramos
        .iter()
        .filter(|t| t.size == cur.size && t.encoder == cur.encoder && t.fps == cur.fps)
        .flat_map(tramo_segments)
        .filter(|(p, _, _)| base.join(p).is_file())
        .collect();
    let picked = pick_window(&segs, until, settings.seconds);
    if picked.is_empty() {
        return Err("Todavía no hay nada grabado.".into());
    }
    let total: f64 = picked.iter().map(|(_, a, b)| b - a).sum();
    let keep = if settings.cut_alt_tab { clip_keep(&picked, &fg, 1.0) } else { vec![(0.0, total)] };
    if keep.is_empty() {
        return Err("En esos segundos no estabas en el juego: no hay nada para guardar.".into());
    }
    let map = current_map(app);
    let label = if label.is_empty() { "Clip" } else { label };
    let name = library::unique_name(&out_dir, &library::clip_base(&library::local_stamp(), map.as_deref(), label));
    let out = out_dir.join(&name);
    let paths: Vec<String> = picked.iter().map(|(p, _, _)| p.clone()).collect();
    let whole = keep.len() == 1 && keep[0].0 < 0.05 && total - keep[0].1 < 0.05;
    if whole {
        media::build_clip(&ffmpeg, &base, &paths, &out)?;
    } else {
        // Sin lo que no fue el juego: se arma entero y después se recodifica sin esos ratos.
        let tmp = out_dir.join(format!(".{name}.entero.mp4"));
        media::build_clip(&ffmpeg, &base, &paths, &tmp)?;
        let r = media::cut_ranges(&ffmpeg, &tmp, &keep, &cur.encoder, cur.kbps, cur.fps, &out);
        let _ = std::fs::remove_file(&tmp);
        r?;
    }
    let duration: f64 = keep.iter().map(|(a, b)| b - a).sum();
    media::thumbnail(&ffmpeg, &out, &library::thumb_path(&out_dir, &name), duration / 2.0);
    let idx_file = index_file(app).ok_or("No encontré la galería.")?;
    let mut idx = library::load_index(&idx_file);
    idx.insert(
        name.clone(),
        library::Meta { title: String::new(), favorite: false, kind: kind.into(), map, created: library::now_unix(), duration: Some(duration) },
    );
    library::save_index(&idx_file, &idx)?;
    Ok(name)
}

/// Pasado el límite, avisa una vez por sesión (no borra nada).
fn check_disk(app: &tauri::AppHandle, s: &ClipSettings) {
    let Some(dir) = clips_dir(app) else { return };
    let used = library::disk_usage(&dir);
    let over = used > s.disk_warn_gb as u64 * 1_000_000_000;
    let state = app.state::<Clips>();
    let mut i = state.inner.lock().unwrap();
    if over && !i.disk_warned {
        i.disk_warned = true;
        drop(i);
        crate::status::notify(
            app,
            "Tus clips ocupan mucho",
            &format!("La carpeta de clips pasó los {} GB. Borra los que no quieras desde Clips.", s.disk_warn_gb),
        );
    } else if !over {
        i.disk_warned = false;
    }
}

/// Sigue el final de `console.log` del juego.
struct Tail {
    path: PathBuf,
    pos: u64,
    rest: String,
}

impl Tail {
    /// Empieza por el final: lo viejo no cuenta.
    fn open(path: PathBuf) -> Option<Self> {
        let len = std::fs::metadata(&path).ok()?.len();
        Some(Self { path, pos: len, rest: String::new() })
    }

    fn lines(&mut self) -> Vec<String> {
        let Ok(mut f) = std::fs::File::open(&self.path) else { return vec![] };
        let len = f.metadata().map(|m| m.len()).unwrap_or(0);
        if len < self.pos {
            // El juego lo empezó de nuevo.
            self.pos = 0;
        }
        if len == self.pos || f.seek(SeekFrom::Start(self.pos)).is_err() {
            return vec![];
        }
        let mut buf = Vec::new();
        // Como mucho 1 MB por vuelta.
        let _ = f.by_ref().take(1 << 20).read_to_end(&mut buf);
        self.pos += buf.len() as u64;
        self.rest.push_str(&String::from_utf8_lossy(&buf));
        let mut out: Vec<String> = self.rest.split('\n').map(|s| s.to_string()).collect();
        self.rest = out.pop().unwrap_or_default();
        out
    }
}

fn console_log(game_dir: &Path) -> PathBuf {
    game_dir.join("cstrike").join("console.log")
}

fn player_name(game_dir: &Path) -> Option<String> {
    let cfg = std::fs::read(game_dir.join("cstrike").join("cfg").join("config.cfg")).ok()?;
    console::name_from_config(&String::from_utf8_lossy(&cfg))
}

/// El hilo de los clips: prende y apaga la grabación con el juego, mira la tecla y lee la consola.
pub fn start(app: &tauri::AppHandle) {
    let app = app.clone();
    std::thread::spawn(move || {
        let mut last_check = Instant::now() - Duration::from_secs(10);
        let mut last_tail = Instant::now();
        let mut last_clock = Instant::now();
        let mut last_fg: Option<bool> = None;
        let mut game_pid: Option<u32> = None;
        let mut settings = load(&app);
        let mut hotkey = Hotkey::parse(&settings.hotkey).ok();
        let mut key_was_down = false;
        let mut tail: Option<Tail> = None;
        let mut me: Option<String> = None;
        let mut streak = console::Streak::new(false, false);
        loop {
            std::thread::sleep(Duration::from_millis(50));
            let now = Instant::now();
            if now.duration_since(last_check) >= Duration::from_secs(2) {
                last_check = now;
                settings = load(&app);
                hotkey = Hotkey::parse(&settings.hotkey).ok();
                game_pid = game_window_pid();
                manage(&app, &settings, game_pid);
                // Consola: solo con la grabación andando.
                let recording = {
                    let state = app.state::<Clips>();
                    let i = state.inner.lock().unwrap();
                    i.rec.is_some() || i.engine.is_some()
                };
                if recording {
                    if tail.is_none() {
                        if let Some(g) = crate::game::find_game(&app) {
                            let dir = PathBuf::from(&g.dir);
                            me = player_name(&dir);
                            tail = Tail::open(console_log(&dir));
                        }
                    }
                } else {
                    tail = None;
                }
                streak.multikill = settings.auto_multikill;
                streak.clutch = settings.auto_clutch;
            }
            // Se graba toda la pantalla, con o sin el juego (Agus, 2026-11-29): el reloj y la tecla andan siempre.
            if now.duration_since(last_clock) >= Duration::from_millis(250) {
                last_clock = now;
                clock_tick(&app, &mut last_fg, game_pid.is_some());
            }
            // F8 (o la tecla elegida): al apretarla, no mientras se mantiene.
            let down = hotkey.as_ref().is_some_and(|k| k.down());
            if down && !key_was_down {
                save_clip(&app, "manual", "");
            }
            key_was_down = down;
            // Consola, cada 250 ms.
            if let Some(t) = tail.as_mut() {
                if now.duration_since(last_tail) >= Duration::from_millis(250) {
                    last_tail = now;
                    for line in t.lines() {
                        if let Some(m) = console::parse_map(&line) {
                            app.state::<Clips>().inner.lock().unwrap().console_map = Some(m);
                        }
                        if let Some(ev) = me.as_deref().and_then(|n| console::parse_line(&line, n)) {
                            streak.on_event(&ev, Instant::now());
                        }
                    }
                }
                if let Some(c) = streak.due(Instant::now()) {
                    save_clip(&app, &c.kind, &c.label);
                }
            }
        }
    });
}

/// Cada 250 ms: el reloj del tramo (`wall0`, al ver cada segmento nuevo) y si el juego está al
/// frente.
fn clock_tick(app: &tauri::AppHandle, last_fg: &mut Option<bool>, game_open: bool) {
    let now = mono();
    // "Sacar los Alt+Tab" solo saca los ratos fuera del juego mientras está abierto: sin el juego, se queda todo.
    let fg = !game_open || game_foreground();
    let state = app.state::<Clips>();
    let mut i = state.inner.lock().unwrap();
    if let Some(r) = i.rec.as_mut() {
        let segs = media::parse_segment_list(&std::fs::read_to_string(r.tramo.dir.join("buf.csv")).unwrap_or_default());
        if let Some(last) = segs.last() {
            let est = now - last.end;
            r.tramo.wall0 = Some(r.tramo.wall0.map_or(est, |w| w.min(est)));
        }
    }
    if *last_fg != Some(fg) {
        *last_fg = Some(fg);
        i.fg.push((now, fg));
    }
    // Lo de más de 6 minutos ya no sirve (dejando el último cambio anterior, que dice cómo estaba).
    while i.fg.len() > 1 && i.fg[1].0 < now - 360.0 {
        i.fg.remove(0);
    }
}

/// Si la ventana del juego es la que está al frente.
#[cfg(windows)]
fn game_foreground() -> bool {
    use windows_sys::Win32::UI::WindowsAndMessaging::{FindWindowW, GetForegroundWindow};
    let title: Vec<u16> = crate::game::GAME_WINDOW.encode_utf16().chain(std::iter::once(0)).collect();
    let h = unsafe { FindWindowW(std::ptr::null(), title.as_ptr()) };
    !h.is_null() && unsafe { GetForegroundWindow() } == h
}

#[cfg(not(windows))]
fn game_foreground() -> bool {
    true
}

/// Prende o apaga la grabación según la configuración y el juego.
fn manage(app: &tauri::AppHandle, s: &ClipSettings, game_pid: Option<u32>) {
    let state = app.state::<Clips>();
    // ¿Se cortó ffmpeg solo?
    {
        let mut i = state.inner.lock().unwrap();
        // Con la captura como entrada propia, un corte de la captura no cierra ffmpeg: sigue vivo con el audio solo y
        // el segmento abierto no se cierra nunca (los clips quedaban con los segundos de antes del corte). Si el log ya
        // dice que se cortó, se lo mata (el segmento a medias se descarta) y se sigue como si se hubiera cerrado solo.
        let died = i.rec.as_mut().is_some_and(|r| {
            if matches!(r.child.try_wait(), Ok(Some(_))) {
                return true;
            }
            if classify_ffmpeg_log(&ffmpeg_log(&r.tramo.dir)) == Cut::CaptureLost {
                let _ = r.child.kill();
                let _ = r.child.wait();
                return true;
            }
            false
        });
        if died {
            let rec = i.rec.take().unwrap();
            let now = Instant::now();
            match classify_ffmpeg_log(&ffmpeg_log(&rec.tramo.dir)) {
                // La captura de Windows se cortó (Alt+Tab con el juego en pantalla completa, cambio de resolución,
                // UAC): se vuelve a arrancar en 1 s, sin error, y lo grabado antes queda (otro tramo). Si pasa muy
                // seguido (más de 20 veces en un minuto), se espera 5 s entre uno y otro.
                Cut::CaptureLost => {
                    i.capture_losses.retain(|t| now.duration_since(*t) < Duration::from_secs(60));
                    i.capture_losses.push(now);
                    let wait = if i.capture_losses.len() > 20 { 5 } else { 1 };
                    i.retry_at = Some(now + Duration::from_secs(wait));
                    i.keep_ring = true;
                    i.tramos.push(rec.tramo.clone());
                }
                Cut::Other(line) => {
                    i.error = Some(if line.is_empty() { "La grabación se cortó.".into() } else { format!("La grabación se cortó: {line}") });
                    i.retry_at = Some(now + Duration::from_secs(30));
                }
            }
            // Un corte de la captura no cambia el codificador, pero sí puede cambiar la resolución: se vuelve a
            // medir. Con otro error, se vuelve a probar todo.
            if i.keep_ring {
                i.recheck_size = true;
            } else {
                i.encoder = None;
            }
            drop(i);
            rec.stop();
        }
    }
    // Toda la pantalla mientras Clips esté prendido, con o sin el juego (Agus, 2026-11-29: "que grabe toda la pantalla,
    // no solo el clientmod").
    let want = s.enabled;
    // El motor de Clippy: si no hace falta ffmpeg (sin cámara ni filtros del micrófono). Se vuelve a arrancar si
    // cambió algo de la grabación, y se para si ya no corresponde.
    let use_engine = want && !needs_ffmpeg(s);
    let key = s.recording_key();
    let stale = {
        let mut i = state.inner.lock().unwrap();
        if i.engine.is_some() && (!use_engine || i.engine_key != key) {
            i.saving = false;
            i.engine_pending = None;
            i.engine.take()
        } else {
            None
        }
    };
    // Se suelta fuera del candado: al pararse, el motor todavía puede avisar (y el aviso toma el candado).
    drop(stale);
    if use_engine {
        let old = state.inner.lock().unwrap().rec.take();
        if let Some(rec) = old {
            rec.stop();
        }
        if state.inner.lock().unwrap().engine.is_none() {
            let e = start_engine(app, s);
            boost_self_gpu();
            let mut i = state.inner.lock().unwrap();
            i.engine = Some(e);
            i.engine_key = key;
            i.error = None;
        }
        return;
    }
    let mut i = state.inner.lock().unwrap();
    if !want {
        if let Some(rec) = i.rec.take() {
            drop(i);
            rec.stop();
        }
        return;
    }
    // Se abrió o se cerró el juego: el audio del juego sale de su proceso, así que se vuelve a arrancar enseguida,
    // con lo grabado hasta ahora (otro tramo).
    let pid = game_pid.unwrap_or(0);
    if s.has_audio() && i.rec.as_ref().is_some_and(|r| r.pid != pid) {
        let rec = i.rec.take().unwrap();
        i.tramos.push(rec.tramo.clone());
        i.keep_ring = true;
        i.retry_at = None;
        drop(i);
        rec.stop();
        i = state.inner.lock().unwrap();
    }
    // La prioridad de la placa, en cuanto ffmpeg ya la usa (al arrancar todavía no).
    if let Some(r) = i.rec.as_mut().filter(|r| !r.boosted) {
        r.boosted = boost_child(&r.child);
    }
    if i.rec.is_some() || i.retry_at.is_some_and(|t| Instant::now() < t) {
        return;
    }
    if i.ffmpeg_ok != Some(true) {
        let path = ffmpeg_path(app);
        let seen = path.as_deref().and_then(|p| std::fs::metadata(p).ok()).map(|m| (m.len(), m.modified().ok()));
        if i.ffmpeg_ok.is_none() || seen != i.ffmpeg_seen {
            let ok = seen.is_some() && path.and_then(|p| media::sha256_file(&p)).is_some_and(|h| h == media::FFMPEG_SHA256);
            i.ffmpeg_ok = Some(ok);
            i.ffmpeg_seen = seen;
        }
    }
    if i.ffmpeg_ok != Some(true) {
        return;
    }
    drop(i);
    let r = start_recording(app, s, pid);
    let mut i = state.inner.lock().unwrap();
    match r {
        Ok(rec) => {
            i.rec = Some(rec);
            i.error = None;
            i.retry_at = None;
        }
        Err(e) => {
            i.error = Some(e);
            i.retry_at = Some(Instant::now() + Duration::from_secs(30));
        }
    }
}

/// Para la grabación al salir del launcher.
pub fn shutdown(app: &tauri::AppHandle) {
    if let Some(state) = app.try_state::<Clips>() {
        let rec = state.inner.lock().unwrap().rec.take();
        if let Some(rec) = rec {
            rec.stop();
        }
        let engine = state.inner.lock().unwrap().engine.take();
        drop(engine);
    }
}

// --- El motor de Clippy (src/clippy) ---

/// Si la grabación necesita ffmpeg: la cámara o los filtros del micrófono (Agus, 2026-11-29: "ffmpeg solo para
/// extras"). Si no, graba el motor de Clippy: en la RAM, con el codificador de la placa por Media Foundation, sin bajar
/// nada.
pub fn needs_ffmpeg(s: &ClipSettings) -> bool {
    s.camera || (s.mic && (s.mic_noise != "off" || s.mic_highpass || s.mic_gate || s.mic_compressor))
}

/// La configuración del motor de Clippy a partir de la de Clips.
fn engine_config(app: &tauri::AppHandle, s: &ClipSettings) -> crate::clippy::config::Config {
    let mut c = crate::clippy::config::Config::default();
    c.enabled = true;
    if let Some(d) = clips_dir(app) {
        c.output_dir = d;
    }
    c.seconds = s.seconds;
    c.fps = s.fps;
    c.resolution = match s.resolution.as_str() {
        "720" => 720,
        "1080" => 1080,
        _ => 0,
    };
    let height = if c.resolution == 0 { 1440 } else { c.resolution };
    c.bitrate_mbps = (media::bitrate_kbps(height, s.fps) / 1000).max(5);
    c.game_audio = true;
    c.game_volume = s.game_volume;
    // El motor graba el escritorio entero (todo menos el juego): se prende si el jugador eligió alguna app.
    c.desktop_audio = !s.apps.is_empty();
    c.desktop_volume = s.apps_volume;
    c.mic_audio = s.mic;
    c.mic_volume = s.mic_volume;
    c.mic_device = s.mic_device.clone().unwrap_or_default();
    c.capture_mode = crate::clippy::config::CaptureMode::Screen;
    c.cursor = false;
    c.sound_on_save = s.sound;
    // Las teclas las mira el launcher (`Hotkey`), no el motor.
    c.hotkey_vk = 0;
    c.toggle_vk = 0;
    c.editor_vk = 0;
    c.folder_vk = 0;
    c
}

/// Deja la configuración del motor en su config.json (%APPDATA%\lat.cmleague.launcher\grabadora), que es de donde el
/// editor saca la carpeta de clips.
pub fn write_engine_config(app: &tauri::AppHandle, s: &ClipSettings) {
    let _ = crate::clippy::config::save(&engine_config(app, s));
}

fn start_engine(app: &tauri::AppHandle, s: &ClipSettings) -> crate::clippy::record::recorder::Recorder {
    write_engine_config(app, s);
    let a = app.clone();
    let notify: crate::clippy::record::recorder::Notify = Arc::new(move |ev| on_engine_event(&a, ev));
    crate::clippy::record::recorder::Recorder::start(engine_config(app, s), notify)
}

fn on_engine_event(app: &tauri::AppHandle, ev: crate::clippy::record::recorder::Event) {
    use crate::clippy::record::recorder::Event;
    use crate::clippy::record::Device;
    let state = app.state::<Clips>();
    let mut i = state.inner.lock().unwrap();
    match ev {
        Event::Started(dev) => {
            i.engine_device = Some(match dev {
                Device::Gpu(Some(v)) => format!("la placa de video ({v})"),
                Device::Gpu(None) => "la placa de video".into(),
                Device::Cpu => "el procesador (tu placa no tiene codificador de video)".into(),
            });
            i.error = None;
        }
        Event::Saved(path) => {
            let pending = i.engine_pending.take();
            drop(i);
            let a = app.clone();
            std::thread::spawn(move || after_engine_save(&a, path, pending));
        }
        Event::SaveFailed(msg) => {
            i.saving = false;
            i.engine_pending = None;
            i.error = Some(msg);
        }
        Event::Error(msg) => i.error = Some(msg),
        Event::Game(_) => {}
    }
}

/// Después de que el motor guarda: el nombre de siempre (fecha, mapa y tipo), la duración, la miniatura (si hay
/// ffmpeg) y la galería.
fn after_engine_save(app: &tauri::AppHandle, path: PathBuf, pending: Option<(String, String)>) {
    let _mf = crate::clippy::mf::Mf::init();
    let (kind, label) = pending.unwrap_or_else(|| ("manual".into(), String::new()));
    let Some(out_dir) = clips_dir(app) else { return };
    let map = current_map(app);
    let base = library::clip_base(&library::local_stamp(), map.as_deref(), if label.is_empty() { "Clip" } else { &label });
    let name = library::unique_name(&out_dir, &base);
    let dest = out_dir.join(&name);
    let path = if path.parent() == Some(out_dir.as_path()) && std::fs::rename(&path, &dest).is_ok() { dest } else { path };
    let file = path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let duration = crate::clippy::editor::media::probe(&path).ok().map(|p| p.duration as f64 / 10_000_000.0);
    if let Some(ff) = ffmpeg_path(app).filter(|p| p.is_file()) {
        media::thumbnail(&ff, &path, &library::thumb_path(&out_dir, &file), duration.unwrap_or(10.0) / 2.0);
    }
    if library::valid_file(&file) {
        if let Some(idx_file) = index_file(app) {
            let mut idx = library::load_index(&idx_file);
            idx.insert(
                file.clone(),
                library::Meta { title: String::new(), favorite: false, kind, map, created: library::now_unix(), duration },
            );
            let _ = library::save_index(&idx_file, &idx);
        }
    }
    {
        let state = app.state::<Clips>();
        let mut i = state.inner.lock().unwrap();
        i.saving = false;
        i.last_saved = Some(file);
        i.error = None;
    }
    check_disk(app, &load(app));
}

/// Abre el editor de clips (el de Clippy) en su propio proceso, con un clip o con la biblioteca.
#[tauri::command]
pub fn clips_open_editor(app: tauri::AppHandle, file: Option<String>) -> Result<(), String> {
    let path = match file {
        Some(f) => Some(clip_path(&app, &f)?),
        None => None,
    };
    write_engine_config(&app, &load(&app));
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let mut c = std::process::Command::new(exe);
    c.arg("--editor");
    if let Some(p) = path {
        c.arg(p);
    }
    c.spawn().map(|_| ()).map_err(|e| format!("No pude abrir el editor: {e}."))
}

// --- La ventana de Clips ---

/// Abre la ventana de Clips (página local `clips.html`).
pub fn open_window(app: &tauri::AppHandle) {
    if let Some(w) = app.get_webview_window("clips") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
        return;
    }
    let bg = crate::BACKGROUND;
    if let Ok(w) = WebviewWindowBuilder::new(app, "clips", WebviewUrl::App("clips.html".into()))
        .title("Clips de CMLeague")
        .inner_size(1200.0, 800.0)
        .min_inner_size(760.0, 520.0)
        .theme(Some(tauri::Theme::Dark))
        .background_color(tauri::window::Color(bg.0, bg.1, bg.2, 255))
        .build()
    {
        if let Some(icon) = app.default_window_icon() {
            let _ = w.set_icon(icon.clone());
        }
        crate::style_title_bar(&w, crate::CAPTION, crate::BORDER);
    }
}

/// Como Configuración: fuera del evento que lo pidió (ver `open_settings_later` en lib.rs).
pub fn open_window_later(app: &tauri::AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move { open_window(&app) });
}

#[derive(Serialize)]
pub struct ClipsState {
    pub settings: ClipSettings,
    pub recording: bool,
    pub game_open: bool,
    pub ffmpeg_ready: bool,
    pub download: Option<String>,
    pub encoder: Option<String>,
    pub error: Option<String>,
    pub saving: bool,
    pub last_saved: Option<String>,
    pub folder: Option<String>,
    pub disk_bytes: u64,
    pub disk_over: bool,
    /// El nombre del jugador en `config.cfg` (para los clips automáticos).
    pub player_name: Option<String>,
    /// Si `console.log` existe (los clips automáticos lo necesitan).
    pub console_log: bool,
    /// Un aviso que no es un error ("se graba sin la cámara").
    pub notice: Option<String>,
    pub mic_testing: bool,
    /// Si la configuración de ahora necesita ffmpeg (cámara o filtros del micrófono); si no, graba el motor de Clippy.
    pub needs_ffmpeg: bool,
}

#[tauri::command]
pub fn clips_state(app: tauri::AppHandle) -> ClipsState {
    let s = load(&app);
    let folder = clips_dir(&app);
    let disk = folder.as_deref().map(library::disk_usage).unwrap_or(0);
    let game = crate::game::find_game(&app).map(|g| PathBuf::from(g.dir));
    let ffmpeg_seen = ffmpeg_path(&app).and_then(|p| std::fs::metadata(p).ok()).map(|m| (m.len(), m.modified().ok()));
    let state = app.state::<Clips>();
    let i = state.inner.lock().unwrap();
    // Si el archivo cambió desde la última revisión (por ejemplo, apareció después de una descarga fallida), se da por
    // listo: el hash se revisa igual antes de grabar (`manage`).
    let ffmpeg_ready = match i.ffmpeg_ok {
        Some(true) => true,
        _ => ffmpeg_seen.is_some() && ffmpeg_seen != i.ffmpeg_seen,
    };
    ClipsState {
        recording: i.rec.is_some() || i.engine.is_some(),
        game_open: game_window_pid().is_some(),
        ffmpeg_ready,
        download: i.download.clone(),
        encoder: i.engine_device.clone().or_else(|| i.encoder.as_ref().map(|(_, e, _)| e.clone())),
        error: i.error.clone(),
        saving: i.saving,
        last_saved: i.last_saved.clone(),
        folder: folder.map(|f| f.to_string_lossy().into_owned()),
        disk_bytes: disk,
        disk_over: disk > s.disk_warn_gb as u64 * 1_000_000_000,
        player_name: game.as_deref().and_then(player_name),
        console_log: game.as_deref().is_some_and(|g| console_log(g).is_file()),
        notice: i.notice.clone(),
        mic_testing: i.mic_testing,
        needs_ffmpeg: needs_ffmpeg(&s),
        settings: s,
    }
}

/// Guarda la configuración. Con los clips automáticos, agrega `-condebug` a clientmod.ini (la consola del juego en
/// un archivo); sin ellos, lo saca si lo había puesto el launcher.
#[tauri::command]
pub fn clips_settings_set(app: tauri::AppHandle, settings: ClipSettings) -> Result<ClipSettings, String> {
    let before = load(&app);
    // Una tecla que no se puede usar se avisa (normalized la cambiaría a F8 sin decir nada).
    Hotkey::parse(&settings.hotkey)?;
    let mut s = settings.normalized();
    s.condebug_added = before.condebug_added;
    let auto = s.auto_multikill || s.auto_clutch;
    let mut warn = None;
    if let Some(g) = crate::game::find_game(&app) {
        let ini = Path::new(&g.dir).join("clientmod.ini");
        if auto && !s.condebug_added {
            match crate::game::set_param(&ini, "-condebug", true) {
                Ok(true) => s.condebug_added = true,
                Ok(false) => {}
                Err(e) => warn = Some(e),
            }
        } else if !auto && s.condebug_added {
            match crate::game::set_param(&ini, "-condebug", false) {
                Ok(_) => s.condebug_added = false,
                Err(e) => warn = Some(e),
            }
        }
    } else if auto {
        warn = Some("No encontré ClientMod: elige su carpeta en Configuración para los clips automáticos.".into());
    }
    // Cambió algo de la grabación: se vuelve a arrancar con lo nuevo.
    // El nombre de la cámara lo pone el launcher, de la lista de Windows (no la ventana).
    s.camera_name = s
        .camera_device
        .as_ref()
        .and_then(|d| ffmpeg_path(&app).map(|f| media::list_cameras(&f)).unwrap_or_default().into_iter().find(|(_, alt)| alt == d))
        .map(|(name, _)| name)
        .or(if s.camera_device == before.camera_device { before.camera_name.clone() } else { None });
    let restart = before.recording_key() != s.recording_key();
    save(&app, &s)?;
    write_engine_config(&app, &s);
    {
        let state = app.state::<Clips>();
        let mut i = state.inner.lock().unwrap();
        i.retry_at = None;
        if before.monitor != s.monitor {
            i.encoder = None;
        }
        if restart || !s.enabled {
            // Parar ffmpeg puede tardar hasta 3 s: fuera del hilo principal (los comandos sincrónicos corren ahí).
            if let Some(rec) = i.rec.take() {
                std::thread::spawn(move || rec.stop());
            }
        }
    }
    match warn {
        Some(w) => Err(format!("Se guardó, pero: {w}")),
        None => Ok(s),
    }
}

/// Baja ffmpeg (la primera vez que se prenden los clips).
#[tauri::command]
pub async fn clips_install(app: tauri::AppHandle) -> Result<(), String> {
    let dest = ffmpeg_path(&app).ok_or("No encontré dónde guardar ffmpeg.")?;
    {
        let state = app.state::<Clips>();
        let mut i = state.inner.lock().unwrap();
        if i.download.is_some() {
            return Ok(());
        }
        i.download = Some("Bajando ffmpeg…".into());
    }
    let progress_app = app.clone();
    let r = media::download_ffmpeg(&dest, move |got, total| {
        let text = match total {
            Some(t) if t > 0 => format!("Bajando ffmpeg: {} %", got * 100 / t),
            _ => format!("Bajando ffmpeg: {} MB", got / 1_000_000),
        };
        progress_app.state::<Clips>().inner.lock().unwrap().download = Some(text);
    })
    .await;
    let state = app.state::<Clips>();
    let mut i = state.inner.lock().unwrap();
    i.download = None;
    i.ffmpeg_ok = Some(r.is_ok());
    i.retry_at = None;
    r
}

#[tauri::command]
pub fn clips_list(app: tauri::AppHandle) -> Vec<library::ClipInfo> {
    let (Some(dir), Some(idx)) = (clips_dir(&app), index_file(&app)) else { return vec![] };
    library::list(&dir, &library::load_index(&idx))
}

fn clip_path(app: &tauri::AppHandle, file: &str) -> Result<PathBuf, String> {
    if !library::valid_file(file) {
        return Err("Ese clip no existe.".into());
    }
    let p = clips_dir(app).ok_or("No encontré la carpeta de clips.")?.join(file);
    if p.is_file() { Ok(p) } else { Err("Ese clip ya no está en la carpeta.".into()) }
}

fn edit_meta(app: &tauri::AppHandle, file: &str, f: impl FnOnce(&mut library::Meta)) -> Result<(), String> {
    clip_path(app, file)?;
    let idx_file = index_file(app).ok_or("No encontré la galería.")?;
    let mut idx = library::load_index(&idx_file);
    f(idx.entry(file.to_string()).or_default());
    library::save_index(&idx_file, &idx)
}

#[tauri::command]
pub fn clips_rename(app: tauri::AppHandle, file: String, title: String) -> Result<(), String> {
    let t = library::clean_title(&title);
    edit_meta(&app, &file, |m| m.title = t)
}

#[tauri::command]
pub fn clips_favorite(app: tauri::AppHandle, file: String, on: bool) -> Result<(), String> {
    edit_meta(&app, &file, |m| m.favorite = on)
}

/// Manda el clip (y su miniatura) a la Papelera de reciclaje.
#[tauri::command]
pub fn clips_delete(app: tauri::AppHandle, file: String) -> Result<(), String> {
    let p = clip_path(&app, &file)?;
    library::to_recycle_bin(&p)?;
    if let Some(dir) = clips_dir(&app) {
        let _ = std::fs::remove_file(library::thumb_path(&dir, &file));
        let _ = std::fs::remove_file(library::strip_path(&dir, &file));
    }
    if let Some(idx_file) = index_file(&app) {
        let mut idx = library::load_index(&idx_file);
        idx.remove(&file);
        let _ = library::save_index(&idx_file, &idx);
    }
    Ok(())
}

/// Guarda un recorte como un clip nuevo (el original queda).
#[tauri::command]
pub async fn clips_trim(app: tauri::AppHandle, file: String, start: f64, end: f64) -> Result<String, String> {
    let src = clip_path(&app, &file)?;
    let ffmpeg = ffmpeg_path(&app).filter(|p| p.is_file()).ok_or("Falta ffmpeg: prende los clips primero.")?;
    let dir = clips_dir(&app).ok_or("No encontré la carpeta de clips.")?;
    let name = library::unique_name(&dir, &format!("{} recorte", file.trim_end_matches(".mp4")));
    let out = dir.join(&name);
    let idx_file = index_file(&app).ok_or("No encontré la galería.")?;
    let name2 = name.clone();
    if !(start >= 0.0 && end > start + 0.5) {
        return Err("Elige un inicio y un fin con al menos medio segundo entre los dos.".into());
    }
    // Recorte exacto al cuadro (con la timeline se elige cualquier momento, no solo los cuadros clave): se recodifica
    // con el codificador que anduvo en esta PC, o con el de Windows si todavía no se grabó en esta sesión.
    let encoder = app.state::<Clips>().inner.lock().unwrap().encoder.as_ref().map(|(_, e, _)| e.clone()).unwrap_or_else(|| "h264_mf".into());
    let fps = load(&app).fps;
    tauri::async_runtime::spawn_blocking(move || -> Result<(), String> {
        media::cut_ranges(&ffmpeg, &src, &[(start, end)], &encoder, media::bitrate_kbps(1080, fps), fps, &out)?;
        media::thumbnail(&ffmpeg, &out, &library::thumb_path(&dir, &name2), ((end - start) / 2.0).max(0.0));
        let mut idx = library::load_index(&idx_file);
        let orig = idx.get(&file).cloned().unwrap_or_default();
        let title = if orig.title.is_empty() { String::new() } else { format!("{} (recorte)", orig.title) };
        idx.insert(
            name2.clone(),
            library::Meta {
                title,
                favorite: false,
                kind: orig.kind,
                map: orig.map,
                created: library::now_unix(),
                duration: media::duration(&ffmpeg, &out).or(Some(end - start)),
            },
        );
        library::save_index(&idx_file, &idx)
    })
    .await
    .map_err(|e| e.to_string())??;
    Ok(name)
}

#[tauri::command]
pub fn clips_open_folder(app: tauri::AppHandle) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;
    let dir = clips_dir(&app).ok_or("No encontré la carpeta de clips.")?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    app.opener().open_path(dir.to_string_lossy(), None::<&str>).map_err(|e| e.to_string())
}

/// "Guardar clip" desde la ventana (lo mismo que F8).
#[tauri::command]
pub fn clips_save_now(app: tauri::AppHandle) -> Result<(), String> {
    let recording = {
        let state = app.state::<Clips>();
        let i = state.inner.lock().unwrap();
        i.rec.is_some() || i.engine.is_some()
    };
    if !recording {
        return Err("No se está grabando: abre ClientMod con los clips prendidos.".into());
    }
    save_clip(&app, "manual", "");
    Ok(())
}

/// Lo que se puede elegir en Audio y Cámara.
#[derive(Serialize)]
pub struct Sources {
    /// Las apps que usan el audio ahora (sin el juego, que se graba siempre).
    pub apps: Vec<audio::AppInfo>,
    pub mics: Vec<audio::MicInfo>,
    /// (nombre, dispositivo).
    pub cameras: Vec<(String, String)>,
    /// El `.exe` del juego, si está abierto.
    pub game_exe: Option<String>,
}

#[tauri::command]
pub async fn clips_sources(app: tauri::AppHandle) -> Sources {
    tauri::async_runtime::spawn_blocking(move || {
        #[cfg(windows)]
        let (apps, mics, game_exe) = {
            let game = game_window_pid().and_then(|pid| audio::sys::processes().into_iter().find(|p| p.pid == pid)).map(|p| p.exe);
            let apps = audio::sys::audio_apps()
                .into_iter()
                .filter(|a| !game.as_deref().is_some_and(|g| g.eq_ignore_ascii_case(&a.exe)))
                .collect();
            (apps, audio::sys::mics(), game)
        };
        #[cfg(not(windows))]
        let (apps, mics, game_exe) = (Vec::new(), Vec::new(), None);
        let cameras = ffmpeg_path(&app).filter(|p| p.is_file()).map(|p| media::list_cameras(&p)).unwrap_or_default();
        Sources { apps, mics, cameras, game_exe }
    })
    .await
    .unwrap_or(Sources { apps: vec![], mics: vec![], cameras: vec![], game_exe: None })
}

fn test_dir(app: &tauri::AppHandle) -> Option<PathBuf> {
    data_dir(app).map(|d| d.join("clips-prueba"))
}

/// **Probar micrófono:** graba 5 s con el micrófono elegido y guarda la versión sin filtros y con filtros, para
/// escucharlas en la ventana (`clip://localhost/prueba/original.wav` y `…/filtrada.wav`).
#[tauri::command]
pub async fn clips_mic_test(app: tauri::AppHandle, settings: ClipSettings) -> Result<(), String> {
    let s = settings.normalized();
    let ffmpeg = ffmpeg_path(&app).filter(|p| p.is_file()).ok_or("Falta ffmpeg: prende los clips primero.")?;
    let dir = test_dir(&app).ok_or("No encontré dónde guardar la prueba.")?;
    {
        let state = app.state::<Clips>();
        let mut i = state.inner.lock().unwrap();
        if i.mic_testing {
            return Err("Ya se está probando el micrófono.".into());
        }
        i.mic_testing = true;
    }
    let app2 = app.clone();
    let r = tauri::async_runtime::spawn_blocking(move || -> Result<(), String> {
        let samples = audio::record_mic(s.mic_device.as_deref(), 5)?;
        media::mic_test(&ffmpeg, &dir, &samples, &s.mic_filters())
    })
    .await
    .map_err(|e| e.to_string())
    .and_then(|r| r);
    app2.state::<Clips>().inner.lock().unwrap().mic_testing = false;
    r
}

/// La tira de miniaturas de la timeline del editor (`clip://localhost/tira/<archivo>`). Se arma la primera vez que
/// se abre el clip y queda guardada.
#[tauri::command]
pub async fn clips_filmstrip(app: tauri::AppHandle, file: String) -> Result<(), String> {
    let src = clip_path(&app, &file)?;
    let ffmpeg = ffmpeg_path(&app).filter(|p| p.is_file()).ok_or("Falta ffmpeg: prende los clips primero.")?;
    let dir = clips_dir(&app).ok_or("No encontré la carpeta de clips.")?;
    let out = library::strip_path(&dir, &file);
    if out.is_file() {
        return Ok(());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let d = media::duration(&ffmpeg, &src).unwrap_or(30.0);
        media::filmstrip(&ffmpeg, &src, d, 16, &out)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// **Probar cámara:** un cuadro de la cámara elegida (`clip://localhost/prueba/camara.jpg`).
#[tauri::command]
pub async fn clips_camera_test(app: tauri::AppHandle, device: String, mirror: bool) -> Result<(), String> {
    let ffmpeg = ffmpeg_path(&app).filter(|p| p.is_file()).ok_or("Falta ffmpeg: prende los clips primero.")?;
    let dir = test_dir(&app).ok_or("No encontré dónde guardar la prueba.")?;
    tauri::async_runtime::spawn_blocking(move || -> Result<(), String> {
        // Solo una cámara de la lista de Windows.
        if !media::list_cameras(&ffmpeg).iter().any(|(_, alt)| alt == &device) {
            return Err("No encontré esa cámara. ¿Está conectada?".into());
        }
        std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        let cam = media::Camera { device, position: String::new(), size_pct: 20, mirror };
        media::camera_snapshot(&ffmpeg, &cam, &dir.join("camara.jpg"))
    })
    .await
    .map_err(|e| e.to_string())?
}

// --- clip:// (los videos y miniaturas para la ventana de Clips) ---

fn percent_decode(s: &str) -> Option<String> {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' {
            let h = std::str::from_utf8(b.get(i + 1..i + 3)?).ok()?;
            out.push(u8::from_str_radix(h, 16).ok()?);
            i += 3;
        } else {
            out.push(b[i]);
            i += 1;
        }
    }
    String::from_utf8(out).ok()
}

/// `bytes=inicio-fin` (el fin es opcional).
pub fn parse_range(h: &str, len: u64) -> Option<(u64, u64)> {
    let r = h.trim().strip_prefix("bytes=")?;
    let (a, b) = r.split_once('-')?;
    let start: u64 = a.trim().parse().ok()?;
    let end: u64 = if b.trim().is_empty() { len.saturating_sub(1) } else { b.trim().parse().ok()? };
    (start <= end && start < len).then_some((start, end.min(len.saturating_sub(1))))
}

fn respond(status: u16, ctype: &str, body: Vec<u8>) -> tauri::http::Response<Vec<u8>> {
    tauri::http::Response::builder()
        .status(status)
        .header("Content-Type", ctype)
        .header("Cache-Control", "no-store")
        .body(body)
        .unwrap_or_default()
}

/// Sirve `clip://localhost/<archivo>.mp4` y `clip://localhost/miniatura/<archivo>.mp4` **solo a la ventana de Clips**:
/// la web (cmleague.lat) no puede leer los clips de la PC.
pub fn protocol(app: &tauri::AppHandle, webview: &str, req: &tauri::http::Request<Vec<u8>>) -> tauri::http::Response<Vec<u8>> {
    if webview != "clips" {
        return respond(403, "text/plain", b"solo la ventana de Clips".to_vec());
    }
    let path = req.uri().path().trim_start_matches('/');
    // Las pruebas de micrófono y cámara: solo estos tres archivos.
    if let Some(test) = path.strip_prefix("prueba/") {
        let ctype = match test {
            "original.wav" | "filtrada.wav" => "audio/wav",
            "camara.jpg" => "image/jpeg",
            _ => return respond(404, "text/plain", vec![]),
        };
        let Some(dir) = test_dir(app) else { return respond(404, "text/plain", vec![]) };
        return serve_file(&dir.join(test), ctype, req);
    }
    let Some(dir) = clips_dir(app) else { return respond(404, "text/plain", vec![]) };
    let (kind, name) = match (path.strip_prefix("miniatura/"), path.strip_prefix("tira/")) {
        (Some(rest), _) => ("miniatura", rest),
        (_, Some(rest)) => ("tira", rest),
        _ => ("video", path),
    };
    let Some(name) = percent_decode(name).filter(|n| library::valid_file(n)) else { return respond(404, "text/plain", vec![]) };
    if kind != "video" {
        let img = if kind == "tira" { library::strip_path(&dir, &name) } else { library::thumb_path(&dir, &name) };
        return match std::fs::read(img) {
            Ok(b) => respond(200, "image/jpeg", b),
            Err(_) => respond(404, "text/plain", vec![]),
        };
    }
    serve_file(&dir.join(&name), "video/mp4", req)
}

/// Un archivo con `Range` (el reproductor de video y audio pide de a partes).
fn serve_file(file: &Path, ctype: &str, req: &tauri::http::Request<Vec<u8>>) -> tauri::http::Response<Vec<u8>> {
    let Ok(mut f) = std::fs::File::open(file) else { return respond(404, "text/plain", vec![]) };
    let len = f.metadata().map(|m| m.len()).unwrap_or(0);
    // De a 4 MB como mucho: el reproductor pide lo que necesita con Range.
    const CHUNK: u64 = 4 << 20;
    let range = req.headers().get("range").and_then(|v| v.to_str().ok()).and_then(|h| parse_range(h, len));
    let (start, end, status) = match range {
        Some((s, e)) => (s, e.min(s + CHUNK - 1), 206),
        None => (0, len.saturating_sub(1).min(CHUNK - 1), if len <= CHUNK { 200 } else { 206 }),
    };
    let mut body = vec![0u8; if len == 0 { 0 } else { (end - start + 1) as usize }];
    if f.seek(SeekFrom::Start(start)).is_err() || f.read_exact(&mut body).is_err() {
        return respond(500, "text/plain", vec![]);
    }
    let mut b = tauri::http::Response::builder()
        .status(status)
        .header("Content-Type", ctype)
        .header("Cache-Control", "no-store")
        .header("Accept-Ranges", "bytes")
        .header("Content-Length", body.len().to_string());
    if status == 206 {
        b = b.header("Content-Range", format!("bytes {start}-{end}/{len}"));
    }
    b.body(body).unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn teclas() {
        let k = |s: &str| Hotkey::parse(s).map(|h| (h.name(), h.vk));
        assert_eq!(k("F8"), Ok(("F8".into(), 0x77)));
        assert_eq!(k("f1"), Ok(("F1".into(), 0x70)));
        assert_eq!(k("F24"), Ok(("F24".into(), 0x87)));
        assert!(k("F25").is_err());
        assert_eq!(k("insert"), Ok(("Insert".into(), 0x2D)));
        assert_eq!(k("Mouse5"), Ok(("Mouse5".into(), 0x06)));
        assert_eq!(k("num7"), Ok(("Num7".into(), 0x67)));
        // Combinaciones, en cualquier orden: siempre se guardan como Ctrl+Alt+Shift+Tecla.
        assert_eq!(k("alt + f10"), Ok(("Alt+F10".into(), 0x79)));
        assert_eq!(k("Shift+Ctrl+k"), Ok(("Ctrl+Shift+K".into(), 0x4B)));
        assert_eq!(k("Alt+5"), Ok(("Alt+5".into(), 0x35)));
        // Una letra o un número solos, no (se apretarían jugando).
        assert!(k("A").is_err());
        assert!(k("5").is_err());
        assert!(k("Win+F8").is_err());
        assert!(k("").is_err());
        assert!(k("Espacio").is_err());
        let h = Hotkey::parse("Ctrl+Alt+Shift+F9").unwrap();
        assert!(h.ctrl && h.alt && h.shift);
    }

    #[test]
    fn configuracion() {
        let s: ClipSettings = serde_json::from_str(r#"{"enabled": true, "seconds": 500, "resolution": "4k", "fps": 144, "hotkey": "Q"}"#).unwrap();
        let s = s.normalized();
        assert!(s.enabled);
        // Hasta 5 minutos.
        assert_eq!(s.seconds, 300);
        let s120: ClipSettings = serde_json::from_str(r#"{"fps": 120, "hotkey": "alt+mouse5"}"#).unwrap();
        let s120 = s120.normalized();
        assert_eq!((s120.fps, s120.hotkey.as_str()), (120, "Alt+Mouse5"));
        assert_eq!(s.resolution, "1080");
        assert_eq!(s.fps, 60);
        assert_eq!(s.hotkey, "F8");
        assert!(s.game_audio);
        assert!(!s.mic);
        assert!(!s.auto_multikill);
        let d = ClipSettings::default();
        assert!(!d.enabled);
        assert_eq!((d.seconds, d.resolution.as_str(), d.fps, d.disk_warn_gb), (30, "1080", 60, 10));
    }

    #[test]
    fn audio_y_camara() {
        let s: ClipSettings = serde_json::from_str(
            r#"{"apps": ["Discord.exe", "discord.exe", "C:\\x\\malo.exe", "chrome.exe", "nota.txt"], "mic_noise": "magia",
                "mic_gate_db": -200, "mic_volume": 900, "camera": true, "camera_device": "video=x:audio=y", "camera_size": 90}"#,
        )
        .unwrap();
        let s = s.normalized();
        // Sin repetir, sin rutas y solo .exe.
        assert_eq!(s.apps, vec!["Discord.exe".to_string(), "chrome.exe".to_string()]);
        assert_eq!(s.mic_noise, "normal");
        assert_eq!(s.mic_gate_db, -70);
        assert_eq!(s.mic_volume, 200);
        // Una cámara con ":" no se usa (DirectShow lo leería como otra entrada), y sin cámara no hay cámara.
        assert_eq!(s.camera_device, None);
        assert!(!s.camera);
        assert_eq!(s.camera_size, 40);
        // De fábrica: el juego siempre, micrófono y cámara apagados, filtros prendidos.
        let d = ClipSettings::default();
        assert!(d.has_audio() && !d.mic && !d.camera);
        assert_eq!((d.mic_noise.as_str(), d.mic_highpass, d.mic_gate, d.mic_gate_db, d.mic_compressor), ("normal", true, true, -40, true));
        // Cambiar la tecla no reinicia la grabación; cambiar el micrófono, sí.
        let mut t = d.clone();
        t.hotkey = "F9".into();
        assert_eq!(t.recording_key(), d.recording_key());
        t.mic_noise = "ia".into();
        assert_ne!(t.recording_key(), d.recording_key());
        assert_eq!(t.mic_filters().noise, "ia");
        let mut c = d.clone();
        c.camera = true;
        c.camera_device = Some("@device_sw_{1}".into());
        assert_eq!(c.camera_config().unwrap().device, "@device_sw_{1}");
        assert!(d.camera_config().is_none());
    }

    #[test]
    fn tramos() {
        let seg = |p: &str, a: f64, b: f64| (p.to_string(), a, b);
        // Dos tramos: el primero se cortó en el 20 (Alt+Tab en pantalla completa) y el segundo arrancó en el 21,5.
        let segs = vec![
            seg("1/seg00.ts", 10.0, 12.0),
            seg("1/seg01.ts", 12.0, 14.0),
            seg("1/seg02.ts", 14.0, 16.0),
            seg("1/seg03.ts", 16.0, 18.0),
            seg("1/seg04.ts", 18.0, 20.0),
            seg("2/seg00.ts", 21.5, 23.5),
            seg("2/seg01.ts", 23.5, 25.5),
        ];
        // Los últimos 10 s hasta el 25,5: desde el 16 (lo que no se grabó entre los dos tramos no está).
        let p = pick_window(&segs, 25.5, 10);
        assert_eq!(p.iter().map(|s| s.0.as_str()).collect::<Vec<_>>(), ["1/seg03.ts", "1/seg04.ts", "2/seg00.ts", "2/seg01.ts"]);
        // El juego estuvo afuera del 19 al 22,5 (el Alt+Tab): en el clip (8 s, de 16 a 20 y de 21,5 a 25,5) se deja
        // de 0 a 3 y de 5 a 8.
        let fg = [(0.0, true), (19.0, false), (22.5, true)];
        assert_eq!(clip_keep(&p, &fg, 1.0), vec![(0.0, 3.0), (5.0, 8.0)]);
        // Sin Alt+Tab: todo, de una sola vez aunque sean dos tramos.
        assert_eq!(clip_keep(&p, &[(0.0, true)], 1.0), vec![(0.0, 8.0)]);
        assert!(clip_keep(&[], &[], 1.0).is_empty());
        assert_eq!(mono() >= 0.0, true);
    }

    #[test]
    fn cortes_de_ffmpeg() {
        // La última línea es la que vio Agus el 2026-11-28 al abrir el juego; la primera es la que escribe ddagrab
        // (vsrc_ddagrab.c) cuando falla AcquireNextFrame.
        let lost = "[Parsed_ddagrab_0 @ 0x] AcquireNextFrame failed: 887a0026\n[fc#0 @ 0000026730240340] Terminating thread with error: Generic error in an external library\n";
        assert_eq!(classify_ffmpeg_log(lost), Cut::CaptureLost);
        let enc = "[h264_nvenc @ 0x] OpenEncodeSessionEx failed: unsupported device (2)\n[vost#0:0/h264_nvenc @ 0x] Terminating thread with error: Invalid argument\n";
        assert_eq!(classify_ffmpeg_log(enc), Cut::Other("[h264_nvenc @ 0x] OpenEncodeSessionEx failed: unsupported device (2)".into()));
        assert_eq!(classify_ffmpeg_log(""), Cut::Other(String::new()));
        assert_eq!(classify_ffmpeg_log("[fc#0 @ 1] Terminating thread with error: x\n"), Cut::Other("[fc#0 @ 1] Terminating thread with error: x".into()));
    }

    #[test]
    fn motor() {
        let mut s = ClipSettings::default();
        // De fábrica (sin micrófono ni cámara): el motor de Clippy, sin ffmpeg.
        assert!(!needs_ffmpeg(&s));
        // Micrófono con los filtros de fábrica: ffmpeg.
        s.mic = true;
        assert!(needs_ffmpeg(&s));
        // Micrófono sin filtros: el motor (que lo graba tal cual).
        s.mic_noise = "off".into();
        s.mic_highpass = false;
        s.mic_gate = false;
        s.mic_compressor = false;
        assert!(!needs_ffmpeg(&s));
        // Cámara: ffmpeg.
        s.camera = true;
        assert!(needs_ffmpeg(&s));
    }

    #[test]
    fn rangos() {
        assert_eq!(parse_range("bytes=0-", 100), Some((0, 99)));
        assert_eq!(parse_range("bytes=10-19", 100), Some((10, 19)));
        assert_eq!(parse_range("bytes=10-500", 100), Some((10, 99)));
        assert_eq!(parse_range("bytes=100-", 100), None);
        assert_eq!(parse_range("bytes=5-1", 100), None);
        assert_eq!(parse_range("items=0-1", 100), None);
    }

    #[test]
    fn decodificar() {
        assert_eq!(percent_decode("2026-11-28%2019-55-09%20de_dust2.mp4").as_deref(), Some("2026-11-28 19-55-09 de_dust2.mp4"));
        assert_eq!(percent_decode("%2e%2e%2fx.mp4").as_deref(), Some("../x.mp4"));
        assert!(!library::valid_file(&percent_decode("%2e%2e%2fx.mp4").unwrap()));
        assert_eq!(percent_decode("%zz"), None);
    }

    #[test]
    fn sonido() {
        let w = beep_wav();
        assert_eq!(&w[..4], b"RIFF");
        assert_eq!(&w[8..12], b"WAVE");
        // 150 ms a 44,1 kHz, 16 bits.
        assert_eq!(w.len(), 44 + (2646 + 3969) * 2);
    }
}
