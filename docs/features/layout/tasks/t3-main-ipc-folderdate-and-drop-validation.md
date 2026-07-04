---
id: T3
title: "Extend fs:listFiles with folderDate and add dialog:selectFolderFromPath"
layer: "ports"
deps: ["T1"]
acs: ["AC-01", "AC-02", "AC-04", "AC-05", "AC-13"]
files_hint: ["src/main/index.ts", "src/shared/ipc.ts", "src/preload/index.ts", "src/preload/index.d.ts"]
owner: "Sergiy Seletskyy"
estimate: "M"
status: "todo"
---

# T3 — Extend fs:listFiles with folderDate and add dialog:selectFolderFromPath

## Why

Implements ADR-0001 (bundle ancestor-date into the load response) and ADR-0002 (validate a dropped path main-side before adopting it); derives from [spec §AC-01/02/04/05/13](../spec.md), [sad §4/§5](../sad.md).

## What

- `fs:listFiles`'s handler in `src/main/index.ts` computes `folderDate` via `ancestorDate.ts` (T1) on every call and includes it in the response.
- New `dialog:selectFolderFromPath` IPC handler: runs `stat` + `isDirectory()` + `realpath()` on the candidate path before adopting it as `selectedFolder`; rejects anything that isn't a single real directory with a plain-language reason (AC-02).
- `src/shared/ipc.ts`'s `BatchRenamerApi` and the `listFiles` response type gain the new shapes; `src/preload/index.ts` and `index.d.ts` expose `selectFolderFromPath` alongside the existing `selectFolder`.

## Definition of Done

- [ ] `fs:listFiles` response includes `folderDate: string | null`, refreshed on every load (covers AC-13's folder-switch case for free)
- [ ] `dialog:selectFolderFromPath` accepts a real single directory and rejects a file / multi-item candidate with a named reason, current `selectedFolder` unchanged on rejection
- [ ] `BatchRenamerApi` + preload compile against the new shapes, no renderer call site left on the old type
- [ ] lint + vet clean

## Notes

This is a compile-coupled contract change (`src/shared/ipc.ts`) folded into this implementing task per the tasks-skill contract-task rule — not split into its own PR. Shares `src/main/index.ts` with T4; `implement` serializes them via the overlapping `files_hint`.
