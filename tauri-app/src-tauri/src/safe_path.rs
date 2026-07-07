use std::path::{Path, PathBuf};

/// Port of safePath.ts's assertSafeFileName: rejects empty names, `.`/`..`,
/// path separators, NUL bytes, and anything that isn't a bare filename.
pub fn assert_safe_file_name(name: &str) -> Result<(), String> {
    if name.trim().is_empty() {
        return Err("Filename cannot be empty".to_string());
    }
    if name == "." || name == ".." {
        return Err(format!("Invalid filename: \"{name}\""));
    }
    if name.contains('/') || name.contains('\\') || name.contains('\0') {
        return Err(format!("Filename must not contain path separators: \"{name}\""));
    }
    if Path::new(name).file_name().and_then(|f| f.to_str()) != Some(name) {
        return Err(format!("Invalid filename: \"{name}\""));
    }
    Ok(())
}

/// Port of safePath.ts's resolveWithinRoot: resolves `name` against `root_dir`
/// and rejects any result that would escape the root (traversal guard).
pub fn resolve_within_root(root_dir: &Path, name: &str) -> Result<PathBuf, String> {
    assert_safe_file_name(name)?;
    let root_resolved = std::path::absolute(root_dir).map_err(|e| e.to_string())?;
    let target = root_resolved.join(name);
    if target != root_resolved && !target.starts_with(&root_resolved) {
        return Err(format!("Resolved path escapes the selected folder: \"{name}\""));
    }
    Ok(target)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_names_containing_path_separators_or_traversal() {
        assert!(assert_safe_file_name("../etc/passwd").is_err());
        assert!(assert_safe_file_name("sub/dir.txt").is_err());
        assert!(assert_safe_file_name("..").is_err());
        assert!(assert_safe_file_name("").is_err());
    }

    #[test]
    fn accepts_a_plain_filename() {
        assert!(assert_safe_file_name("report.pdf").is_ok());
    }

    #[test]
    fn resolves_a_safe_name_to_a_path_inside_the_root() {
        let target = resolve_within_root(Path::new("/Users/me/Documents"), "a.txt").unwrap();
        assert!(target.starts_with("/Users/me/Documents"));
    }

    #[test]
    fn throws_when_the_name_attempts_to_escape_the_root() {
        assert!(resolve_within_root(Path::new("/Users/me/Documents"), "..").is_err());
    }
}
