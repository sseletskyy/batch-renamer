use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering as AtomicOrdering};
use std::time::{SystemTime, UNIX_EPOCH};

use crate::rename_plan_validation::RenameOperation;

pub struct RenameOutcome {
    pub old_name: String,
    pub new_name: String,
    pub success: bool,
    pub error: Option<String>,
}

pub struct RenameFilesResult {
    pub ok: bool,
    pub outcomes: Vec<RenameOutcome>,
    pub unrestorable_files: Option<Vec<String>>,
}

static TEMP_NAME_COUNTER: AtomicU64 = AtomicU64::new(0);

fn unique_temp_name() -> String {
    let nanos = SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_nanos();
    let seq = TEMP_NAME_COUNTER.fetch_add(1, AtomicOrdering::Relaxed);
    format!(".batch-renamer-tmp-{nanos:x}-{seq:x}")
}

struct WithTemp {
    old_name: String,
    new_name: String,
    temp_name: String,
}

/// Port of renameExecutor.ts: two-phase rename (old -> temp -> new) so
/// permutations/swaps never collide mid-flight, with best-effort rollback on
/// failure (the OS gives us no cross-file rename transaction).
pub fn execute_rename_plan(
    operations: &[RenameOperation],
    resolve_path: impl Fn(&str) -> PathBuf,
    do_rename: impl Fn(&Path, &Path) -> Result<(), String>,
) -> RenameFilesResult {
    let with_temp: Vec<WithTemp> = operations
        .iter()
        .map(|op| WithTemp {
            old_name: op.old_name.clone(),
            new_name: op.new_name.clone(),
            temp_name: unique_temp_name(),
        })
        .collect();

    let mut completed_temp: Vec<usize> = Vec::new();
    let mut completed_final: HashSet<usize> = HashSet::new();
    let mut failure: Option<String> = None;

    for (i, op) in with_temp.iter().enumerate() {
        match do_rename(&resolve_path(&op.old_name), &resolve_path(&op.temp_name)) {
            Ok(()) => completed_temp.push(i),
            Err(e) => {
                failure = Some(e);
                break;
            }
        }
    }

    if failure.is_none() {
        for (i, op) in with_temp.iter().enumerate() {
            match do_rename(&resolve_path(&op.temp_name), &resolve_path(&op.new_name)) {
                Ok(()) => {
                    completed_final.insert(i);
                }
                Err(e) => {
                    failure = Some(e);
                    break;
                }
            }
        }
    }

    let Some(message) = failure else {
        return RenameFilesResult {
            ok: true,
            outcomes: with_temp
                .iter()
                .map(|op| RenameOutcome {
                    old_name: op.old_name.clone(),
                    new_name: op.new_name.clone(),
                    success: true,
                    error: None,
                })
                .collect(),
            unrestorable_files: None,
        };
    };

    // Best-effort rollback - not a true filesystem transaction.
    let still_temp: Vec<usize> = completed_temp.into_iter().filter(|i| !completed_final.contains(i)).collect();
    let mut unrestorable_files = Vec::new();
    for i in still_temp {
        let op = &with_temp[i];
        if do_rename(&resolve_path(&op.temp_name), &resolve_path(&op.old_name)).is_err() {
            unrestorable_files.push(op.old_name.clone());
        }
    }

    let outcomes = with_temp
        .iter()
        .enumerate()
        .map(|(i, op)| {
            if completed_final.contains(&i) {
                RenameOutcome { old_name: op.old_name.clone(), new_name: op.new_name.clone(), success: true, error: None }
            } else {
                RenameOutcome {
                    old_name: op.old_name.clone(),
                    new_name: op.new_name.clone(),
                    success: false,
                    error: Some(message.clone()),
                }
            }
        })
        .collect();

    RenameFilesResult {
        ok: false,
        outcomes,
        unrestorable_files: if unrestorable_files.is_empty() { None } else { Some(unrestorable_files) },
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

    fn resolve_path(name: &str) -> PathBuf {
        PathBuf::from(format!("/root/{name}"))
    }

    fn ops(pairs: &[(&str, &str)]) -> Vec<RenameOperation> {
        pairs
            .iter()
            .map(|(old, new)| RenameOperation { old_name: old.to_string(), new_name: new.to_string() })
            .collect()
    }

    #[test]
    fn renames_old_temp_new_for_every_operation_on_success() {
        let calls: RefCell<Vec<(PathBuf, PathBuf)>> = RefCell::new(Vec::new());
        let operations = ops(&[("a.txt", "b.txt"), ("b.txt", "a.txt")]);
        let result = execute_rename_plan(&operations, resolve_path, |old, new| {
            calls.borrow_mut().push((old.to_path_buf(), new.to_path_buf()));
            Ok(())
        });
        assert!(result.ok);
        assert_eq!(result.outcomes.len(), 2);
        assert!(result.outcomes.iter().all(|o| o.success));
        // old -> temp -> new for both files, never old -> new directly (no mid-flight collision).
        assert_eq!(calls.borrow().len(), 4);
    }

    #[test]
    fn rolls_back_completed_renames_and_reports_failure_when_a_later_rename_fails() {
        let call_index = RefCell::new(0);
        let operations = ops(&[("a.txt", "b.txt"), ("b.txt", "a.txt")]);
        // Calls happen in order: phase1(op0), phase1(op1), phase2(op0) [fails],
        // rollback(op0), rollback(op1).
        let result = execute_rename_plan(&operations, resolve_path, |_, _| {
            let i = *call_index.borrow();
            *call_index.borrow_mut() += 1;
            if i == 2 {
                Err("disk full".to_string())
            } else {
                Ok(())
            }
        });
        assert!(!result.ok);
        assert!(result.outcomes.iter().all(|o| !o.success));
        assert!(result.unrestorable_files.is_none());
    }

    #[test]
    fn reports_an_already_renamed_file_as_success_and_only_rolls_back_the_still_temp_ones() {
        let call_index = RefCell::new(0);
        let operations = ops(&[("a.txt", "b.txt"), ("b.txt", "a.txt")]);
        // Calls happen in order: phase1(op0), phase1(op1),
        // phase2(op0) [succeeds - op0 is now at newName], phase2(op1) [fails],
        // rollback(op1 temp->old).
        let result = execute_rename_plan(&operations, resolve_path, |_, _| {
            let i = *call_index.borrow();
            *call_index.borrow_mut() += 1;
            if i == 3 {
                Err("disk full".to_string())
            } else {
                Ok(())
            }
        });
        assert!(!result.ok);
        assert_eq!(result.outcomes[0].old_name, "a.txt");
        assert_eq!(result.outcomes[0].new_name, "b.txt");
        assert!(result.outcomes[0].success);
        assert_eq!(result.outcomes[1].old_name, "b.txt");
        assert_eq!(result.outcomes[1].new_name, "a.txt");
        assert!(!result.outcomes[1].success);
        assert_eq!(result.outcomes[1].error.as_deref(), Some("disk full"));
        assert!(result.unrestorable_files.is_none());
    }

    #[test]
    fn names_the_files_that_could_not_be_restored_when_rollback_itself_fails() {
        let call_index = RefCell::new(0);
        let operations = ops(&[("a.txt", "b.txt"), ("b.txt", "a.txt")]);
        // Same call order as above; this time the rollback restore for op0 also fails.
        let result = execute_rename_plan(&operations, resolve_path, |_, _| {
            let i = *call_index.borrow();
            *call_index.borrow_mut() += 1;
            if i == 2 {
                Err("disk full".to_string())
            } else if i == 3 {
                Err("cannot restore a.txt either".to_string())
            } else {
                Ok(())
            }
        });
        assert!(!result.ok);
        assert_eq!(result.unrestorable_files, Some(vec!["a.txt".to_string()]));
    }
}
