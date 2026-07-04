---
status: Accepted
owner: "Sergiy Seletskyy"
reviewers: []
updated_at: "2026-07-04"
feature_size: "S"
ticket: "docs/features/layout/spec.md"
---

# 0001 — Bundle ancestor-date resolution into the folder-load response

- **Status:** Accepted
- **Date:** 2026-07-04
- **Deciders:** Sergiy Seletskyy (Architect), during `sdd:design layout`

## Context

AC-04 and AC-05 require the app to walk upward from the loaded folder toward the filesystem root, looking for a folder whose name reads as a date (`YYYY-MM-DD` or `YYYY_MM_DD`), to gate and feed the ORIGINAL and SMALL patterns. Only the main process can do this walk — the renderer has no direct filesystem access (`nodeIntegration` is off) and, per the app's existing security invariant, must never be trusted with real paths for actual filesystem operations. Something has to decide how this new piece of information — "is there a date-bearing ancestor, and what date" — crosses the main↔renderer IPC boundary.

## Decision drivers

- AC-04: block the ORIGINAL/SMALL patterns when no date-bearing ancestor folder exists (spec §5).
- AC-05: preselection and the computed new names must draw on the ancestor folder's date, not just each file's own name (spec §5).
- AC-13: switching to a different folder must refresh everything "exactly as if it were the first import" — including the date context.
- Existing invariant: the renderer never gets to trust its own idea of a path for filesystem operations (`docs/architecture-map.md` Constraints).
- NFR: folder load + preview render ≤ 300 ms for up to 2,000 files (spec §6) — favors fewer IPC round trips.

## Considered options

1. **Bundle `folderDate: string | null` into the existing `fs:listFiles` response.** Main computes the ancestor walk once, at the same moment it already reads the directory, and returns the resolved date string alongside the file list.
2. **Add a separate `fs:getFolderDate()` IPC call**, invoked by the renderer right after `fs:listFiles`.

## Decision outcome

**Chosen:** Option 1. It's one round trip instead of two, the date is always fresh whenever the file list is (re)loaded — which also covers AC-13's folder-switch case for free — and it removes the possibility of the two calls disagreeing about which folder they're describing.

## Consequences

**Positive**
- Single source of truth for "what folder is currently loaded and what's its date" — refreshed atomically with the file list.
- Better fit for the ≤300 ms NFR than two round trips would be.
- No new endpoint to keep in sync with `selectedFolder` changes.

**Negative**
- `fs:listFiles`' response shape changes — the shared `BatchRenamerApi` type in `src/shared/ipc.ts` and its one renderer call site must be updated together.

**Neutral**
- A future second consumer of `folderDate` (if any) reads it off the same response; no new endpoint is needed for that either.

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4
