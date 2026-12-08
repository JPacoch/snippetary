use snippetary_core::{
    CreateSnippetInput, Database, Folder, FolderMutation, FragmentInput, ImportSummary,
    LibraryCounts, SearchQuery, Snippet, Tag, TagMutation, UpdateSnippetInput,
};
use tauri::State;
use tauri_plugin_clipboard_manager::ClipboardExt;

pub struct AppState {
    pub db: Database,
}

#[tauri::command]
pub fn create_snippet(
    state: State<'_, AppState>,
    input: CreateSnippetInput,
) -> Result<Snippet, String> {
    state.db.create_snippet(input).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn update_snippet(
    state: State<'_, AppState>,
    input: UpdateSnippetInput,
) -> Result<Snippet, String> {
    state.db.update_snippet(input).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_snippet(state: State<'_, AppState>, id: String) -> Result<Snippet, String> {
    state.db.get_snippet(&id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn duplicate_snippet(state: State<'_, AppState>, id: String) -> Result<Snippet, String> {
    state.db.duplicate_snippet(&id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn soft_delete_snippet(state: State<'_, AppState>, id: String) -> Result<Snippet, String> {
    state.db.soft_delete_snippet(&id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn restore_snippet(state: State<'_, AppState>, id: String) -> Result<Snippet, String> {
    state.db.restore_snippet(&id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn permanently_delete_snippet(
    state: State<'_, AppState>,
    id: String,
) -> Result<(), String> {
    state
        .db
        .permanently_delete_snippet(&id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn empty_trash(state: State<'_, AppState>) -> Result<usize, String> {
    state.db.empty_trash().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn search_snippets(
    state: State<'_, AppState>,
    query: SearchQuery,
) -> Result<Vec<Snippet>, String> {
    state.db.search_snippets(query).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_library_counts(state: State<'_, AppState>) -> Result<LibraryCounts, String> {
    state.db.get_library_counts().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_folders(state: State<'_, AppState>) -> Result<Vec<Folder>, String> {
    state.db.list_folders().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn manage_folders(
    state: State<'_, AppState>,
    mutation: FolderMutation,
) -> Result<Option<Folder>, String> {
    state.db.manage_folders(mutation).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_tags(state: State<'_, AppState>) -> Result<Vec<Tag>, String> {
    state.db.list_tags().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn manage_tags(
    state: State<'_, AppState>,
    mutation: TagMutation,
) -> Result<Option<Tag>, String> {
    state.db.manage_tags(mutation).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn export_library_json(state: State<'_, AppState>) -> Result<String, String> {
    state.db.export_library_json().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn import_library_json(
    state: State<'_, AppState>,
    json: String,
) -> Result<ImportSummary, String> {
    state
        .db
        .import_library_json(&json)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn create_snippet_from_clipboard(
    app: tauri::AppHandle,
    state: State<'_, AppState>,
    folder_id: Option<String>,
) -> Result<Snippet, String> {
    let clipboard_text = app
        .clipboard()
        .read_text()
        .unwrap_or_default();

    let trimmed = clipboard_text.trim();
    let title = if trimmed.is_empty() {
        "Quick Capture".to_string()
    } else {
        let first_line = trimmed.lines().next().unwrap_or("Quick Capture").trim();
        let clean: String = first_line.chars().take(48).collect();
        if clean.is_empty() {
            "Quick Capture".to_string()
        } else {
            clean
        }
    };

    let (label, language) = guess_language_from_code(&clipboard_text);

    state
        .db
        .create_snippet(CreateSnippetInput {
            folder_id,
            title,
            notes: "Captured via Quick Capture shortcut (`Alt+Shift+S`).".to_string(),
            item_type: "snippet".to_string(),
            is_favorite: false,
            fragments: vec![FragmentInput {
                id: None,
                label: label.to_string(),
                language: language.to_string(),
                code: clipboard_text,
                sort_order: Some(0),
            }],
            tag_names: vec!["quick-capture".to_string()],
        })
        .map_err(|e| e.to_string())
}

fn guess_language_from_code(code: &str) -> (&'static str, &'static str) {
    let sample = code.trim();
    if sample.starts_with('{') || sample.starts_with('[') {
        return ("data.json", "json");
    }
    if sample.contains("fn ") && sample.contains("->") {
        return ("snippet.rs", "rust");
    }
    if sample.contains("SELECT ") || sample.contains("CREATE TABLE") || sample.contains("WITH RECURSIVE") {
        return ("query.sql", "sql");
    }
    if sample.contains("def ") && sample.contains(':') {
        return ("snippet.py", "python");
    }
    if sample.starts_with("#!/") {
        return ("script.sh", "bash");
    }
    if sample.contains("import ") && (sample.contains(": ") || sample.contains("interface ")) {
        return ("snippet.ts", "typescript");
    }
    if sample.contains("<div") || sample.contains("<!doctype") {
        return ("snippet.html", "html");
    }
    ("snippet.txt", "plaintext")
}
