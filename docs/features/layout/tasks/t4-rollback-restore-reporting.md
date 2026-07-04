---
id: T4
title: "Fix mid-batch rollback to report unrestorable files"
layer: "ports"
deps: []
acs: ["AC-12"]
files_hint: ["src/main/lib/renameExecutor.ts", "src/main/lib/renameExecutor.test.ts", "src/main/index.ts"]
owner: "Sergiy Seletskyy"
estimate: "S"
status: "todo"
---

# T4 — Fix mid-batch rollback to report unrestorable files

## Why

`fs:renameFiles`' current rollback (`src/main/index.ts`) silently swallows a failed restore (empty `catch` block) instead of naming the file, violating [spec §AC-12](../spec.md)'s "additionally names which specific files could not be restored" clause.

## What

Extract the existing two-phase rename + rollback loop out of the inline `ipcMain.handle('fs:renameFiles', ...)` closure into `src/main/lib/renameExecutor.ts` (same shape as `safePath.ts`/`renamePlanValidation.ts` — pure enough to unit test with injected rename/stat calls). Track which `completedTemp` restores fail and include their original names in the returned failure message/outcomes; keep the old→temp→new sequencing itself unchanged.

## Definition of Done

- [ ] Vitest: a restore failure during rollback surfaces the specific file name(s) that couldn't be restored
- [ ] Vitest: a clean rollback (all restores succeed) still reports the batch failed with the folder unchanged
- [ ] `fs:renameFiles` handler in `index.ts` delegates to the extracted executor, behavior otherwise unchanged
- [ ] lint + vet clean

## Notes

Independent of T1–T3; shares `src/main/index.ts` with T3 so `implement` serializes them via the overlapping `files_hint`, but there is no logical dependency between the two.
