use serde::{Deserialize, Serialize};
use tauri_plugin_dialog::DialogExt;

use crate::ancestor_date::find_ancestor_date;
use crate::natural_sort::natural_cmp;
use crate::rename_executor::execute_rename_plan;
use crate::rename_plan_validation::{validate_rename_operations, RenameOperation};
use crate::safe_path::resolve_within_root;
use crate::should_list_file::should_list_file;
use crate::state::AppState;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileEntryDto {
    name: String,
    is_directory: bool,
    size: u64,
    extension: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ListFilesResultDto {
    files: Vec<FileEntryDto>,
    folder_date: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RenameOperationDto {
    old_name: String,
    new_name: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RenameOutcomeDto {
    old_name: String,
    new_name: String,
    success: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RenameFilesResultDto {
    ok: bool,
    outcomes: Vec<RenameOutcomeDto>,
    #[serde(skip_serializing_if = "Option::is_none")]
    unrestorable_files: Option<Vec<String>>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SelectFolderFromPathResultDto {
    folder: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
}

fn failed_outcomes(operations: &[RenameOperationDto], message: &str) -> Vec<RenameOutcomeDto> {
    operations
        .iter()
        .map(|op| RenameOutcomeDto {
            old_name: op.old_name.clone(),
            new_name: op.new_name.clone(),
            success: false,
            error: Some(message.to_string()),
        })
        .collect()
}

#[tauri::command]
pub fn select_folder(app: tauri::AppHandle, state: tauri::State<'_, AppState>) -> Option<String> {
    if let Some(picked) = app.dialog().file().blocking_pick_folder() {
        if let Ok(path) = picked.into_path() {
            *state.selected_folder.lock().unwrap() = Some(path);
        }
    }
    state.selected_folder.lock().unwrap().as_ref().map(|p| p.display().to_string())
}

#[tauri::command]
pub fn select_folder_from_path(
    candidate_path: String,
    state: tauri::State<'_, AppState>,
) -> SelectFolderFromPathResultDto {
    match crate::folder_path::resolve_folder_path(std::path::Path::new(&candidate_path)) {
        Ok(folder) => {
            let display = folder.display().to_string();
            *state.selected_folder.lock().unwrap() = Some(folder);
            SelectFolderFromPathResultDto { folder: Some(display), error: None }
        }
        Err(message) => SelectFolderFromPathResultDto { folder: None, error: Some(message) },
    }
}

#[tauri::command]
pub fn clear_folder(state: tauri::State<'_, AppState>) {
    *state.selected_folder.lock().unwrap() = None;
}

/// Ponytail: not consumed on read (see AppState::launch_folder) - a repeat
/// call just redelivers the same path, which is harmless (idempotent load).
#[tauri::command]
pub fn take_launch_folder(state: tauri::State<'_, AppState>) -> Option<String> {
    state.launch_folder.lock().unwrap().clone()
}

#[tauri::command]
pub fn list_files(state: tauri::State<'_, AppState>) -> Result<ListFilesResultDto, String> {
    let folder = state.selected_folder.lock().unwrap().clone();
    let Some(folder) = folder else {
        return Ok(ListFilesResultDto { files: vec![], folder_date: None });
    };

    let mut names: Vec<String> = std::fs::read_dir(&folder)
        .map_err(|e| e.to_string())?
        .filter_map(|e| e.ok())
        .filter_map(|e| e.file_name().into_string().ok())
        .collect();
    names.sort_by(|a, b| natural_cmp(a, b));

    let mut entries = Vec::new();
    for name in names {
        let info = std::fs::metadata(folder.join(&name)).map_err(|e| e.to_string())?;
        let is_directory = info.is_dir();
        if !should_list_file(&name, is_directory) {
            continue;
        }
        let extension = match name.rfind('.') {
            Some(idx) if idx > 0 => name[idx..].to_string(),
            _ => String::new(),
        };
        entries.push(FileEntryDto { name, is_directory, size: info.len(), extension });
    }

    Ok(ListFilesResultDto { files: entries, folder_date: find_ancestor_date(&folder) })
}

#[tauri::command]
pub fn rename_files(
    operations: Vec<RenameOperationDto>,
    state: tauri::State<'_, AppState>,
) -> RenameFilesResultDto {
    let root = state.selected_folder.lock().unwrap().clone();
    let Some(root) = root else {
        return RenameFilesResultDto { ok: false, outcomes: vec![], unrestorable_files: None };
    };

    let existing_names: Vec<String> = match std::fs::read_dir(&root) {
        Ok(entries) => entries.filter_map(|e| e.ok()).filter_map(|e| e.file_name().into_string().ok()).collect(),
        Err(e) => {
            return RenameFilesResultDto {
                ok: false,
                outcomes: failed_outcomes(&operations, &e.to_string()),
                unrestorable_files: None,
            }
        }
    };

    let internal_ops: Vec<RenameOperation> = operations
        .iter()
        .map(|op| RenameOperation { old_name: op.old_name.clone(), new_name: op.new_name.clone() })
        .collect();

    if let Err(message) = validate_rename_operations(&internal_ops, &existing_names) {
        return RenameFilesResultDto { ok: false, outcomes: failed_outcomes(&operations, &message), unrestorable_files: None };
    }
    for op in &internal_ops {
        if let Err(message) = resolve_within_root(&root, &op.old_name).and_then(|_| resolve_within_root(&root, &op.new_name)) {
            return RenameFilesResultDto { ok: false, outcomes: failed_outcomes(&operations, &message), unrestorable_files: None };
        }
    }

    let result = execute_rename_plan(
        &internal_ops,
        |name| root.join(name),
        |old, new| std::fs::rename(old, new).map_err(|e| e.to_string()),
    );

    RenameFilesResultDto {
        ok: result.ok,
        outcomes: result
            .outcomes
            .into_iter()
            .map(|o| RenameOutcomeDto { old_name: o.old_name, new_name: o.new_name, success: o.success, error: o.error })
            .collect(),
        unrestorable_files: result.unrestorable_files,
    }
}
