//! La galería: los clips de la carpeta (`Videos\CMLeague Clips`), con su nombre, favorito, tipo y mapa guardados
//! aparte (`clips.json` en la carpeta de datos del launcher). Borrar manda el clip a la Papelera de reciclaje.

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

/// Lo que se guarda de cada clip (por nombre de archivo).
#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(default)]
pub struct Meta {
    pub title: String,
    pub favorite: bool,
    /// `manual`, `3k`, `4k`, `ace` o `clutch`.
    pub kind: String,
    pub map: Option<String>,
    /// Unix en segundos.
    pub created: i64,
    pub duration: Option<f64>,
}

#[derive(Serialize, Clone, Debug)]
pub struct ClipInfo {
    pub file: String,
    pub title: String,
    pub favorite: bool,
    pub kind: String,
    pub map: Option<String>,
    pub created: i64,
    pub duration: Option<f64>,
    pub size: u64,
    pub thumb: bool,
}

pub type Index = BTreeMap<String, Meta>;

/// Solo nombres de archivo de clips: sin carpetas, sin `..` y terminados en `.mp4`. La galería solo trabaja con lo que
/// está adentro de la carpeta de clips.
pub fn valid_file(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 180
        && name.ends_with(".mp4")
        && !name.starts_with('.')
        && !name.contains("..")
        && name.chars().all(|c| c.is_alphanumeric() || matches!(c, ' ' | '-' | '_' | '.' | '(' | ')'))
}

/// El nombre que el jugador le pone a un clip: sin caracteres raros y con un largo razonable.
pub fn clean_title(t: &str) -> String {
    let t: String = t.chars().filter(|c| !c.is_control()).collect();
    t.trim().chars().take(80).collect()
}

pub fn load_index(file: &Path) -> Index {
    std::fs::read(file).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default()
}

pub fn save_index(file: &Path, idx: &Index) -> Result<(), String> {
    if let Some(d) = file.parent() {
        let _ = std::fs::create_dir_all(d);
    }
    let json = serde_json::to_vec_pretty(idx).map_err(|e| e.to_string())?;
    let tmp = file.with_extension("tmp");
    std::fs::write(&tmp, json).map_err(|e| format!("No pude guardar la galería: {e}."))?;
    std::fs::rename(&tmp, file).map_err(|e| format!("No pude guardar la galería: {e}."))
}

pub fn thumb_path(dir: &Path, file: &str) -> PathBuf {
    dir.join(".miniaturas").join(format!("{file}.jpg"))
}

/// La tira de miniaturas de la timeline del editor.
pub fn strip_path(dir: &Path, file: &str) -> PathBuf {
    dir.join(".miniaturas").join(format!("{file}.tira.jpg"))
}

/// Los clips de la carpeta, del más nuevo al más viejo. Los que no están en el índice (copiados a mano) aparecen igual.
pub fn list(dir: &Path, idx: &Index) -> Vec<ClipInfo> {
    let mut out: Vec<ClipInfo> = std::fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .filter_map(|e| {
            let name = e.file_name().to_string_lossy().into_owned();
            if !valid_file(&name) {
                return None;
            }
            let md = e.metadata().ok()?;
            if !md.is_file() {
                return None;
            }
            let modified = md
                .modified()
                .ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_secs() as i64)
                .unwrap_or(0);
            let m = idx.get(&name).cloned().unwrap_or_default();
            Some(ClipInfo {
                title: if m.title.is_empty() { name.trim_end_matches(".mp4").to_string() } else { m.title },
                favorite: m.favorite,
                kind: if m.kind.is_empty() { "manual".into() } else { m.kind },
                map: m.map,
                created: if m.created > 0 { m.created } else { modified },
                duration: m.duration,
                size: md.len(),
                thumb: thumb_path(dir, &name).is_file(),
                file: name,
            })
        })
        .collect();
    out.sort_by(|a, b| b.created.cmp(&a.created).then_with(|| b.file.cmp(&a.file)));
    out
}

/// Lo que ocupan los clips (sin las miniaturas).
pub fn disk_usage(dir: &Path) -> u64 {
    std::fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .filter(|e| valid_file(&e.file_name().to_string_lossy()))
        .filter_map(|e| e.metadata().ok())
        .map(|m| m.len())
        .sum()
}

/// Un nombre de archivo que no existe todavía: `base.mp4`, `base (2).mp4`…
pub fn unique_name(dir: &Path, base: &str) -> String {
    let first = format!("{base}.mp4");
    if !dir.join(&first).exists() {
        return first;
    }
    (2..1000).map(|i| format!("{base} ({i}).mp4")).find(|n| !dir.join(n).exists()).unwrap_or(first)
}

/// Fecha y hora local para el nombre del archivo: `2026-11-28 19-55-09`.
pub fn local_stamp() -> String {
    #[cfg(windows)]
    {
        use windows_sys::Win32::Foundation::SYSTEMTIME;
        use windows_sys::Win32::System::SystemInformation::GetLocalTime;
        let mut t: SYSTEMTIME = unsafe { std::mem::zeroed() };
        unsafe { GetLocalTime(&mut t) };
        format!("{:04}-{:02}-{:02} {:02}-{:02}-{:02}", t.wYear, t.wMonth, t.wDay, t.wHour, t.wMinute, t.wSecond)
    }
    #[cfg(not(windows))]
    {
        now_unix().to_string()
    }
}

pub fn now_unix() -> i64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0)
}

/// El nombre de archivo de un clip nuevo: fecha, mapa y tipo (`2026-11-28 19-55-09 de_dust2 4K.mp4`).
pub fn clip_base(stamp: &str, map: Option<&str>, label: &str) -> String {
    let safe = |s: &str| s.chars().filter(|c| c.is_alphanumeric() || matches!(c, '-' | '_')).collect::<String>();
    let mut b = stamp.to_string();
    if let Some(m) = map.map(safe).filter(|m| !m.is_empty()) {
        b.push(' ');
        b.push_str(&m);
    }
    let l = safe(&label.replace(' ', "-"));
    if !l.is_empty() {
        b.push(' ');
        b.push_str(&l);
    }
    b
}

/// Manda un archivo a la Papelera de reciclaje (se puede recuperar desde ahí).
#[cfg(windows)]
pub fn to_recycle_bin(path: &Path) -> Result<(), String> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::UI::Shell::{SHFileOperationW, SHFILEOPSTRUCTW};
    // Doble terminación en 0, como pide SHFileOperation.
    let mut from: Vec<u16> = path.as_os_str().encode_wide().collect();
    from.push(0);
    from.push(0);
    const FO_DELETE: u32 = 3;
    const FOF_SILENT: u16 = 0x0004;
    const FOF_NOCONFIRMATION: u16 = 0x0010;
    const FOF_ALLOWUNDO: u16 = 0x0040;
    const FOF_NOERRORUI: u16 = 0x0400;
    let mut op: SHFILEOPSTRUCTW = unsafe { std::mem::zeroed() };
    op.wFunc = FO_DELETE as _;
    op.pFrom = from.as_ptr();
    op.fFlags = (FOF_ALLOWUNDO | FOF_NOCONFIRMATION | FOF_SILENT | FOF_NOERRORUI) as _;
    let r = unsafe { SHFileOperationW(&mut op) };
    if r == 0 { Ok(()) } else { Err(format!("No pude mandar el clip a la Papelera (código {r}).")) }
}

#[cfg(not(windows))]
pub fn to_recycle_bin(path: &Path) -> Result<(), String> {
    std::fs::remove_file(path).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nombres() {
        assert!(valid_file("2026-11-28 19-55-09 de_dust2 4K.mp4"));
        assert!(valid_file("clip (2).mp4"));
        assert!(!valid_file("../x.mp4"));
        assert!(!valid_file("a\\b.mp4"));
        assert!(!valid_file("a/b.mp4"));
        assert!(!valid_file(".x.mp4"));
        assert!(!valid_file("x.exe"));
        assert!(!valid_file("C:x.mp4"));
        assert_eq!(clean_title("  Mi\u{0} ace  "), "Mi ace");
        assert_eq!(clip_base("2026-11-28 19-55-09", Some("de_dust2"), "Clutch 1 vs 3"), "2026-11-28 19-55-09 de_dust2 Clutch-1-vs-3");
        assert_eq!(clip_base("s", Some("../x"), ""), "s x");
    }

    #[test]
    fn galeria() {
        let dir = std::env::temp_dir().join(format!("cml-clips-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("a.mp4"), b"1234").unwrap();
        std::fs::write(dir.join("b.mp4"), b"12").unwrap();
        std::fs::write(dir.join("nota.txt"), b"x").unwrap();
        let mut idx = Index::new();
        idx.insert("a.mp4".into(), Meta { title: "Mi ace".into(), favorite: true, kind: "ace".into(), created: 20, ..Default::default() });
        idx.insert("b.mp4".into(), Meta { created: 10, ..Default::default() });
        let l = list(&dir, &idx);
        assert_eq!(l.len(), 2);
        assert_eq!(l[0].title, "Mi ace");
        assert_eq!(l[1].title, "b");
        assert_eq!(l[1].kind, "manual");
        assert_eq!(disk_usage(&dir), 6);
        assert_eq!(unique_name(&dir, "a"), "a (2).mp4");
        assert_eq!(unique_name(&dir, "c"), "c.mp4");
        let f = dir.join("clips.json");
        save_index(&f, &idx).unwrap();
        assert_eq!(load_index(&f), idx);
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
