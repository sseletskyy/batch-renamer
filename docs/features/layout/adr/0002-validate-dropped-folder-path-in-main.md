---
status: Accepted
owner: "Sergiy Seletskyy"
reviewers: []
updated_at: "2026-07-04"
feature_size: "S"
ticket: "docs/features/layout/spec.md"
---

# 0002 — Validate a dropped folder path in the main process before adopting it

- **Status:** Accepted
- **Date:** 2026-07-04
- **Deciders:** Sergiy Seletskyy (Architect), during `sdd:design layout`

## Context

Drag-and-drop (US-01, AC-01, AC-02) hands the renderer a `File` object for whatever was dropped. Electron's `webUtils.getPathForFile()` resolves that to a real OS path string — but that string originates and is held in the renderer process. The app's one real trust boundary, already called out in `docs/architecture-map.md` and in this feature's own spec §6.1, is that the renderer never gets to trust its own idea of a path for filesystem operations; every filename crossing the IPC boundary is re-validated main-side. Spec §6.1 explicitly asks design to confirm the concrete drag-and-drop path-resolution mechanism still routes through that same validation.

## Decision drivers

- Existing security invariant: renderer-proposed paths are never trusted directly (`docs/architecture-map.md` Constraints; spec §6.1 abuse case).
- AC-02: a drop must be rejected, with the current folder unchanged, unless it is exactly one folder.
- Spec §6.1: "the existing main-process path-validation invariant is reused unchanged — the renderer never gets to trust its own idea of the path," with an explicit note for `design` to confirm the mechanism.

## Considered options

1. **New `dialog:selectFolderFromPath(candidatePath)` IPC handler** — main runs `fs.stat` (exists), `isDirectory()` (is a folder, not the multi-item/single-file case from AC-02), and `fs.realpath()` (resolves any symlink so it can't quietly point outside the intended tree) before adopting the path as `selectedFolder`.
2. **Trust the renderer-resolved path directly** — main sets `selectedFolder` to whatever the renderer sends, no check.
3. **Validate in the renderer** — use `DataTransferItem.webkitGetAsEntry()` to check single-item/directory-ness client-side, then send only a "pre-validated" path to main.

## Decision outcome

**Chosen:** Option 1. It matches the "renderer proposes, main verifies" pattern already used for every filename crossing the IPC boundary in `safePath.ts`, and it is the concrete mechanism spec §6.1 asked this stage to confirm. Option 2 is exactly the invariant violation the spec calls out. Option 3 still ends with the renderer deciding what to trust — the existing invariant forbids that regardless of which renderer-side check runs first, so it is not a genuine alternative here, only a way to make main's check redundant rather than replace it.

## Consequences

**Positive**
- One consistent trust model for every filesystem entry point in the app — main always verifies before acting.
- `fs.realpath()` catches a symlink pointing outside the intended tree before it becomes the trusted root.

**Negative**
- One extra IPC round trip and a small validation function (`stat` + `isDirectory` + `realpath`) versus trusting the path outright.

**Neutral**
- The existing `dialog:selectFolder` handler is untouched — both handlers converge on setting the same `selectedFolder` module variable.

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4
- Related ADR: [[0001-bundle-ancestor-date-into-folder-load-response]] — both extend the same `selectedFolder`-setting surface
