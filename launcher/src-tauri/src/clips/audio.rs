//! Audio de los clips: el juego (siempre), las apps que elija el jugador (Discord, Chrome…) y el micrófono, mandados
//! a ffmpeg por stdin como PCM float de 32 bits a 48 kHz.
//!
//! - **Juego y apps:** captura de audio de un proceso de WASAPI (Windows 10 2004 o más nuevo), por PID. El PID del
//!   juego sale de su ventana y el de las apps de la lista de procesos de Windows (`CreateToolhelp32Snapshot`): no se
//!   abre ningún proceso, la captura la hace el servicio de audio de Windows, así que el anticheat no ve ningún
//!   handle. Si no se puede (Windows viejo), todo lo que suena en la PC (loopback de la salida predeterminada).
//! - **Canales:** sin micrófono, estéreo (juego y apps mezclados). Con micrófono, 3 canales: juego y apps en los dos
//!   primeros y el micrófono solo en el tercero, para que ffmpeg le aplique sus filtros (`media::mic_chain`) antes de
//!   mezclarlo. Todo sale del mismo reloj, así que no se desfasan.
//! - **Reloj:** Windows no manda nada mientras no suena nada. El escritor cuenta las muestras contra el reloj y
//!   rellena con silencio, así el audio dura lo mismo que el video.

use std::collections::{HashMap, VecDeque};
use std::io::Write;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};

use serde::Serialize;

pub const RATE: u64 = 48_000;
/// Las fuentes se capturan siempre en estéreo (Windows convierte).
const SRC_CH: usize = 2;
/// Bytes por cuadro de una fuente (2 canales de f32).
const FRAME: usize = 4 * SRC_CH;
/// Lo máximo que se guarda de una fuente sin mandar (si se adelanta, se descarta lo viejo).
const MAX_QUEUE_FRAMES: usize = (RATE as usize) / 5;
/// Cada cuánto se buscan de nuevo los procesos de las apps elegidas (las que se abren o cierran).
const RESCAN: Duration = Duration::from_secs(5);

/// Un proceso de Windows (de la lista de procesos, sin abrirlo).
#[derive(Debug, Clone, PartialEq)]
pub struct Proc {
    pub pid: u32,
    pub parent: u32,
    pub exe: String,
}

/// Los procesos "raíz" de las apps elegidas: los de ese `.exe` cuyo padre no es del mismo `.exe` (Discord y Chrome
/// tienen muchos procesos; el sonido sale de un hijo, y la captura de un proceso incluye a sus hijos). Nunca los del
/// `.exe` del juego: el juego ya se graba solo y saldría dos veces.
pub fn app_roots(procs: &[Proc], apps: &[String], game_exe: Option<&str>) -> Vec<u32> {
    let by_pid: HashMap<u32, &Proc> = procs.iter().map(|p| (p.pid, p)).collect();
    let wanted = |exe: &str| {
        apps.iter().any(|a| a.eq_ignore_ascii_case(exe)) && !game_exe.is_some_and(|g| g.eq_ignore_ascii_case(exe))
    };
    let mut out: Vec<u32> = procs
        .iter()
        .filter(|p| p.pid != 0 && wanted(&p.exe))
        .filter(|p| !by_pid.get(&p.parent).is_some_and(|parent| parent.exe.eq_ignore_ascii_case(&p.exe)))
        .map(|p| p.pid)
        .collect();
    out.sort_unstable();
    out.dedup();
    out
}

/// Una app que se puede elegir en la ventana de Clips.
#[derive(Serialize, Debug, Clone, PartialEq)]
pub struct AppInfo {
    pub exe: String,
    /// Está usando el audio ahora (tiene una sesión de audio activa).
    pub playing: bool,
}

/// Un micrófono de Windows.
#[derive(Serialize, Debug, Clone, PartialEq)]
pub struct MicInfo {
    pub id: String,
    pub name: String,
}

#[cfg(windows)]
pub mod sys {
    use super::*;
    use wasapi::{AudioCaptureClient, AudioClient, DeviceEnumerator, Direction, Handle, SampleType, SessionState, StreamMode, WaveFormat};

    pub struct Source {
        _client: AudioClient,
        capture: AudioCaptureClient,
        _event: Handle,
        pub queue: VecDeque<u8>,
    }

    fn format() -> WaveFormat {
        WaveFormat::new(32, 32, SampleType::Float, RATE as usize, SRC_CH, None)
    }

    fn start(mut client: AudioClient) -> Option<Source> {
        let mode = StreamMode::EventsShared { autoconvert: true, buffer_duration_hns: 2_000_000 };
        client.initialize_client(&format(), Direction::Capture, mode, None).ok()?;
        let event = client.set_get_eventhandle().ok()?;
        let capture = client.get_audiocaptureclient().ok()?;
        client.start_stream().ok()?;
        Some(Source { _client: client, capture, _event: event, queue: VecDeque::new() })
    }

    /// El audio de un proceso y sus hijos.
    pub fn process(pid: u32) -> Option<Source> {
        start(AudioClient::new_application_loopback_client(pid, true).ok()?)
    }

    /// Todo lo que suena en la salida de audio predeterminada.
    pub fn system() -> Option<Source> {
        let dev = DeviceEnumerator::new().ok()?.get_default_device(Direction::Render).ok()?;
        start(dev.get_iaudioclient().ok()?)
    }

    /// Un micrófono (por su id) o el predeterminado de Windows.
    pub fn mic(id: Option<&str>) -> Option<Source> {
        let en = DeviceEnumerator::new().ok()?;
        let dev = match id {
            Some(id) => en.get_device(id).ok().or_else(|| en.get_default_device(Direction::Capture).ok())?,
            None => en.get_default_device(Direction::Capture).ok()?,
        };
        start(dev.get_iaudioclient().ok()?)
    }

    impl Source {
        /// Lee lo que haya llegado. `false` si dejó de andar (el proceso se cerró o se desconectó el dispositivo).
        pub fn pull(&mut self) -> bool {
            loop {
                match self.capture.get_next_packet_size() {
                    Ok(Some(0)) | Ok(None) => return true,
                    Ok(Some(_)) => {
                        if self.capture.read_from_device_to_deque(&mut self.queue).is_err() {
                            return false;
                        }
                    }
                    Err(_) => return false,
                }
            }
        }
    }

    pub fn init_com() {
        let _ = wasapi::initialize_mta();
    }

    /// La lista de procesos de Windows (sin abrir ninguno).
    pub fn processes() -> Vec<Proc> {
        use windows_sys::Win32::Foundation::{CloseHandle, INVALID_HANDLE_VALUE};
        use windows_sys::Win32::System::Diagnostics::ToolHelp::{
            CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W, TH32CS_SNAPPROCESS,
        };
        let mut out = Vec::new();
        unsafe {
            let snap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
            if snap == INVALID_HANDLE_VALUE || snap.is_null() {
                return out;
            }
            let mut e: PROCESSENTRY32W = std::mem::zeroed();
            e.dwSize = std::mem::size_of::<PROCESSENTRY32W>() as u32;
            let mut ok = Process32FirstW(snap, &mut e) != 0;
            while ok {
                let len = e.szExeFile.iter().position(|&c| c == 0).unwrap_or(e.szExeFile.len());
                out.push(Proc {
                    pid: e.th32ProcessID,
                    parent: e.th32ParentProcessID,
                    exe: String::from_utf16_lossy(&e.szExeFile[..len]),
                });
                ok = Process32NextW(snap, &mut e) != 0;
            }
            CloseHandle(snap);
        }
        out
    }

    /// Los `.exe` que tienen una sesión de audio en alguna salida (y si está sonando ahora).
    pub fn audio_apps() -> Vec<AppInfo> {
        init_com();
        let procs = processes();
        let exe_of: HashMap<u32, &str> = procs.iter().map(|p| (p.pid, p.exe.as_str())).collect();
        let mut out: Vec<AppInfo> = Vec::new();
        let Ok(en) = DeviceEnumerator::new() else { return out };
        let Ok(devices) = en.get_device_collection(Direction::Render) else { return out };
        for dev in &devices {
            let Ok(dev) = dev else { continue };
            let Ok(sessions) = dev.get_iaudiosessionmanager().and_then(|m| m.get_audiosessionenumerator()) else { continue };
            for i in 0..sessions.get_count().unwrap_or(0) {
                let Ok(s) = sessions.get_session(i) else { continue };
                let pid = s.get_process_id().unwrap_or(0);
                let Some(exe) = exe_of.get(&pid).copied().filter(|_| pid != 0) else { continue };
                let playing = matches!(s.get_state(), Ok(SessionState::Active));
                match out.iter_mut().find(|a| a.exe.eq_ignore_ascii_case(exe)) {
                    Some(a) => a.playing |= playing,
                    None => out.push(AppInfo { exe: exe.to_string(), playing }),
                }
            }
        }
        out.sort_by_key(|a| a.exe.to_ascii_lowercase());
        out
    }

    /// Los micrófonos conectados.
    pub fn mics() -> Vec<MicInfo> {
        init_com();
        let mut out = Vec::new();
        let Ok(en) = DeviceEnumerator::new() else { return out };
        let Ok(devices) = en.get_device_collection(Direction::Capture) else { return out };
        for dev in &devices {
            let Ok(dev) = dev else { continue };
            if let (Ok(id), Ok(name)) = (dev.get_id(), dev.get_friendlyname()) {
                out.push(MicInfo { id, name });
            }
        }
        out
    }
}

/// Saca `frames` cuadros estéreo de la cola, los multiplica por `gain` y los suma a `out` (lo que falta, silencio).
fn add_frames(q: &mut VecDeque<u8>, frames: usize, gain: f32, out: &mut [f32]) {
    let have = (q.len() / FRAME).min(frames);
    let mut b = [0u8; 4];
    for s in out.iter_mut().take(have * SRC_CH) {
        for x in b.iter_mut() {
            *x = q.pop_front().unwrap_or(0);
        }
        *s += f32::from_le_bytes(b) * gain;
    }
}

/// Descarta lo más viejo si una fuente se adelantó más de `MAX_QUEUE_FRAMES`.
fn trim_queue(q: &mut VecDeque<u8>) {
    let max = MAX_QUEUE_FRAMES * FRAME;
    if q.len() > max {
        let drop = (q.len() - max) / FRAME * FRAME;
        q.drain(..drop);
    }
}

/// Arma el bloque que va a ffmpeg: estéreo (`mic` None) o 3 canales (juego L, juego R, micrófono en mono).
pub fn interleave(game: &[f32], mic: Option<&[f32]>, out: &mut Vec<u8>) {
    out.clear();
    let frames = game.len() / SRC_CH;
    for i in 0..frames {
        let l = game[i * 2].clamp(-1.0, 1.0);
        let r = game[i * 2 + 1].clamp(-1.0, 1.0);
        out.extend_from_slice(&l.to_le_bytes());
        out.extend_from_slice(&r.to_le_bytes());
        if let Some(m) = mic {
            let v = ((m[i * 2] + m[i * 2 + 1]) * 0.5).clamp(-1.0, 1.0);
            out.extend_from_slice(&v.to_le_bytes());
        }
    }
}

/// Cuántos cuadros tendrían que haberse mandado a esta altura.
pub fn frames_due(elapsed: Duration) -> u64 {
    elapsed.as_micros() as u64 * RATE / 1_000_000
}

pub struct AudioOptions {
    pub game_pid: Option<u32>,
    /// `.exe` de las apps elegidas.
    pub apps: Vec<String>,
    /// 0 a 2.
    pub game_volume: f32,
    pub apps_volume: f32,
    pub mic: bool,
    pub mic_device: Option<String>,
}

impl AudioOptions {
    /// Canales que van a ffmpeg.
    pub fn channels(&self) -> usize {
        if self.mic { 3 } else { 2 }
    }
}

/// Corre hasta que `stop` se prende o ffmpeg cierra stdin. Siempre manda audio (silencio si no hay fuentes), porque
/// ffmpeg espera la entrada de audio para avanzar.
pub fn run(mut sink: impl Write, opts: AudioOptions, stop: Arc<AtomicBool>) {
    #[cfg(windows)]
    sys::init_com();
    #[cfg(windows)]
    let (mut game, game_exe) = {
        let exe = opts.game_pid.and_then(|pid| sys::processes().into_iter().find(|p| p.pid == pid)).map(|p| p.exe);
        // Si no anda la captura del proceso (Windows viejo), todo lo que suena en la PC: ahí ya están las apps.
        match opts.game_pid.and_then(sys::process) {
            Some(s) => (Some(s), exe),
            None => (sys::system(), None),
        }
    };
    #[cfg(windows)]
    let system_fallback = game_exe.is_none();
    #[cfg(windows)]
    let mut apps: HashMap<u32, sys::Source> = HashMap::new();
    #[cfg(windows)]
    let mut last_scan: Option<Instant> = None;
    #[cfg(windows)]
    let mut mic = if opts.mic { sys::mic(opts.mic_device.as_deref()) } else { None };

    let opened = Instant::now();
    let mut start = Instant::now();
    // Descartar lo capturado mientras ffmpeg arrancaba (ver el reanclaje, abajo).
    let mut flush = false;
    let mut sent: u64 = 0;
    let mut gbuf: Vec<f32> = Vec::new();
    let mut mbuf: Vec<f32> = Vec::new();
    let mut bytes: Vec<u8> = Vec::new();
    while !stop.load(Ordering::Relaxed) {
        std::thread::sleep(Duration::from_millis(10));
        #[cfg(windows)]
        {
            // Las apps elegidas: se suman las que se abren y se sacan las que se cierran.
            if !system_fallback && !opts.apps.is_empty() && last_scan.map_or(true, |t| t.elapsed() >= RESCAN) {
                last_scan = Some(Instant::now());
                let roots = app_roots(&sys::processes(), &opts.apps, game_exe.as_deref());
                apps.retain(|pid, _| roots.contains(pid));
                for pid in roots {
                    if !apps.contains_key(&pid) {
                        if let Some(s) = sys::process(pid) {
                            apps.insert(pid, s);
                        }
                    }
                }
            }
            if game.as_mut().is_some_and(|s| !s.pull()) {
                game = None;
            }
            apps.retain(|_, s| s.pull());
            if mic.as_mut().is_some_and(|s| !s.pull()) {
                mic = None;
            }
        }
        let due = frames_due(start.elapsed());
        let n = due.saturating_sub(sent) as usize;
        if n == 0 {
            continue;
        }
        #[cfg(windows)]
        if std::mem::take(&mut flush) {
            for q in game.iter_mut().map(|s| &mut s.queue).chain(apps.values_mut().map(|s| &mut s.queue)).chain(mic.iter_mut().map(|s| &mut s.queue)) {
                q.clear();
            }
        }
        #[cfg(not(windows))]
        let _ = std::mem::take(&mut flush);
        gbuf.clear();
        gbuf.resize(n * SRC_CH, 0.0);
        mbuf.clear();
        mbuf.resize(n * SRC_CH, 0.0);
        #[cfg(windows)]
        {
            if let Some(s) = game.as_mut() {
                add_frames(&mut s.queue, n, opts.game_volume, &mut gbuf);
                trim_queue(&mut s.queue);
            }
            for s in apps.values_mut() {
                add_frames(&mut s.queue, n, opts.apps_volume, &mut gbuf);
                trim_queue(&mut s.queue);
            }
            if let Some(s) = mic.as_mut() {
                add_frames(&mut s.queue, n, 1.0, &mut mbuf);
                trim_queue(&mut s.queue);
            }
        }
        interleave(&gbuf, opts.mic.then_some(mbuf.as_slice()), &mut bytes);
        let writing = Instant::now();
        if sink.write_all(&bytes).is_err() {
            break;
        }
        sent += n as u64;
        // El reanclaje: al arrancar, ffmpeg tarda en empezar a leer (inicia la captura y el codificador) y la escritura
        // se queda esperando. Cuando por fin lee, es cuando arranca la captura: desde ahí cuenta el reloj del audio, y lo
        // capturado mientras tanto se descarta. Sin esto, el audio quedaba corrido justo lo que tardaba ffmpeg en
        // arrancar (Agus, 2026-11-28: "disparo y tarda como 0.5 segundos en sonar").
        if opened.elapsed() < REANCHOR_WINDOW && writing.elapsed() >= REANCHOR_BLOCK {
            start = Instant::now();
            flush = true;
        }
    }
}

/// Una escritura que tarda más que esto en los primeros segundos quiere decir que ffmpeg todavía no leía.
const REANCHOR_BLOCK: Duration = Duration::from_millis(30);
const REANCHOR_WINDOW: Duration = Duration::from_secs(8);

/// Graba `secs` segundos de un micrófono, en mono (para **Probar micrófono**).
#[cfg(windows)]
pub fn record_mic(device: Option<&str>, secs: u32) -> Result<Vec<f32>, String> {
    sys::init_com();
    let mut src = sys::mic(device).ok_or("No pude abrir el micrófono.")?;
    let total = RATE as usize * secs as usize;
    let mut out: Vec<f32> = Vec::with_capacity(total);
    let start = Instant::now();
    while out.len() < total && start.elapsed() < Duration::from_secs(secs as u64 + 3) {
        std::thread::sleep(Duration::from_millis(20));
        if !src.pull() {
            return Err("El micrófono dejó de responder.".into());
        }
        let frames = src.queue.len() / FRAME;
        let mut buf = vec![0.0f32; frames * SRC_CH];
        add_frames(&mut src.queue, frames, 1.0, &mut buf);
        out.extend(buf.chunks(2).map(|c| (c[0] + c[1]) * 0.5));
    }
    out.truncate(total);
    if out.is_empty() {
        return Err("El micrófono no mandó sonido.".into());
    }
    Ok(out)
}

#[cfg(not(windows))]
pub fn record_mic(_device: Option<&str>, _secs: u32) -> Result<Vec<f32>, String> {
    Err("Solo en Windows.".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn p(pid: u32, parent: u32, exe: &str) -> Proc {
        Proc { pid, parent, exe: exe.into() }
    }

    #[test]
    fn raices_de_las_apps() {
        let procs = vec![
            p(4, 0, "System"),
            p(100, 1, "explorer.exe"),
            p(200, 100, "Discord.exe"),
            p(201, 200, "Discord.exe"),
            p(202, 200, "Discord.exe"),
            p(300, 100, "chrome.exe"),
            p(301, 300, "chrome.exe"),
            p(400, 100, "CMLauncher.exe"),
            p(401, 400, "CMLauncher.exe"),
            p(500, 100, "Spotify.exe"),
        ];
        let apps = vec!["discord.exe".to_string(), "Chrome.exe".to_string(), "CMLauncher.exe".to_string()];
        // Solo las raíces; el .exe del juego nunca (ya se graba).
        assert_eq!(app_roots(&procs, &apps, Some("CMLauncher.exe")), vec![200, 300]);
        assert_eq!(app_roots(&procs, &[], Some("CMLauncher.exe")), Vec::<u32>::new());
        // Sin el juego, CMLauncher.exe se graba como cualquier app.
        assert_eq!(app_roots(&procs, &apps, None), vec![200, 300, 400]);
    }

    #[test]
    fn reloj() {
        assert_eq!(frames_due(Duration::from_millis(10)), 480);
        assert_eq!(frames_due(Duration::from_secs(30)), 1_440_000);
    }

    #[test]
    fn canales() {
        let mut out = Vec::new();
        interleave(&[0.5, -0.5, 2.0, -2.0], Some(&[0.2, 0.4, 1.0, 1.0]), &mut out);
        let v: Vec<f32> = out.chunks(4).map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]])).collect();
        // Juego L, juego R, micrófono (promedio de sus dos canales), y recortado a ±1.
        assert_eq!(v.len(), 6);
        assert_eq!(v[0], 0.5);
        assert_eq!(v[1], -0.5);
        assert!((v[2] - 0.3).abs() < 1e-6);
        assert_eq!(&v[3..], &[1.0, -1.0, 1.0]);
        interleave(&[0.1, 0.2], None, &mut out);
        assert_eq!(out.len(), 8);
    }

    #[test]
    fn colas() {
        let mut q: VecDeque<u8> = VecDeque::new();
        for v in [0.25f32, -0.25] {
            q.extend(v.to_le_bytes());
        }
        let mut out = [0.5f32; 4];
        // Pide 2 cuadros y hay 1: suma al primero, el segundo queda como estaba.
        add_frames(&mut q, 2, 2.0, &mut out);
        assert_eq!(out, [1.0, 0.0, 0.5, 0.5]);
        assert!(q.is_empty());

        let mut big: VecDeque<u8> = std::iter::repeat(0u8).take((MAX_QUEUE_FRAMES + 100) * FRAME).collect();
        trim_queue(&mut big);
        assert_eq!(big.len(), MAX_QUEUE_FRAMES * FRAME);
    }

    /// Un stdin de ffmpeg que no lee durante los primeros 200 ms (como mientras arranca la captura).
    struct SlowStart {
        first: bool,
        buf: Vec<u8>,
    }

    impl Write for SlowStart {
        fn write(&mut self, b: &[u8]) -> std::io::Result<usize> {
            if std::mem::take(&mut self.first) {
                std::thread::sleep(Duration::from_millis(200));
            }
            self.buf.extend_from_slice(b);
            Ok(b.len())
        }
        fn flush(&mut self) -> std::io::Result<()> {
            Ok(())
        }
    }

    #[test]
    fn reancla_cuando_ffmpeg_arranca() {
        let stop = Arc::new(AtomicBool::new(false));
        let s2 = stop.clone();
        let t = std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(420));
            s2.store(true, Ordering::Relaxed);
        });
        let mut sink = SlowStart { first: true, buf: Vec::new() };
        let opts = AudioOptions { game_pid: None, apps: vec![], game_volume: 1.0, apps_volume: 1.0, mic: false, mic_device: None };
        run(&mut sink, opts, stop);
        t.join().unwrap();
        // Sin reanclar se mandarían los 200 ms de espera de golpe (unos 20.000 cuadros en 420 ms). Reanclado, solo lo
        // que pasó después de que ffmpeg empezó a leer (unos 10.000).
        let frames = sink.buf.len() / 8;
        assert!(frames > 6_000 && frames < 14_000, "{frames}");
    }

    #[test]
    fn manda_silencio_sin_fuentes() {
        let stop = Arc::new(AtomicBool::new(false));
        let s2 = stop.clone();
        let t = std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(120));
            s2.store(true, Ordering::Relaxed);
        });
        let mut buf: Vec<u8> = Vec::new();
        let opts = AudioOptions { game_pid: None, apps: vec![], game_volume: 1.0, apps_volume: 1.0, mic: true, mic_device: None };
        assert_eq!(opts.channels(), 3);
        run(&mut buf, opts, stop);
        t.join().unwrap();
        // Unos 100 ms de audio en 3 canales, con margen por el planificador.
        let frames = buf.len() / 12;
        assert!(frames > 3000 && frames < 9000, "{frames}");
        assert_eq!(buf.len() % 12, 0);
    }
}
