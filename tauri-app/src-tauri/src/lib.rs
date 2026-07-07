mod ancestor_date;
mod argv;
mod commands;
mod folder_path;
mod natural_sort;
mod rename_executor;
mod rename_plan_validation;
mod safe_path;
mod should_list_file;
mod state;

fn current_exe_string() -> String {
    std::env::current_exe().ok().and_then(|p| p.to_str().map(str::to_string)).unwrap_or_default()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[allow(unused_mut)]
    let mut builder = tauri::Builder::default();

    // A folder-click launch (Finder Services menu) while the app is already
    // running re-enters here instead of spawning a second instance.
    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            use tauri::{Emitter, Manager};
            let exe = current_exe_string();
            if let Some(folder) = argv::folder_path_from_argv(&argv[1..], &exe) {
                let _ = app.emit("folder-opened", folder);
            }
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }));
    }

    builder
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(state::AppState::default())
        .setup(|app| {
            use tauri::Manager;
            let exe = current_exe_string();
            let argv: Vec<String> = std::env::args().collect();
            if let Some(folder) = argv::folder_path_from_argv(&argv[1..], &exe) {
                *app.state::<state::AppState>().launch_folder.lock().unwrap() = Some(folder);
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::select_folder,
            commands::select_folder_from_path,
            commands::clear_folder,
            commands::list_files,
            commands::rename_files,
            commands::take_launch_folder,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
