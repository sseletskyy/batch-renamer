---
id: T2
title: "Add SORT/ORIGINAL/SMALL pattern computation + preselection"
layer: "domain"
deps: []
acs: ["AC-03", "AC-04", "AC-05", "AC-06"]
files_hint: ["src/renderer/src/features/rename/lib/patterns.ts", "src/renderer/src/features/rename/lib/patterns.test.ts"]
owner: "Sergiy Seletskyy"
estimate: "M"
status: "todo"
---

# T2 — Add SORT/ORIGINAL/SMALL pattern computation + preselection

## Why

The new pattern engine that replaces the free-form rule form; derives from [spec §AC-03/04/05/06](../spec.md) (see the "Pattern computation notes" above AC-01), [sad §5](../sad.md).

## What

New `src/renderer/src/features/rename/lib/patterns.ts`, pure and Vitest-tested (no DOM/Electron deps):
- `computeSort(files)` — plain incrementing counter, starting 0020, step 20, no padding cap.
- `computeOriginalOrSmall(files, folderDate)` — folderDate + 4-digit incrementing counter.
- Both preserve each file's own original extension unchanged.
- `preselect(files, folderDate)` — returns the one matching pattern, or `null` when zero or more-than-one preselection rule matches (AC-06a/b), or when the ORIGINAL/SMALL shape matches but `folderDate` is `null` (AC-06c). TIFF matching accepts `.tiff`/`.tif` case-insensitive; SMALL accepts `.jpg`/`.jpeg` case-insensitive.

## Definition of Done

- [ ] Vitest covers SORT's counter growth (e.g. file #2000 → `40000`, unpadded), ORIGINAL/SMALL naming with a sample folderDate, mixed-extension preservation, case-insensitive extension matching, and all three preselection outcomes (single match / no match / ambiguous match)
- [ ] lint + vet clean

## Notes

Runs in parallel with T1 — no shared files.
