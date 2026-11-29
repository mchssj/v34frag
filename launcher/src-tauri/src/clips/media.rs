//! ffmpeg: la grabación en anillo, el codificador de la placa de video y el armado de cada clip.
//!
//! - **Captura:** `ddagrab` (Desktop Duplication de Windows): copia la imagen del monitor en la GPU, sin entrar al
//!   juego ni abrir su proceso. Funciona con el anticheat de CMLeague y con el de ClientMod.
//! - **Codificación:** NVENC (NVIDIA), AMF (AMD), Quick Sync (Intel) o Media Foundation, en ese orden: la primera que
//!   ande en la PC. Con NVENC y AMF la imagen no pasa por la CPU (0,2 % de CPU y 90 MB de RAM a 1080p60 en una RTX
//!   2060, 2026-11-28).
//! - **Anillo:** ffmpeg escribe segmentos de 2 s (`segNN.ts`) y reusa los nombres, así que en el disco hay solo los
//!   últimos `wrap` segmentos (unos 60 MB). Guardar un clip es pegar los últimos sin recodificar: 0,3 s.

use std::path::{Path, PathBuf};
use std::process::Command;

/// Duración de cada segmento del anillo, en segundos.
pub const SEGMENT_SECS: u32 = 2;

/// El ffmpeg que baja el launcher la primera vez que se prenden los clips (build LGPL de BtbN, 2026-11-28). Daniel lo
/// sube a R2 con este nombre; si cambia, cambian la URL y el hash.
pub const FFMPEG_URL: &str = "https://descargas.cmleague.lat/launcher/ffmpeg/ffmpeg-N-129349-lgpl.exe";
pub const FFMPEG_SHA256: &str = "855ed7eae0091b62bba0ac44fbc849c6483babb55c40ec32221e83260eed68f0";

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

/// Un `Command` sin ventana de consola.
pub fn command(exe: &Path) -> Command {
    #[allow(unused_mut)]
    let mut c = Command::new(exe);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        c.creation_flags(CREATE_NO_WINDOW);
    }
    c
}

/// Codificadores por orden de preferencia.
pub const ENCODERS: &[&str] = &["h264_nvenc", "h264_amf", "h264_qsv", "h264_mf"];

/// Si el codificador recibe la imagen directo de la GPU (sin `hwdownload`).
fn takes_gpu_frames(encoder: &str) -> bool {
    matches!(encoder, "h264_nvenc" | "h264_amf")
}

/// Tamaño de salida: el del monitor, o más chico si se pidió (`1080` o `720`), siempre par y con la misma proporción.
pub fn output_size(monitor: (u32, u32), resolution: &str) -> (u32, u32) {
    let (w, h) = monitor;
    let max_h = match resolution {
        "720" => 720,
        "1080" => 1080,
        _ => h,
    };
    if h <= max_h || h == 0 {
        return (w & !1, h & !1);
    }
    let nw = ((w as u64 * max_h as u64 / h as u64) as u32) & !1;
    (nw, max_h & !1)
}

/// Bitrate en kbit/s según la altura y los fps.
pub fn bitrate_kbps(height: u32, fps: u32) -> u32 {
    let base = match height {
        0..=720 => 8_000,
        721..=1080 => 12_000,
        _ => 20_000,
    };
    match fps {
        0..=30 => base * 6 / 10,
        31..=60 => base,
        // 120 fps: el doble de cuadros, pero cada uno cambia menos que el anterior.
        _ => base * 16 / 10,
    }
}

/// El reloj de la grabación: cada cuadro de video y cada bloque de audio toman su tiempo del momento en que llegan al
/// filtro (`RTCTIME`, el reloj de la PC), y no de un contador propio. Antes el video contaba desde su primer cuadro y
/// el audio desde la primera muestra que mandaba el launcher, que llegaba antes (ffmpeg tarda en iniciar la captura y
/// el codificador): el audio quedaba corrido (Agus, 2026-11-28: "disparo y tarda como 0.5 segundos en sonar").
pub const VIDEO_CLOCK: &str = "setpts=(RTCTIME-RTCSTART)/(TB*1000000)";
/// Al audio se le resta lo que dura el bloque (su primera muestra llegó antes), y `aresample` rellena o recorta para que
/// quede continuo aunque los bloques lleguen de a saltos.
pub const AUDIO_CLOCK: &str = "asetpts=(RTCTIME-RTCSTART)/(TB*1000000)-NB_SAMPLES/SR/TB,aresample=async=1000:first_pts=0";

/// La cadena de filtros del video: captura y, si hace falta, el paso por la CPU para escalar o para el codificador.
pub fn video_filter(monitor_idx: u32, fps: u32, encoder: &str, monitor: (u32, u32), out: (u32, u32)) -> String {
    let mut f = format!("ddagrab=output_idx={monitor_idx}:framerate={fps}:draw_mouse=0");
    let scale = out != (monitor.0 & !1, monitor.1 & !1);
    if scale || !takes_gpu_frames(encoder) {
        f.push_str(",hwdownload,format=bgra");
        if scale {
            f.push_str(&format!(",scale={}:{}:flags=bilinear", out.0, out.1));
        }
        f.push_str(",format=nv12");
    }
    f.push(',');
    f.push_str(VIDEO_CLOCK);
    f.push_str("[v]");
    f
}

/// La cámara encima del juego (webcam, DroidCam, la cámara virtual de OBS: todo lo que Windows muestra como cámara
/// de DirectShow).
#[derive(Debug, Clone, PartialEq)]
pub struct Camera {
    /// El nombre "alternativo" de DirectShow (la ruta del dispositivo): no cambia y no lleva `:`.
    pub device: String,
    /// `abajo-der`, `abajo-izq`, `arriba-der` o `arriba-izq`.
    pub position: String,
    /// Ancho, en % del video (10 a 40).
    pub size_pct: u32,
    /// Espejada, como se ve en las videollamadas.
    pub mirror: bool,
}

/// Con cámara, la imagen del juego pasa por la CPU para superponerla (no hay `overlay` para la captura de Windows):
/// a 1080p60 subió de 0,2 % a 9,7 % de CPU en la PC de Agus (2026-11-28). La cámara va a 30 fps.
pub fn video_filter_with_camera(monitor_idx: u32, fps: u32, monitor: (u32, u32), out: (u32, u32), cam: &Camera, cam_input: usize) -> String {
    let mut f = format!("ddagrab=output_idx={monitor_idx}:framerate={fps}:draw_mouse=0,hwdownload,format=bgra");
    if out != (monitor.0 & !1, monitor.1 & !1) {
        f.push_str(&format!(",scale={}:{}:flags=bilinear", out.0, out.1));
    }
    let w = ((out.0 * cam.size_pct.clamp(10, 40) / 100) & !1).max(64);
    let m = (out.1 / 40).max(8);
    let (x, y) = match cam.position.as_str() {
        "abajo-izq" => (format!("{m}"), format!("H-h-{m}")),
        "arriba-der" => (format!("W-w-{m}"), format!("{m}")),
        "arriba-izq" => (format!("{m}"), format!("{m}")),
        _ => (format!("W-w-{m}"), format!("H-h-{m}")),
    };
    let mirror = if cam.mirror { ",hflip" } else { "" };
    f.push_str(&format!(
        "[scr];[{cam_input}:v]setpts=PTS-STARTPTS,fps=30,scale={w}:-2{mirror},format=bgra[cam];\
         [scr][cam]overlay=x={x}:y={y}:eof_action=pass:repeatlast=1,format=nv12,{VIDEO_CLOCK}[v]"
    ));
    f
}

/// Las cámaras de DirectShow, de `ffmpeg -list_devices true -f dshow -i dummy`: (nombre, nombre alternativo).
pub fn parse_dshow_cameras(log: &str) -> Vec<(String, String)> {
    let mut out = Vec::new();
    let mut last: Option<String> = None;
    for line in log.lines() {
        let quoted = || {
            let a = line.find('"')?;
            let b = line.rfind('"')?;
            (b > a).then(|| line[a + 1..b].to_string())
        };
        if line.contains("Alternative name") {
            if let (Some(name), Some(alt)) = (last.take(), quoted()) {
                out.push((name, alt));
            }
        } else if line.trim_end().ends_with("(video)") {
            last = quoted();
        } else if line.contains('"') {
            last = None;
        }
    }
    out
}

/// Las cámaras conectadas (nombre, dispositivo).
pub fn list_cameras(ffmpeg: &Path) -> Vec<(String, String)> {
    command(ffmpeg)
        .args(["-hide_banner", "-list_devices", "true", "-f", "dshow", "-i", "dummy"])
        .stdin(std::process::Stdio::null())
        .output()
        .map(|o| parse_dshow_cameras(&String::from_utf8_lossy(&o.stderr)))
        .unwrap_or_default()
}

/// Los argumentos de la entrada de la cámara.
pub fn camera_input_args(cam: &Camera) -> Vec<String> {
    ["-f", "dshow", "-rtbufsize", "64M", "-i"].iter().map(|s| s.to_string()).chain([format!("video={}", cam.device)]).collect()
}

/// **Probar cámara:** un cuadro de la cámara en `out` (jpg).
pub fn camera_snapshot(ffmpeg: &Path, cam: &Camera, out: &Path) -> Result<(), String> {
    let vf = if cam.mirror { "scale=480:-2,hflip" } else { "scale=480:-2" };
    let st = command(ffmpeg)
        .args(["-hide_banner", "-loglevel", "error", "-y"])
        .args(camera_input_args(cam))
        .args(["-frames:v", "1", "-vf", vf])
        .arg(out)
        .stdin(std::process::Stdio::null())
        .status()
        .map_err(|e| format!("No pude abrir ffmpeg: {e}."))?;
    if st.success() { Ok(()) } else { Err("No pude abrir la cámara. ¿La está usando otro programa (Discord, OBS)?".into()) }
}

/// Opciones de cada codificador: baja latencia, sin cuadros B y un cuadro clave cada segmento.
pub fn encoder_args(encoder: &str, kbps: u32, fps: u32) -> Vec<String> {
    let gop = (fps * SEGMENT_SECS).to_string();
    let b = format!("{kbps}k");
    let max = format!("{}k", kbps * 4 / 3);
    let mut a: Vec<String> = vec!["-c:v".into(), encoder.into()];
    let extra: &[&str] = match encoder {
        "h264_nvenc" => &["-preset", "p4", "-tune", "ll", "-rc", "vbr"],
        "h264_amf" => &["-usage", "lowlatency", "-quality", "speed", "-rc", "vbr_peak"],
        "h264_qsv" => &["-preset", "veryfast"],
        "h264_mf" => &["-hw_encoding", "1"],
        _ => &[],
    };
    a.extend(extra.iter().map(|s| s.to_string()));
    a.extend(["-b:v", b.as_str(), "-maxrate", max.as_str(), "-bf", "0", "-g", gop.as_str()].iter().map(|s| s.to_string()));
    a.extend(["-force_key_frames".to_string(), format!("expr:gte(t,n_forced*{SEGMENT_SECS})")]);
    a
}

/// El modelo de RNNoise para voz grabada ("somnolent-hogwash", de GregorR/rnnoise-models: según su README, sin
/// derechos de autor). Lo usa `arnndn` en la supresión de ruido **Con IA**. Se escribe al lado de donde corre ffmpeg
/// (`rnnoise.rnnn`), así su ruta no lleva `:` ni `\`, que el filtro leería mal.
pub const RNNOISE_MODEL: &[u8] = include_bytes!("../../resources/rnnoise-sh.rnnn");
pub const RNNOISE_FILE: &str = "rnnoise.rnnn";

pub fn write_rnnoise(dir: &Path) -> Result<(), String> {
    std::fs::write(dir.join(RNNOISE_FILE), RNNOISE_MODEL).map_err(|e| format!("No pude preparar la supresión de ruido: {e}."))
}

/// Los filtros del micrófono.
#[derive(Debug, Clone, PartialEq)]
pub struct MicFilters {
    /// `off`, `normal`, `fuerte` o `ia`.
    pub noise: String,
    /// Corta los graves (golpes al escritorio, zumbido de 50 Hz).
    pub highpass: bool,
    /// Puerta de ruido: silencia lo que esté por debajo de `gate_db`.
    pub gate: bool,
    pub gate_db: i32,
    /// Compresor: emparejar lo que se dice bajo con lo que se grita.
    pub compressor: bool,
    /// 0 a 2.
    pub volume: f32,
}

impl MicFilters {
    pub fn uses_rnnoise(&self) -> bool {
        self.noise == "ia"
    }
}

/// La cadena de filtros de ffmpeg para el micrófono, en este orden: graves, ruido, puerta, compresor y volumen.
/// Probado el 2026-11-28 con voz de Windows (System.Speech) y ruido blanco, rosa y de 50 Hz: el ruido de fondo bajó
/// de -32,6 dB a -52 dB (**Fuerte**) y a -57 dB (**Con IA**), sin cambiar la voz.
pub fn mic_chain(f: &MicFilters) -> String {
    let mut c: Vec<String> = Vec::new();
    if f.highpass {
        c.push("highpass=f=90".into());
    }
    match f.noise.as_str() {
        "normal" => c.push("afftdn=nr=12:nf=-50:tn=1".into()),
        "fuerte" => c.push("afftdn=nr=24:nf=-40:tn=1".into()),
        "ia" => {
            c.push(format!("arnndn=m={RNNOISE_FILE}"));
            c.push("afftdn=nr=12:nf=-50:tn=1".into());
        }
        _ => {}
    }
    if f.gate {
        let thr = 10f64.powf(f.gate_db.clamp(-70, -10) as f64 / 20.0);
        c.push(format!("agate=threshold={thr:.5}:ratio=10:attack=3:release=200:range=0.003"));
    }
    if f.compressor {
        c.push("acompressor=threshold=0.125:ratio=3:attack=10:release=150:makeup=2".into());
    }
    c.push(format!("volume={:.2}", f.volume.clamp(0.0, 2.0)));
    c.join(",")
}

/// El audio de la grabación.
#[derive(Debug, Clone, PartialEq)]
pub enum Audio {
    None,
    /// Juego y apps, en estéreo.
    Stereo,
    /// Juego y apps en los canales 1 y 2, el micrófono en el 3, con estos filtros.
    WithMic(MicFilters),
}

pub struct RecordPlan {
    pub monitor_idx: u32,
    pub monitor: (u32, u32),
    pub resolution: String,
    pub fps: u32,
    pub encoder: String,
    pub audio: Audio,
    pub camera: Option<Camera>,
    /// Segmentos del anillo: los segundos del clip más un margen.
    pub wrap: u32,
}

pub fn wrap_for(seconds: u32) -> u32 {
    seconds.div_ceil(SEGMENT_SECS) + 3
}

/// Los argumentos de ffmpeg para grabar el anillo en la carpeta actual. El audio llega por stdin (PCM float de 32
/// bits, 48 kHz) desde el launcher: en estéreo, o en 3 canales con el micrófono aparte para filtrarlo antes de
/// mezclarlo.
pub fn record_args(p: &RecordPlan) -> Vec<String> {
    let out = output_size(p.monitor, &p.resolution);
    let kbps = bitrate_kbps(out.1, p.fps);
    let mut a: Vec<String> = ["-hide_banner", "-nostats", "-loglevel", "error", "-y"].iter().map(|s| s.to_string()).collect();
    // Entradas: el audio por stdin (si hay) y después la cámara (si hay).
    let cam_input = if p.audio == Audio::None { 0 } else { 1 };
    let mut graph = match &p.camera {
        Some(cam) => video_filter_with_camera(p.monitor_idx, p.fps, p.monitor, out, cam, cam_input),
        None => video_filter(p.monitor_idx, p.fps, &p.encoder, p.monitor, out),
    };
    match &p.audio {
        Audio::None => {}
        Audio::Stereo => graph.push_str(&format!(";[0:a]{AUDIO_CLOCK}[a]")),
        Audio::WithMic(f) => graph.push_str(&format!(
            ";[0:a]{AUDIO_CLOCK},asplit=2[ga][mi];[ga]pan=stereo|c0=c0|c1=c1[g];[mi]pan=mono|c0=c2,{},pan=stereo|c0=c0|c1=c0[m];\
             [g][m]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95:level=0[a]",
            mic_chain(f)
        )),
    }
    a.push("-filter_complex".into());
    a.push(graph);
    match &p.audio {
        Audio::None => {}
        Audio::Stereo | Audio::WithMic(_) => {
            let layout = if matches!(p.audio, Audio::WithMic(_)) { "3.0" } else { "stereo" };
            a.extend(
                ["-probesize", "32", "-analyzeduration", "0", "-fflags", "nobuffer", "-f", "f32le", "-ar", "48000", "-ch_layout", layout, "-i", "pipe:0"]
                    .iter()
                    .map(|s| s.to_string()),
            )
        }
    }
    if let Some(cam) = &p.camera {
        a.extend(camera_input_args(cam));
    }
    a.extend(["-map".to_string(), "[v]".to_string()]);
    match &p.audio {
        Audio::None => {}
        Audio::Stereo | Audio::WithMic(_) => a.extend(["-map", "[a]", "-c:a", "aac", "-b:a", "160k"].iter().map(|s| s.to_string())),
    }
    a.extend(encoder_args(&p.encoder, kbps, p.fps));
    let wrap = p.wrap.to_string();
    let seg = SEGMENT_SECS.to_string();
    a.extend(
        [
            "-f", "segment", "-segment_time", seg.as_str(), "-segment_wrap", wrap.as_str(), "-segment_format",
            "mpegts", "-segment_list", "buf.csv", "-segment_list_type", "csv", "-segment_list_size", wrap.as_str(), "seg%02d.ts",
        ]
        .iter()
        .map(|s| s.to_string()),
    );
    a
}

/// Un segmento terminado del anillo (de `buf.csv`): archivo, inicio y fin en segundos del reloj de la grabación.
#[derive(Debug, PartialEq, Clone)]
pub struct Segment {
    pub file: String,
    pub start: f64,
    pub end: f64,
}

pub fn parse_segment_list(csv: &str) -> Vec<Segment> {
    csv.lines()
        .filter_map(|l| {
            let mut it = l.trim().split(',');
            let file = it.next()?.trim().to_string();
            let start: f64 = it.next()?.trim().parse().ok()?;
            let end: f64 = it.next()?.trim().parse().ok()?;
            let ok = file.starts_with("seg") && file.ends_with(".ts") && file.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'.');
            ok.then_some(Segment { file, start, end })
        })
        .collect()
}

/// Prueba un codificador con 3 cuadros del monitor. Devuelve el tamaño del monitor si anduvo.
pub fn probe_encoder(ffmpeg: &Path, encoder: &str, monitor_idx: u32) -> Option<(u32, u32)> {
    let filter = if takes_gpu_frames(encoder) {
        format!("ddagrab=output_idx={monitor_idx}:framerate=30[v]")
    } else {
        format!("ddagrab=output_idx={monitor_idx}:framerate=30,hwdownload,format=bgra,format=nv12[v]")
    };
    let out = command(ffmpeg)
        .args(["-hide_banner", "-loglevel", "verbose", "-filter_complex", filter.as_str(), "-map", "[v]", "-frames:v", "3", "-c:v", encoder])
        .args(["-f", "null", "-"])
        .stdin(std::process::Stdio::null())
        .output()
        .ok()?;
    if !out.status.success() {
        return None;
    }
    monitor_size_from_log(&String::from_utf8_lossy(&out.stderr))
}

/// "Opened dxgi output 0 with dimensions 1920x1080" del log de ddagrab.
pub fn monitor_size_from_log(log: &str) -> Option<(u32, u32)> {
    let i = log.find("with dimensions ")?;
    let rest = &log[i + "with dimensions ".len()..];
    let dims: String = rest.chars().take_while(|c| c.is_ascii_digit() || *c == 'x').collect();
    let (w, h) = dims.split_once('x')?;
    Some((w.parse().ok()?, h.parse().ok()?))
}

/// Una ruta de segmento relativa a la carpeta del anillo: `<tramo>/segNN.ts` (el tramo es un número).
pub fn valid_segment_path(p: &str) -> bool {
    match p.split_once('/') {
        Some((dir, file)) => {
            !dir.is_empty()
                && dir.bytes().all(|b| b.is_ascii_digit())
                && file.starts_with("seg")
                && file.ends_with(".ts")
                && file.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'.')
        }
        None => false,
    }
}

/// Pega los segmentos (rutas `<tramo>/segNN.ts` dentro de `buffer`) en un .mp4 sin recodificar.
pub fn build_clip(ffmpeg: &Path, buffer: &Path, segments: &[String], out: &Path) -> Result<(), String> {
    if segments.is_empty() || !segments.iter().all(|s| valid_segment_path(s)) {
        return Err("No hay segmentos para armar el clip.".into());
    }
    let list = buffer.join("lista.txt");
    // Rutas relativas a la lista, que está en la carpeta del anillo.
    let body: String = segments.iter().map(|s| format!("file '{s}'\n")).collect();
    std::fs::write(&list, body).map_err(|e| format!("No pude preparar el clip: {e}."))?;
    let st = command(ffmpeg)
        .args(["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i"])
        .arg(&list)
        .args(["-c", "copy", "-movflags", "+faststart"])
        .arg(out)
        .stdin(std::process::Stdio::null())
        .status()
        .map_err(|e| format!("No pude guardar el clip: {e}."))?;
    if !st.success() {
        return Err("ffmpeg no pudo armar el clip.".into());
    }
    Ok(())
}

/// Lo que se deja del clip: los tramos con el juego al frente, en segundos desde el inicio del clip. `fg` son los
/// cambios de "el juego está al frente" (momento, al frente), en el mismo reloj que `clip_start` y `clip_end`. Los
/// ratos fuera del juego de menos de `min_gap` no se cortan (un Alt+Tab de medio segundo no molesta), y tampoco los
/// tramos de juego de menos de 0,5 s.
pub fn keep_ranges(clip_start: f64, clip_end: f64, fg: &[(f64, bool)], min_gap: f64) -> Vec<(f64, f64)> {
    // Cómo estaba al empezar el clip: el último cambio antes (si no hay, al frente).
    let mut state = fg.iter().rev().find(|(t, _)| *t <= clip_start).map(|(_, f)| *f).unwrap_or(true);
    let mut gaps: Vec<(f64, f64)> = Vec::new();
    let mut gap_from = if state { None } else { Some(clip_start) };
    for &(t, f) in fg.iter().filter(|(t, _)| *t > clip_start && *t < clip_end) {
        if f == state {
            continue;
        }
        state = f;
        if f {
            if let Some(a) = gap_from.take() {
                gaps.push((a, t));
            }
        } else {
            gap_from = Some(t);
        }
    }
    if let Some(a) = gap_from {
        gaps.push((a, clip_end));
    }
    let gaps: Vec<(f64, f64)> = gaps.into_iter().filter(|(a, b)| b - a >= min_gap).collect();
    let mut keep = Vec::new();
    let mut from = clip_start;
    for (a, b) in gaps {
        if a - from >= 0.5 {
            keep.push((from - clip_start, a - clip_start));
        }
        from = b;
    }
    if clip_end - from >= 0.5 {
        keep.push((from - clip_start, clip_end - clip_start));
    }
    keep
}

/// Deja solo los tramos `keep` del clip (recodifica: los cortes no caen en cuadros clave). Con un solo tramo que es
/// todo el clip, no hace nada.
pub fn cut_ranges(ffmpeg: &Path, input: &Path, keep: &[(f64, f64)], encoder: &str, kbps: u32, fps: u32, out: &Path) -> Result<(), String> {
    if keep.is_empty() {
        return Err("No quedó nada con el juego al frente.".into());
    }
    let mut g = String::new();
    for (i, (a, b)) in keep.iter().enumerate() {
        g.push_str(&format!(
            "[0:v]trim=start={a:.3}:end={b:.3},setpts=PTS-STARTPTS[v{i}];[0:a]atrim=start={a:.3}:end={b:.3},asetpts=PTS-STARTPTS[a{i}];"
        ));
    }
    for i in 0..keep.len() {
        g.push_str(&format!("[v{i}][a{i}]"));
    }
    g.push_str(&format!("concat=n={}:v=1:a=1[v][a]", keep.len()));
    // Del disco a la CPU: el codificador recibe cuadros comunes (QSV y AMF los suben solos a la placa).
    let mut enc = encoder_args(encoder, kbps, fps);
    if encoder == "h264_qsv" || encoder == "h264_amf" || encoder == "h264_nvenc" || encoder == "h264_mf" {
        enc.extend(["-pix_fmt".to_string(), "nv12".to_string()]);
    }
    let st = command(ffmpeg)
        .args(["-hide_banner", "-loglevel", "error", "-y", "-i"])
        .arg(input)
        .args(["-filter_complex", g.as_str(), "-map", "[v]", "-map", "[a]"])
        .args(enc)
        .args(["-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart"])
        .arg(out)
        .stdin(std::process::Stdio::null())
        .status()
        .map_err(|e| format!("No pude cortar el clip: {e}."))?;
    if st.success() { Ok(()) } else { Err("ffmpeg no pudo cortar lo que no era el juego.".into()) }
}

/// La tira de miniaturas de la timeline del editor: `n` cuadros repartidos en todo el clip, uno al lado del otro.
pub fn filmstrip(ffmpeg: &Path, video: &Path, duration: f64, n: u32, out: &Path) -> Result<(), String> {
    if let Some(d) = out.parent() {
        let _ = std::fs::create_dir_all(d);
    }
    let every = (duration / n.max(1) as f64).max(0.1);
    let vf = format!("fps=1/{every:.3},scale=160:-2,tile={n}x1");
    let st = command(ffmpeg)
        .args(["-hide_banner", "-loglevel", "error", "-y", "-i"])
        .arg(video)
        .args(["-frames:v", "1", "-vf", vf.as_str(), "-q:v", "5"])
        .arg(out)
        .stdin(std::process::Stdio::null())
        .status()
        .map_err(|e| format!("No pude armar la timeline: {e}."))?;
    if st.success() { Ok(()) } else { Err("ffmpeg no pudo armar la timeline.".into()) }
}

pub fn thumbnail(ffmpeg: &Path, video: &Path, thumb: &Path, at: f64) {
    if let Some(d) = thumb.parent() {
        let _ = std::fs::create_dir_all(d);
    }
    let _ = command(ffmpeg)
        .args(["-hide_banner", "-loglevel", "error", "-y", "-ss", format!("{at:.2}").as_str(), "-i"])
        .arg(video)
        .args(["-frames:v", "1", "-vf", "scale=384:-2"])
        .arg(thumb)
        .stdin(std::process::Stdio::null())
        .status();
}

/// Recorta sin recodificar (empieza en el cuadro clave anterior a `start`).
pub fn trim(ffmpeg: &Path, input: &Path, start: f64, end: f64, out: &Path) -> Result<(), String> {
    if !(start >= 0.0 && end > start + 0.5) {
        return Err("Elige un inicio y un fin con al menos medio segundo entre los dos.".into());
    }
    let st = command(ffmpeg)
        .args(["-hide_banner", "-loglevel", "error", "-y", "-ss", format!("{start:.3}").as_str(), "-to", format!("{end:.3}").as_str(), "-i"])
        .arg(input)
        .args(["-c", "copy", "-avoid_negative_ts", "make_zero", "-movflags", "+faststart"])
        .arg(out)
        .stdin(std::process::Stdio::null())
        .status()
        .map_err(|e| format!("No pude recortar: {e}."))?;
    if st.success() { Ok(()) } else { Err("ffmpeg no pudo recortar el clip.".into()) }
}

/// Duración en segundos (de la salida de `ffmpeg -i`, sin ffprobe).
pub fn duration(ffmpeg: &Path, video: &Path) -> Option<f64> {
    let out = command(ffmpeg).args(["-hide_banner", "-i"]).arg(video).stdin(std::process::Stdio::null()).output().ok()?;
    duration_from_log(&String::from_utf8_lossy(&out.stderr))
}

pub fn duration_from_log(log: &str) -> Option<f64> {
    let i = log.find("Duration: ")?;
    let t = log[i + 10..].split(',').next()?.trim();
    let mut parts = t.split(':');
    let h: f64 = parts.next()?.parse().ok()?;
    let m: f64 = parts.next()?.parse().ok()?;
    let s: f64 = parts.next()?.parse().ok()?;
    Some(h * 3600.0 + m * 60.0 + s)
}

/// **Probar micrófono:** guarda lo grabado tal cual (`original.wav`) y con los filtros (`filtrada.wav`) en `dir`, para
/// escucharlos uno al lado del otro.
pub fn mic_test(ffmpeg: &Path, dir: &Path, samples: &[f32], f: &MicFilters) -> Result<(), String> {
    use std::io::Write;
    std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    if f.uses_rnnoise() {
        write_rnnoise(dir)?;
    }
    let pcm: Vec<u8> = samples.iter().flat_map(|s| s.to_le_bytes()).collect();
    for (name, chain) in [("original.wav", "anull".to_string()), ("filtrada.wav", format!("{},alimiter=limit=0.95:level=0", mic_chain(f)))] {
        let mut child = command(ffmpeg)
            .args(["-hide_banner", "-loglevel", "error", "-y", "-f", "f32le", "-ar", "48000", "-ch_layout", "mono", "-i", "pipe:0", "-af"])
            .arg(&chain)
            .args(["-c:a", "pcm_s16le", name])
            .current_dir(dir)
            .stdin(std::process::Stdio::piped())
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .spawn()
            .map_err(|e| format!("No pude abrir ffmpeg: {e}."))?;
        if let Some(mut stdin) = child.stdin.take() {
            stdin.write_all(&pcm).map_err(|e| format!("No pude pasarle el audio a ffmpeg: {e}."))?;
        }
        let st = child.wait().map_err(|e| e.to_string())?;
        if !st.success() {
            return Err("ffmpeg no pudo aplicar los filtros del micrófono.".into());
        }
    }
    Ok(())
}

/// SHA-256 de un archivo, en hexadecimal.
pub fn sha256_file(path: &Path) -> Option<String> {
    use sha2::{Digest, Sha256};
    use std::io::Read;
    let mut f = std::fs::File::open(path).ok()?;
    let mut h = Sha256::new();
    let mut buf = vec![0u8; 1 << 20];
    loop {
        let n = f.read(&mut buf).ok()?;
        if n == 0 {
            break;
        }
        h.update(&buf[..n]);
    }
    Some(h.finalize().iter().map(|b| format!("{b:02x}")).collect())
}

/// Baja ffmpeg a `dest` y verifica el hash antes de dejarlo usable. Llama a `progress` con lo bajado y el total.
pub async fn download_ffmpeg(dest: &Path, progress: impl Fn(u64, Option<u64>)) -> Result<(), String> {
    use sha2::{Digest, Sha256};
    use std::io::Write;
    if let Some(d) = dest.parent() {
        std::fs::create_dir_all(d).map_err(|e| format!("No pude crear la carpeta de ffmpeg: {e}."))?;
    }
    let part: PathBuf = dest.with_extension("part");
    let mut res = reqwest::get(FFMPEG_URL).await.map_err(|e| format!("Sin conexión con descargas.cmleague.lat ({e})."))?;
    if res.status().as_u16() == 404 {
        return Err("ffmpeg todavía no está publicado en descargas.cmleague.lat. Prueba de nuevo más tarde.".into());
    }
    if !res.status().is_success() {
        return Err(format!("No se pudo bajar ffmpeg (HTTP {}).", res.status().as_u16()));
    }
    let total = res.content_length();
    let mut out = std::fs::File::create(&part).map_err(|e| format!("No pude guardar ffmpeg: {e}."))?;
    let mut h = Sha256::new();
    let mut got = 0u64;
    while let Some(chunk) = res.chunk().await.map_err(|e| format!("Se cortó la descarga ({e})."))? {
        out.write_all(&chunk).map_err(|e| format!("No pude guardar ffmpeg: {e}."))?;
        h.update(&chunk);
        got += chunk.len() as u64;
        progress(got, total);
    }
    drop(out);
    let hex: String = h.finalize().iter().map(|b| format!("{b:02x}")).collect();
    if hex != FFMPEG_SHA256 {
        let _ = std::fs::remove_file(&part);
        return Err("El ffmpeg bajado no es el esperado (el hash no coincide). No se usó.".into());
    }
    std::fs::rename(&part, dest).map_err(|e| format!("No pude guardar ffmpeg: {e}."))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bitrates() {
        assert_eq!(bitrate_kbps(1080, 60), 12_000);
        assert_eq!(bitrate_kbps(1080, 30), 7_200);
        assert_eq!(bitrate_kbps(1080, 120), 19_200);
        assert_eq!(bitrate_kbps(720, 120), 12_800);
        // 5 minutos: 150 segmentos más 3 de margen.
        assert_eq!(wrap_for(300), 153);
    }

    #[test]
    fn tamanos() {
        assert_eq!(output_size((1920, 1080), "1080"), (1920, 1080));
        assert_eq!(output_size((1920, 1080), "720"), (1280, 720));
        assert_eq!(output_size((2560, 1440), "1080"), (1920, 1080));
        assert_eq!(output_size((1280, 1024), "1080"), (1280, 1024));
        assert_eq!(output_size((1280, 1024), "720"), (900, 720));
        assert_eq!(output_size((3440, 1440), "native"), (3440, 1440));
    }

    #[test]
    fn filtros() {
        // NVENC sin escalar: todo en la GPU.
        assert_eq!(
            video_filter(0, 60, "h264_nvenc", (1920, 1080), (1920, 1080)),
            "ddagrab=output_idx=0:framerate=60:draw_mouse=0,setpts=(RTCTIME-RTCSTART)/(TB*1000000)[v]"
        );
        assert_eq!(
            video_filter(1, 60, "h264_nvenc", (2560, 1440), (1920, 1080)),
            "ddagrab=output_idx=1:framerate=60:draw_mouse=0,hwdownload,format=bgra,scale=1920:1080:flags=bilinear,format=nv12,setpts=(RTCTIME-RTCSTART)/(TB*1000000)[v]"
        );
        assert_eq!(
            video_filter(0, 30, "h264_mf", (1920, 1080), (1920, 1080)),
            "ddagrab=output_idx=0:framerate=30:draw_mouse=0,hwdownload,format=bgra,format=nv12,setpts=(RTCTIME-RTCSTART)/(TB*1000000)[v]"
        );
    }

    #[test]
    fn argumentos() {
        let p = RecordPlan {
            monitor_idx: 0,
            monitor: (1920, 1080),
            resolution: "1080".into(),
            fps: 60,
            encoder: "h264_nvenc".into(),
            audio: Audio::Stereo,
            camera: None,
            wrap: wrap_for(30),
        };
        let a = record_args(&p).join(" ");
        // Lo mismo que se probó a mano con el ffmpeg de BtbN el 2026-11-28.
        // Lo mismo que se probó con el ffmpeg de BtbN el 2026-11-28: video y audio con el mismo reloj, y la entrada de
        // audio sin esperar a analizarla.
        assert!(a.contains("-filter_complex ddagrab=output_idx=0:framerate=60:draw_mouse=0,setpts=(RTCTIME-RTCSTART)/(TB*1000000)[v];[0:a]asetpts=(RTCTIME-RTCSTART)/(TB*1000000)-NB_SAMPLES/SR/TB,aresample=async=1000:first_pts=0[a] -probesize 32 -analyzeduration 0 -fflags nobuffer -f f32le -ar 48000 -ch_layout stereo -i pipe:0 -map [v] -map [a] -c:a aac"));
        assert!(a.contains("-c:v h264_nvenc -preset p4 -tune ll -rc vbr -b:v 12000k -maxrate 16000k -bf 0 -g 120 -force_key_frames expr:gte(t,n_forced*2)"));
        assert!(a.ends_with("-segment_wrap 18 -segment_format mpegts -segment_list buf.csv -segment_list_type csv -segment_list_size 18 seg%02d.ts"));
        let mic = MicFilters { noise: "ia".into(), highpass: true, gate: true, gate_db: -40, compressor: true, volume: 1.0 };
        let con = record_args(&RecordPlan { audio: Audio::WithMic(mic), ..RecordPlan { audio: Audio::None, ..clone_plan(&p) } }).join(" ");
        // El grafo que se probó con la captura real y 3 canales por stdin.
        assert!(con.contains(
            "draw_mouse=0,setpts=(RTCTIME-RTCSTART)/(TB*1000000)[v];[0:a]asetpts=(RTCTIME-RTCSTART)/(TB*1000000)-NB_SAMPLES/SR/TB,aresample=async=1000:first_pts=0,asplit=2[ga][mi];[ga]pan=stereo|c0=c0|c1=c1[g];[mi]pan=mono|c0=c2,highpass=f=90,arnndn=m=rnnoise.rnnn,afftdn=nr=12:nf=-50:tn=1,agate=threshold=0.01000:ratio=10:attack=3:release=200:range=0.003,acompressor=threshold=0.125:ratio=3:attack=10:release=150:makeup=2,volume=1.00,pan=stereo|c0=c0|c1=c0[m];[g][m]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95:level=0[a]"
        ));
        assert!(con.contains("-ch_layout 3.0 -i pipe:0 -map [v] -map [a] -c:a aac"));
        let sin = record_args(&RecordPlan { audio: Audio::None, ..p }).join(" ");
        assert!(!sin.contains("pipe:0"));
        assert!(!sin.contains("0:a"));
    }

    fn clone_plan(p: &RecordPlan) -> RecordPlan {
        RecordPlan {
            monitor_idx: p.monitor_idx,
            monitor: p.monitor,
            resolution: p.resolution.clone(),
            fps: p.fps,
            encoder: p.encoder.clone(),
            audio: p.audio.clone(),
            camera: p.camera.clone(),
            wrap: p.wrap,
        }
    }

    #[test]
    fn camara() {
        let cam = Camera { device: "@device_sw_{860BB310}\\{A1}".into(), position: "abajo-der".into(), size_pct: 25, mirror: true };
        // El grafo que se probó el 2026-11-28 con una cámara simulada encima de la captura real.
        assert_eq!(
            video_filter_with_camera(0, 60, (1920, 1080), (1920, 1080), &cam, 1),
            "ddagrab=output_idx=0:framerate=60:draw_mouse=0,hwdownload,format=bgra[scr];[1:v]setpts=PTS-STARTPTS,fps=30,scale=480:-2,hflip,format=bgra[cam];[scr][cam]overlay=x=W-w-27:y=H-h-27:eof_action=pass:repeatlast=1,format=nv12,setpts=(RTCTIME-RTCSTART)/(TB*1000000)[v]"
        );
        let arriba = Camera { position: "arriba-izq".into(), size_pct: 99, mirror: false, ..cam.clone() };
        let g = video_filter_with_camera(1, 30, (2560, 1440), (1920, 1080), &arriba, 0);
        assert!(g.contains(",scale=1920:1080:flags=bilinear[scr];[0:v]"));
        // 40 % como mucho, sin espejo.
        assert!(g.contains("scale=768:-2,format=bgra[cam]"));
        assert!(g.contains("overlay=x=27:y=27:"));
        // Sin audio, la cámara es la entrada 0; con audio, la 1.
        let mut p = RecordPlan {
            monitor_idx: 0,
            monitor: (1920, 1080),
            resolution: "1080".into(),
            fps: 60,
            encoder: "h264_nvenc".into(),
            audio: Audio::None,
            camera: Some(cam.clone()),
            wrap: 18,
        };
        let a = record_args(&p).join(" ");
        assert!(a.contains("[0:v]setpts") && a.contains("-f dshow -rtbufsize 64M -i video=@device_sw_{860BB310}\\{A1} -map [v]"));
        p.audio = Audio::Stereo;
        let a = record_args(&p).join(" ");
        assert!(a.contains("[1:v]setpts") && a.contains("-i pipe:0 -f dshow"));
        assert_eq!(camera_input_args(&cam).last().unwrap(), "video=@device_sw_{860BB310}\\{A1}");
    }

    #[test]
    fn lista_de_camaras() {
        let log = r#"[dshow @ 0] "DroidCam Video" (video)
[dshow @ 0]   Alternative name "@device_sw_{860BB310-5D01-11D0-BD3B-00A0C911CE86}\{9E2FE7D6-4A3F-4C1A-B3E2-4D3E4F5A6B7C}"
[dshow @ 0] "Integrated Webcam" (video)
[dshow @ 0]   Alternative name "@device_pnp_\\?\usb#vid_0c45&pid_6a13&mi_00#6&1a2b&0&0000#{65e8773d-8f56-11d0-a3b9-00a0c9223196}\global"
[dshow @ 0] "Micrófono (Usb Audio Device)" (audio)
[dshow @ 0]   Alternative name "@device_cm_{33D9A762-90C8-11D0-BD43-00A0C911CE86}\wave_{1}"
"#;
        let c = parse_dshow_cameras(log);
        assert_eq!(c.len(), 2);
        assert_eq!(c[0].0, "DroidCam Video");
        assert!(c[0].1.starts_with("@device_sw_{860BB310"));
        assert_eq!(c[1].0, "Integrated Webcam");
        assert_eq!(parse_dshow_cameras("Could not enumerate video devices (or none found)."), vec![]);
    }

    #[test]
    fn filtros_del_microfono() {
        let base = MicFilters { noise: "off".into(), highpass: false, gate: false, gate_db: -40, compressor: false, volume: 1.5 };
        assert_eq!(mic_chain(&base), "volume=1.50");
        let normal = MicFilters { noise: "normal".into(), highpass: true, ..base.clone() };
        assert_eq!(mic_chain(&normal), "highpass=f=90,afftdn=nr=12:nf=-50:tn=1,volume=1.50");
        let fuerte = MicFilters { noise: "fuerte".into(), gate: true, gate_db: -60, compressor: true, volume: 9.0, ..base.clone() };
        assert_eq!(
            mic_chain(&fuerte),
            "afftdn=nr=24:nf=-40:tn=1,agate=threshold=0.00100:ratio=10:attack=3:release=200:range=0.003,acompressor=threshold=0.125:ratio=3:attack=10:release=150:makeup=2,volume=2.00"
        );
        assert!(!fuerte.uses_rnnoise());
        assert!(MicFilters { noise: "ia".into(), ..base }.uses_rnnoise());
        // El modelo de RNNoise viene adentro del launcher.
        assert!(RNNOISE_MODEL.starts_with(b"rnnoise-nu model file version 1"));
    }

    #[test]
    fn alt_tab() {
        // Siempre al frente: todo el clip.
        assert_eq!(keep_ranges(100.0, 130.0, &[], 1.0), vec![(0.0, 30.0)]);
        // Alt+Tab de 105 a 112: se saca.
        let fg = [(50.0, true), (105.0, false), (112.0, true)];
        assert_eq!(keep_ranges(100.0, 130.0, &fg, 1.0), vec![(0.0, 5.0), (12.0, 30.0)]);
        // Uno de medio segundo no se corta.
        let fg = [(105.0, false), (105.5, true)];
        assert_eq!(keep_ranges(100.0, 130.0, &fg, 1.0), vec![(0.0, 30.0)]);
        // Empieza afuera del juego y vuelve a los 110.
        let fg = [(90.0, false), (110.0, true)];
        assert_eq!(keep_ranges(100.0, 130.0, &fg, 1.0), vec![(10.0, 30.0)]);
        // Termina afuera.
        let fg = [(125.0, false)];
        assert_eq!(keep_ranges(100.0, 130.0, &fg, 1.0), vec![(0.0, 25.0)]);
        // Todo afuera.
        let fg = [(10.0, false)];
        assert_eq!(keep_ranges(100.0, 130.0, &fg, 1.0), Vec::<(f64, f64)>::new());
        // Cambios repetidos con el mismo estado no cuentan.
        let fg = [(101.0, true), (102.0, true), (120.0, false), (121.0, false), (125.0, true)];
        assert_eq!(keep_ranges(100.0, 130.0, &fg, 1.0), vec![(0.0, 20.0), (25.0, 30.0)]);
    }

    #[test]
    fn lista_de_segmentos() {
        let csv = "seg03.ts,6.000000,8.000000\nseg04.ts,8.000000,10.000000\n../x.ts,1,2\nseg05.ts,10.0,12.0\r\n";
        let l = parse_segment_list(csv);
        assert_eq!(l.len(), 3);
        assert_eq!(l[2], Segment { file: "seg05.ts".into(), start: 10.0, end: 12.0 });
        assert!(valid_segment_path("3/seg05.ts"));
        assert!(valid_segment_path("12/seg100.ts"));
        assert!(!valid_segment_path("seg05.ts"));
        assert!(!valid_segment_path("../seg05.ts"));
        assert!(!valid_segment_path("3/../x.ts"));
        assert!(!valid_segment_path("a/seg05.ts"));
    }

    #[test]
    fn logs() {
        assert_eq!(monitor_size_from_log("[Parsed_ddagrab_0 @ 0x] Opened dxgi output 0 with dimensions 1920x1080\n"), Some((1920, 1080)));
        assert_eq!(monitor_size_from_log("nada"), None);
        assert_eq!(duration_from_log("  Duration: 00:00:31.78, start: 0.02, bitrate: 11155 kb/s"), Some(31.78));
    }
}
