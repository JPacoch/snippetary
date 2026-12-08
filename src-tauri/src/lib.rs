mod commands;

use commands::AppState;
use snippetary_core::Database;
use tauri::{Emitter, Manager};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state == ShortcutState::Pressed
                        && shortcut.matches(Modifiers::ALT | Modifiers::SHIFT, Code::KeyS)
                    {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.unminimize();
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                        let _ = app.emit("snippetary://quick-capture", ());
                    }
                })
                .build(),
        )
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .expect("failed to resolve AppData directory");
            let db_path = app_data_dir.join("snippetary.sqlite");

            let db = Database::open(&db_path).expect("failed to initialize SQLite database");

            app.manage(AppState { db });

            // Register global Quick-Capture shortcut: Alt+Shift+S
            let quick_capture_shortcut =
                Shortcut::new(Some(Modifiers::ALT | Modifiers::SHIFT), Code::KeyS);
            let _ = app.global_shortcut().register(quick_capture_shortcut);

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::create_snippet,
            commands::update_snippet,
            commands::get_snippet,
            commands::duplicate_snippet,
            commands::soft_delete_snippet,
            commands::restore_snippet,
            commands::permanently_delete_snippet,
            commands::empty_trash,
            commands::search_snippets,
            commands::get_library_counts,
            commands::list_folders,
            commands::manage_folders,
            commands::list_tags,
            commands::manage_tags,
            commands::export_library_json,
            commands::import_library_json,
            commands::create_snippet_from_clipboard,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Snippetary");
}
