use std::path::Path;

/// Port of ancestorDate.ts: walks up from `start_dir` looking for a folder
/// name shaped like YYYY-MM-DD or YYYY_MM_DD (shape-only, not calendar-valid).
pub fn find_ancestor_date(start_dir: &Path) -> Option<String> {
    let mut dir = start_dir;
    loop {
        if let Some(name) = dir.file_name().and_then(|n| n.to_str()) {
            if is_date_shaped(name) {
                return Some(name.to_string());
            }
        }
        match dir.parent() {
            Some(parent) if parent != dir => dir = parent,
            _ => return None,
        }
    }
}

fn is_date_shaped(s: &str) -> bool {
    let b = s.as_bytes();
    if b.len() != 10 {
        return false;
    }
    let sep = b[4];
    if sep != b'-' && sep != b'_' || b[7] != sep {
        return false;
    }
    [0..4, 5..7, 8..10].iter().all(|r| b[r.clone()].iter().all(u8::is_ascii_digit))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    fn p(parts: &[&str]) -> PathBuf {
        let mut buf = PathBuf::from("/");
        for part in parts {
            buf.push(part);
        }
        buf
    }

    #[test]
    fn matches_a_yyyy_mm_dd_folder_name() {
        assert_eq!(
            find_ancestor_date(&p(&["scans", "2026-01-02"])),
            Some("2026-01-02".to_string())
        );
    }

    #[test]
    fn matches_a_yyyy_underscore_mm_dd_folder_name() {
        assert_eq!(
            find_ancestor_date(&p(&["scans", "2026_01_02"])),
            Some("2026_01_02".to_string())
        );
    }

    #[test]
    fn is_shape_only_an_invalid_calendar_date_still_matches() {
        assert_eq!(
            find_ancestor_date(&p(&["scans", "2026-13-45"])),
            Some("2026-13-45".to_string())
        );
    }

    #[test]
    fn walks_up_through_non_matching_ancestors() {
        assert_eq!(
            find_ancestor_date(&p(&["scans", "2026-01-02", "batch", "sub"])),
            Some("2026-01-02".to_string())
        );
    }

    #[test]
    fn returns_none_when_no_ancestor_matches() {
        assert_eq!(find_ancestor_date(&p(&["scans", "batch", "sub"])), None);
    }

    #[test]
    fn does_not_match_mixed_separators() {
        assert_eq!(find_ancestor_date(&p(&["2026-01_02"])), None);
    }
}
