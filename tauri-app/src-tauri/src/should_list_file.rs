/// Port of shouldListFile.ts: whether a directory entry belongs in the file
/// list — an image file, not hidden, not a directory.
pub fn should_list_file(name: &str, is_directory: bool) -> bool {
    if is_directory {
        return false;
    }
    if name.starts_with('.') {
        return false;
    }
    let lower = name.to_ascii_lowercase();
    lower.ends_with(".tiff") || lower.ends_with(".tif") || lower.ends_with(".jpg") || lower.ends_with(".jpeg")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_image_files() {
        for name in ["photo.tiff", "photo.tif", "photo.jpg", "photo.jpeg", "PHOTO.JPG"] {
            assert!(should_list_file(name, false), "expected {name} to be accepted");
        }
    }

    #[test]
    fn rejects_a_non_image_extension() {
        assert!(!should_list_file("notes.png", false));
    }

    #[test]
    fn rejects_a_dotfile_regardless_of_extension() {
        assert!(!should_list_file(".DS_Store", false));
        assert!(!should_list_file(".hidden.jpg", false));
    }

    #[test]
    fn rejects_a_directory_regardless_of_name_extension() {
        assert!(!should_list_file("photos.jpg", true));
    }
}
