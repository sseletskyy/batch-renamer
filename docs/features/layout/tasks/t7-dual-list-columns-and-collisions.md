---
id: T7
title: "Add extension/size columns and collision marking to the dual lists"
layer: "ui"
deps: ["T6"]
acs: ["AC-07", "AC-08", "AC-09", "AC-10"]
files_hint: [
  "src/renderer/src/features/rename/components/FileListTable.tsx",
  "src/renderer/src/features/rename/components/PreviewTable.tsx",
  "src/renderer/src/features/rename/RenameView.tsx"
]
owner: "Sergiy Seletskyy"
estimate: "M"
status: "todo"
---

# T7 — Add extension/size columns and collision marking to the dual lists

## Why

Derives from [spec §AC-07/08/09/10](../spec.md), [sad §5](../sad.md) (`FileListTable`/`PreviewTable` extended, reused as the left/right lists).

## What

Extend `FileListTable.tsx` (left, current names) and `PreviewTable.tsx` (right, previewed new names) with extension and human-readable size columns (e.g. `12.3 KB`, `1.4 MB`), keeping both lists in the same row order in `RenameView.tsx` so each row is a direct old-vs-new comparison. Colliding rows (from `useRenamePlan`'s collision state, T5) are visibly marked, naming which files collide, and the Apply button stays disabled while any collision exists. On a successful Apply both lists refresh from the renamed folder.

## Definition of Done

- [ ] Both tables show name/extension/size columns with size rendered human-readable
- [ ] Rows stay aligned old-vs-new in the same order
- [ ] A collision state visibly marks the colliding rows and disables Apply until resolved
- [ ] Post-Apply refresh shows the renamed folder in both lists
- [ ] lint + vet clean

## Notes

Depends on T6 landing `PatternBar` first so `RenameView.tsx`'s layout changes don't conflict with the `RuleForm` removal.
