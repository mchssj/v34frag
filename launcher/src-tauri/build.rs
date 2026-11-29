fn main() {
    // Los comandos propios se declaran para poder dárselos por separado a la web (capabilities/web.json) a la
    // ventana de Configuración (capabilities/ajustes.json) y a la de Clips (capabilities/clips.json).
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(&[
        "game_detect",
        "game_pick_dir",
        "game_launch",
        "window_attention",
        "launcher_status",
        "launcher_prefs",
        "launcher_set_theme",
        "window_theme",
        "settings_open",
        "settings_get",
        "settings_set",
        "update_check",
        "update_install",
        "app_version",
        "clips_state",
        "clips_settings_set",
        "clips_install",
        "clips_list",
        "clips_rename",
        "clips_favorite",
        "clips_delete",
        "clips_trim",
        "clips_open_folder",
        "clips_save_now",
        "clips_sources",
        "clips_mic_test",
        "clips_camera_test",
        "clips_filmstrip",
        "clips_open_editor",
    ])))
    .expect("no se pudo preparar el build");
}
