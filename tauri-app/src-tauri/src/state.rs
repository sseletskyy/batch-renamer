use std::path::PathBuf;
use std::sync::Mutex;

/// The renderer never supplies a folder path directly - it can only trigger
/// select_folder/select_folder_from_path to set it, or clear_folder to reset
/// it to null. This keeps "which directory are we operating on" entirely
/// backend-owned, mirroring the Electron main process's `selectedFolder`.
pub struct AppState {
    pub selected_folder: Mutex<Option<PathBuf>>,
    /// Folder passed on the command line at launch (Finder Services menu).
    /// Not cleared on read: [[commands::take_launch_folder]] is idempotent so a
    /// React StrictMode double-effect in dev doesn't drop the initial folder.
    pub launch_folder: Mutex<Option<String>>,
}

impl Default for AppState {
    fn default() -> Self {
        Self { selected_folder: Mutex::new(None), launch_folder: Mutex::new(None) }
    }
}
