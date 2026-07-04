---
slug: layout
date: 2026-07-04
triage: gap
acs: [AC-16]
commit: 9cea334
---

# Fix: no way to refresh or clear a loaded folder

## Symptom

Requested: once a folder is loaded, add a way to reload its contents without
re-picking it, and a way to clear the selection back to the no-folder state
— both as buttons sitting between the existing Select Folder button and the
folder-path text.

## Root cause

Gap, not a regression — no AC covered either behavior. `FolderPicker.tsx`
only ever rendered the Select Folder button and the path; there was no
affordance to re-list the current folder's files (e.g. after the user adds
files to it from Finder) or to deliberately drop the loaded folder. On the
main-process side, `selectedFolder` (the sole main-owned source of truth for
"which folder are we operating on", per the comment at
`src/main/index.ts:19`) had no path that ever reset it to `null` — clearing
it purely in the renderer would have left the two processes' notions of
"which folder is loaded" inconsistent (a stale `selectFolder` dialog-cancel
or a `Refresh` click after Clear would have silently resurrected the old
folder).

## The pinning test

`FolderPicker.test.tsx` (new file) — unit/component (RTL), three cases:

- "hides Refresh and Clear when no folder is selected" — guards against the
  buttons leaking into the always-empty state.
- "shows Refresh (green) and Clear (red) between Select Folder and the path
  once a folder is selected" — before the fix, `screen.getByRole('button',
  { name: 'Refresh' })` throws `Unable to find an accessible element` (GOOD
  red); asserts both position (`Select Folder, Refresh, Clear` in DOM order)
  and Tailwind color classes.
- "calls onRefresh and onClear when clicked" — before the fix, no such
  buttons exist to click.

Verified failing by stashing the `FolderPicker.tsx`/`RenameView.tsx` changes
and re-running.

## Spec patch

Gap — new user-facing behavior, confirmed with the user (kept as drafted):

- **AC-16 (US-02) — added.** Refresh/Clear appear only when a folder is
  loaded, sit between Select Folder and the path, Refresh re-reads the
  current folder without changing it, Clear resets both renderer and main
  state to no-folder-loaded.

## Follow-ups

- Added `clearFolder` to `BatchRenamerApi` / `dialog:clearFolder` IPC
  handler in `src/main/index.ts` — the second (and only other) way
  `selectedFolder` can be set, alongside `selectFolder`/
  `selectFolderFromPath`; updated the ownership comment to match.
- None outstanding — Refresh reuses the existing `loadFolder` path, Clear
  mirrors the existing no-folder initial state exactly.
