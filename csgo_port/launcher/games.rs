//! CS:GO y CS Source Offensive (csgo_port y csso_port, 2026-12-03): encontrarlos y abrirlos conectados al servidor.
//! ClientMod (v34) sigue en game.rs. Las rutas salen de Steam (el registro y libraryfolders.vdf), nunca de la web.
//!
//! - CS:GO (Legacy, app 4465480): `steam.exe -applaunch 4465480 +connect … +password …`. No pide administrador.
//! - CSSO: se instala encima de CS:S (app 240) y se abre con `csso_win64.exe` (o `csso_win32.exe` en Windows de 32 bits),
//!   desde la carpeta de CS:S, con `+connect` y `+password`. Steam tiene que estar abierto, como para cualquier juego de Steam.

use std::path::{Path, PathBuf};
use std::process::Command;

/// CS:GO Legacy en Steam.
pub const CSGO_APP: &str = "4465480";
const CSS_DIR: &str = "Counter-Strike Source";

fn quiet(cmd: &mut Command) -> &mut Command {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    cmd
}

/// La ruta de `SteamExe` en la salida de `reg query HKCU\Software\Valve\Steam /v SteamExe`.
fn parse_reg_steam_exe(out: &str) -> Option<PathBuf> {
    out.lines()
        .find_map(|l| l.trim().strip_prefix("SteamExe").map(str::trim).and_then(|r| r.strip_prefix("REG_SZ")).map(str::trim))
        .filter(|p| !p.is_empty())
        .map(|p| PathBuf::from(p.replace('/', "\\")))
}

/// steam.exe: el del registro o, si no hay, el de la carpeta de siempre.
pub fn steam_exe() -> Option<PathBuf> {
    let from_reg = quiet(Command::new("reg").args(["query", r"HKCU\Software\Valve\Steam", "/v", "SteamExe"]))
        .output()
        .ok()
        .and_then(|o| parse_reg_steam_exe(&String::from_utf8_lossy(&o.stdout)));
    from_reg
        .into_iter()
        .chain([PathBuf::from(r"C:\Program Files (x86)\Steam\steam.exe"), PathBuf::from(r"C:\Program Files\Steam\steam.exe")])
        .find(|p| p.is_file())
}

/// Las bibliotecas de Steam de libraryfolders.vdf (las líneas `"path" "C:\\…"`).
fn parse_libraries(vdf: &str) -> Vec<PathBuf> {
    vdf.lines()
        .filter_map(|l| {
            let parts: Vec<&str> = l.split('"').collect();
            // "path"		"C:\\Program Files (x86)\\Steam"  →  ["", "path", "\t\t", "C:\\\\…", ""]
            (parts.len() >= 4 && parts[1].eq_ignore_ascii_case("path")).then(|| PathBuf::from(parts[3].replace(r"\\", r"\")))
        })
        .collect()
}

fn libraries() -> Vec<PathBuf> {
    let Some(steam) = steam_exe() else { return vec![] };
    let root = steam.parent().map(Path::to_path_buf).unwrap_or_default();
    let mut libs = vec![root.clone()];
    if let Ok(vdf) = std::fs::read_to_string(root.join("steamapps").join("libraryfolders.vdf")) {
        for l in parse_libraries(&vdf) {
            if !libs.iter().any(|x| x.as_os_str().eq_ignore_ascii_case(l.as_os_str())) {
                libs.push(l);
            }
        }
    }
    libs
}

/// Si CS:GO Legacy está instalado en alguna biblioteca de Steam.
pub fn csgo_installed() -> bool {
    libraries().iter().any(|l| l.join("steamapps").join(format!("appmanifest_{CSGO_APP}.acf")).is_file())
}

fn windows_64() -> bool {
    let arch = |k: &str| std::env::var(k).unwrap_or_default().to_ascii_uppercase();
    arch("PROCESSOR_ARCHITECTURE").contains("64") || arch("PROCESSOR_ARCHITEW6432").contains("64")
}

/// El ejecutable de CSSO en una carpeta de CS:S: el de 64 bits en Windows de 64 (si está), si no el de 32.
fn csso_in(dir: &Path, win64: bool) -> Option<PathBuf> {
    let order: &[&str] = if win64 { &["csso_win64.exe", "csso_win32.exe"] } else { &["csso_win32.exe"] };
    order.iter().map(|e| dir.join(e)).find(|p| p.is_file() && dir.join("csso").is_dir())
}

pub fn find_csso() -> Option<PathBuf> {
    let win64 = windows_64();
    libraries().iter().find_map(|l| csso_in(&l.join("steamapps").join("common").join(CSS_DIR), win64))
}

/// Si hay abierto alguno de estos procesos (por nombre, sin importar mayúsculas).
fn any_process(names: &[&str]) -> bool {
    quiet(Command::new("tasklist").args(["/fo", "csv", "/nh"]))
        .output()
        .map(|o| {
            let list = String::from_utf8_lossy(&o.stdout).to_ascii_lowercase();
            names.iter().any(|n| list.contains(&format!("\"{}\"", n.to_ascii_lowercase())))
        })
        .unwrap_or(false)
}

pub fn running(game: &str) -> bool {
    match game {
        "csgo" => any_process(&["csgo.exe"]),
        "csso" => any_process(&["csso_win64.exe", "csso_win32.exe"]),
        _ => false,
    }
}

/// `+connect` y `+password` para la línea del juego. La dirección y la contraseña ya vienen validadas (game.rs).
fn connect_args(address: &str, password: Option<&str>) -> Vec<String> {
    let mut a = vec!["+connect".to_string(), address.to_string()];
    if let Some(p) = password {
        a.push("+password".into());
        a.push(p.into());
    }
    a
}

/// Abre CS:GO o CSSO conectado. `NO_GAME_CSGO` / `NO_GAME_CSSO` si no está instalado (la web lo explica).
pub fn launch(game: &str, address: &str, password: Option<&str>) -> Result<String, String> {
    if running(game) {
        return Ok("El juego ya está abierto: pega el connect en la consola (º).".into());
    }
    match game {
        "csgo" => {
            let steam = steam_exe().ok_or("NO_GAME_CSGO")?;
            if !csgo_installed() {
                return Err("NO_GAME_CSGO".into());
            }
            quiet(Command::new(&steam).arg("-applaunch").arg(CSGO_APP).args(connect_args(address, password)))
                .spawn()
                .map_err(|e| format!("No pude abrir Steam: {e}."))?;
            Ok("Se abrió CS:GO desde Steam: entras directo al servidor.".into())
        }
        "csso" => {
            let exe = find_csso().ok_or("NO_GAME_CSSO")?;
            let dir = exe.parent().ok_or("NO_GAME_CSSO")?;
            Command::new(&exe)
                .current_dir(dir)
                .args(connect_args(address, password))
                .spawn()
                .map_err(|e| format!("No pude abrir CS Source Offensive: {e}."))?;
            Ok("Se abrió CS Source Offensive: entras directo al servidor (Steam tiene que estar abierto).".into())
        }
        _ => Err("Juego desconocido.".into()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn registro() {
        let out = "\r\nHKEY_CURRENT_USER\\Software\\Valve\\Steam\r\n    SteamExe    REG_SZ    c:/program files (x86)/steam/steam.exe\r\n\r\n";
        assert_eq!(parse_reg_steam_exe(out), Some(PathBuf::from(r"c:\program files (x86)\steam\steam.exe")));
        assert_eq!(parse_reg_steam_exe("ERROR: no se encontró"), None);
    }

    #[test]
    fn bibliotecas() {
        let vdf = "\"libraryfolders\"\n{\n\t\"0\"\n\t{\n\t\t\"path\"\t\t\"C:\\\\Program Files (x86)\\\\Steam\"\n\t\t\"label\"\t\t\"\"\n\t}\n\t\"1\"\n\t{\n\t\t\"path\"\t\t\"D:\\\\SteamLibrary\"\n\t}\n}\n";
        assert_eq!(parse_libraries(vdf), vec![PathBuf::from(r"C:\Program Files (x86)\Steam"), PathBuf::from(r"D:\SteamLibrary")]);
    }

    #[test]
    fn argumentos() {
        assert_eq!(connect_args("1.2.3.4:27015", None), vec!["+connect", "1.2.3.4:27015"]);
        assert_eq!(connect_args("1.2.3.4:27015", Some("abc")), vec!["+connect", "1.2.3.4:27015", "+password", "abc"]);
    }

    #[test]
    fn carpeta_de_csso() {
        let dir = std::env::temp_dir().join(format!("cmlauncher-csso-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("csso_win64.exe"), b"").unwrap();
        assert!(csso_in(&dir, true).is_none(), "sin la carpeta csso no cuenta");
        std::fs::create_dir_all(dir.join("csso")).unwrap();
        assert_eq!(csso_in(&dir, true), Some(dir.join("csso_win64.exe")));
        assert!(csso_in(&dir, false).is_none(), "en 32 bits hace falta csso_win32.exe");
        std::fs::write(dir.join("csso_win32.exe"), b"").unwrap();
        assert_eq!(csso_in(&dir, false), Some(dir.join("csso_win32.exe")));
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn juego_desconocido() {
        assert!(launch("quake", "1.2.3.4:1", None).is_err());
    }
}
