// Sin consola en Windows al compilar en release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // El editor de clips (el de Clippy, src/clippy) corre en su propio proceso: `--editor [archivo]`, sin la ventana
    // del launcher ni su instancia única.
    let args: Vec<String> = std::env::args().collect();
    if let Some(i) = args.iter().position(|a| a == "--editor") {
        cmleague_launcher_lib::run_editor(args.get(i + 1).map(std::path::PathBuf::from));
        return;
    }
    cmleague_launcher_lib::run()
}
