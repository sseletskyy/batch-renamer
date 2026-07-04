---
id: T8
title: "Add drag-and-drop folder import on the two-list area"
layer: "ui"
deps: ["T3", "T7"]
acs: ["AC-01", "AC-02", "AC-11", "AC-13"]
files_hint: ["src/renderer/src/features/rename/RenameView.tsx", "src/renderer/src/App.tsx"]
owner: "Sergiy Seletskyy"
estimate: "M"
status: "todo"
---

# T8 — Add drag-and-drop folder import on the two-list area

## Why

Derives from [spec §AC-01/02/11/13](../spec.md), [sad §4 point 4 / §6 flow 1](../sad.md), [ADR-0002](../adr/0002-validate-dropped-folder-path-in-main.md).

## What

Add a drop target scoped to the two-list area only (per spec §8's resolved open question — not the whole window). On drop, resolve the item's path via `webUtils.getPathForFile()` and call `window.api.selectFolderFromPath` (T3), which re-validates main-side before adopting it. A single-file drop or a multi-item drop is rejected with a plain-language message and the currently loaded folder stays unchanged (AC-02). Dropping a different folder over an already-loaded one replaces it and its preview exactly as a first import, discarding any unapplied pattern selection with no confirmation prompt (AC-13). The existing Select Folder button (`FolderPicker.tsx`) keeps working unchanged as the fallback (AC-11).

## Definition of Done

- [ ] Dropping a single real folder loads it exactly as the existing picker does
- [ ] Dropping a file, or multiple items, is rejected with a plain message; current folder unchanged
- [ ] Dropping a new folder over a loaded one replaces it and clears any unapplied pattern with no prompt
- [ ] lint + vet clean

## Notes

Never adopts the renderer-resolved path directly — always round-trips through `dialog:selectFolderFromPath` (T3) per the app's one real trust boundary.
