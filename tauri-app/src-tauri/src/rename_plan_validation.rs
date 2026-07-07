use std::collections::{HashMap, HashSet};

pub struct RenameOperation {
    pub old_name: String,
    pub new_name: String,
}

/// Port of renamePlanValidation.ts.
pub fn validate_rename_operations(
    operations: &[RenameOperation],
    existing_names: &[String],
) -> Result<(), String> {
    if operations.is_empty() {
        return Err("No rename operations supplied".to_string());
    }

    let existing: HashSet<&str> = existing_names.iter().map(String::as_str).collect();
    let mut final_name_counts: HashMap<String, usize> = HashMap::new();

    for op in operations {
        if !existing.contains(op.old_name.as_str()) {
            return Err(format!("File not found in selected folder: \"{}\"", op.old_name));
        }
        let key = op.new_name.to_lowercase();
        *final_name_counts.entry(key).or_insert(0) += 1;
    }

    // Guard against colliding with a file that is staying put (not part of this batch).
    let renamed_old: HashSet<String> = operations.iter().map(|o| o.old_name.to_lowercase()).collect();
    for name in &existing {
        let key = name.to_lowercase();
        if !renamed_old.contains(&key) {
            if let Some(count) = final_name_counts.get_mut(&key) {
                *count += 1;
            }
        }
    }

    let duplicates: Vec<&str> = final_name_counts
        .iter()
        .filter(|(_, &n)| n > 1)
        .map(|(k, _)| k.as_str())
        .collect();
    if !duplicates.is_empty() {
        return Err(format!("Duplicate target filenames detected: {}", duplicates.join(", ")));
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn names(pairs: &[(&str, &str)]) -> Vec<RenameOperation> {
        pairs
            .iter()
            .map(|(old, new)| RenameOperation { old_name: old.to_string(), new_name: new.to_string() })
            .collect()
    }

    fn strs(items: &[&str]) -> Vec<String> {
        items.iter().map(|s| s.to_string()).collect()
    }

    #[test]
    fn throws_when_given_no_operations() {
        assert!(validate_rename_operations(&[], &strs(&["a.txt"])).is_err());
    }

    #[test]
    fn throws_when_an_operation_references_a_file_not_in_the_folder() {
        let ops = names(&[("missing.txt", "x.txt")]);
        assert!(validate_rename_operations(&ops, &strs(&["a.txt"])).is_err());
    }

    #[test]
    fn throws_when_two_operations_target_the_same_new_name() {
        let ops = names(&[("a.txt", "c.txt"), ("b.txt", "c.txt")]);
        assert!(validate_rename_operations(&ops, &strs(&["a.txt", "b.txt"])).is_err());
    }

    #[test]
    fn throws_when_a_renamed_file_collides_with_an_untouched_file() {
        let ops = names(&[("a.txt", "b.txt")]);
        assert!(validate_rename_operations(&ops, &strs(&["a.txt", "b.txt"])).is_err());
    }

    #[test]
    fn allows_a_valid_collision_free_batch() {
        let ops = names(&[("a.txt", "a1.txt"), ("b.txt", "b1.txt")]);
        assert!(validate_rename_operations(&ops, &strs(&["a.txt", "b.txt"])).is_ok());
    }

    #[test]
    fn allows_a_permutation_swap_without_false_collision() {
        let ops = names(&[("a.txt", "b.txt"), ("b.txt", "a.txt")]);
        assert!(validate_rename_operations(&ops, &strs(&["a.txt", "b.txt"])).is_ok());
    }
}
