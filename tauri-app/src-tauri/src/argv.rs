/// Port of argv.ts: Finder's Services menu (an Automator Quick Action) launches
/// the app as `open -a "Batch Renamer" "<folder>"`, appending the path as a
/// plain argv entry.
pub fn folder_path_from_argv(argv: &[String], exe_path: &str) -> Option<String> {
    argv.iter().find(|arg| !arg.starts_with('-') && arg.as_str() != exe_path).cloned()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn v(items: &[&str]) -> Vec<String> {
        items.iter().map(|s| s.to_string()).collect()
    }

    #[test]
    fn finds_the_folder_path_among_flags_and_the_exe_path() {
        assert_eq!(
            folder_path_from_argv(&v(&["/path/to/exe", "--flag", "/Users/x/Scans"]), "/path/to/exe"),
            Some("/Users/x/Scans".to_string())
        );
    }

    #[test]
    fn returns_none_when_only_flags_and_the_exe_path_are_present() {
        assert_eq!(folder_path_from_argv(&v(&["/path/to/exe", "--flag"]), "/path/to/exe"), None);
    }

    #[test]
    fn returns_none_for_an_empty_argv() {
        assert_eq!(folder_path_from_argv(&[], "/path/to/exe"), None);
    }
}
