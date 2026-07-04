---
id: T5
title: "Rewrite useRenamePlan to drive off Pattern + folderDate"
layer: "app"
deps: ["T2", "T3"]
acs: ["AC-03", "AC-05", "AC-06", "AC-07", "AC-08", "AC-09"]
files_hint: ["src/renderer/src/features/rename/hooks/useRenamePlan.ts"]
owner: "Sergiy Seletskyy"
estimate: "M"
status: "todo"
---

# T5 — Rewrite useRenamePlan to drive off Pattern + folderDate

## Why

The hook is the one place preview and Apply must share a computation path (spec §6 NFR row 3); derives from [spec §AC-03/05/06/07/08/09](../spec.md), [sad §4 point 6](../sad.md).

## What

Rewrite `useRenamePlan.ts` to take the loaded files, the selected `Pattern` (or `null`), and `folderDate` instead of find/replace rule text. It calls `patterns.ts` (T2) to compute previewed new names, reuses `buildRenamePlan`/`detectDuplicates` from `renameRules.ts` unchanged for collision detection, and exposes the same operations list to both the preview render and the `fs:renameFiles` call so Apply can never diverge from what was previewed.

## Definition of Done

- [ ] Preview rows and the operations sent to `fs:renameFiles` come from the same computed plan — no separate implementation
- [ ] Collision detection still marks colliding rows and the hook exposes an apply-disabled state while any collision exists
- [ ] Successful Apply's result feeds back into the same hook state so both lists can refresh (AC-08)
- [ ] lint + vet clean

## Notes

Depends on T2 (pattern computation) and T3 (folderDate available from the load response).
