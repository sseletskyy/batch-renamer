use std::path::{Path, PathBuf};

/// Port of folderPath.ts: validates a candidate path is a real directory and
/// resolves it to its canonical (symlink-free) form.
pub fn resolve_folder_path(candidate_path: &Path) -> Result<PathBuf, String> {
    let info = std::fs::metadata(candidate_path).map_err(|e| e.to_string())?;
    if !info.is_dir() {
        return Err(format!("Not a directory: \"{}\"", candidate_path.display()));
    }
    std::fs::canonicalize(candidate_path).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    struct TempDir(PathBuf);
    impl Drop for TempDir {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }
    fn temp_dir() -> TempDir {
        let dir = std::env::temp_dir().join(format!("batch-renamer-test-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        TempDir(dir)
    }

    #[test]
    fn resolves_a_real_directory_to_its_realpath() {
        let dir = temp_dir();
        assert_eq!(resolve_folder_path(&dir.0).unwrap(), fs::canonicalize(&dir.0).unwrap());
    }

    #[test]
    fn rejects_a_path_that_is_a_file_not_a_directory() {
        let dir = temp_dir();
        let file = dir.0.join("a.txt");
        fs::write(&file, "x").unwrap();
        let err = resolve_folder_path(&file).unwrap_err();
        assert!(err.to_lowercase().contains("not a directory"));
    }

    #[test]
    fn rejects_a_path_that_does_not_exist() {
        assert!(resolve_folder_path(Path::new("/no/such/path/at/all")).is_err());
    }
}
