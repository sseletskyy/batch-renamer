---
id: T1
title: "Add ancestor date-shape walk-up matcher"
layer: "domain"
deps: []
acs: ["AC-04", "AC-05", "AC-06"]
files_hint: ["src/main/lib/ancestorDate.ts", "src/main/lib/ancestorDate.test.ts"]
owner: "Sergiy Seletskyy"
estimate: "S"
status: "todo"
---

# T1 — Add ancestor date-shape walk-up matcher

## Why

ADR-0001 needs a pure walk-up + date-shape matcher to compute `folderDate`; derives from [spec §AC-04/AC-05](../spec.md), [ADR-0001](../adr/0001-bundle-ancestor-date-into-folder-load-response.md).

## What

New `src/main/lib/ancestorDate.ts`, shaped like `safePath.ts`: given a starting directory, walk upward toward the filesystem root testing each folder's `basename` against `YYYY-MM-DD` / `YYYY_MM_DD` (shape only, no calendar validity check — e.g. `2026-13-45` matches), returning the first match's date string or `null` if none exists before the root.

## Definition of Done

- [ ] Vitest covers: a match at the loaded folder itself, a match several levels up, both separators, a shape-only match with an invalid calendar date, and no match all the way to root
- [ ] lint + vet clean

## Notes

No filesystem I/O mocking needed if the walk takes a directory-listing/parent function as a parameter — keep it pure per the existing `lib/` convention (no Electron/DOM deps).
