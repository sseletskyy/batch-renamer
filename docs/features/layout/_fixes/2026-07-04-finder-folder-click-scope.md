---
slug: layout
date: 2026-07-04
triage: gap
acs: []
commit: 5d3ff8a
recurrence_of: none
---

# Fix: Finder folder-click launch/second-instance handling had no AC, task, or test

## Symptom

The independent review (`docs/features/layout/_review/review-2026-07-04.md`) flagged that commit `5d3ff8a` added new runtime behavior — launching the app with a folder path via Finder's Services menu (`folderPathFromArgv`, single-instance `second-instance` argv forwarding, the `folder:opened` IPC channel) — with no corresponding AC in `spec.md`, no task in `tasks.json`, and no test.

## Root cause

This behavior was added directly as a "fix" commit outside the TDD loop (no RED test first), so it slipped in as unspecced scope. It is real, useful functionality (double-clicking a folder association or a Finder Quick Action re-uses the already-running app instance and loads the folder), but it was never traced through the spec → task → test chain the rest of the feature follows.

## Resolution

No behavior change. This record documents the scope so it's traceable, and closes the test gap the review flagged: `folderPathFromArgv` was extracted from `src/main/index.ts` (where it lived inline, untestable due to the file's module-load-time side effects — `app.requestSingleInstanceLock()`, `app.whenReady()`) into `src/main/lib/argv.ts`, a small pure function matching the existing `ancestorDate.ts` / `folderPath.ts` convention. `src/main/lib/argv.test.ts` covers: a folder path found among flags, no folder path present, and empty argv.

## Spec patch

None — this is out-of-spec convenience scope (a Finder integration nicety), not a business requirement any US/AC names. If it should be formalized as a first-class feature (e.g. its own AC under US-01 or US-02), that's a product decision, not a bug fix — left as-is per the review's "Fix now" resolution, which asked only for scope documentation + test coverage.

## Follow-ups

- If a file/folder association or dock-drop launch path is ever added, revisit whether this deserves a proper AC under US-01.
