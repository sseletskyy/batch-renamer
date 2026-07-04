---
id: T9
title: "Add integration coverage for preselection and collision UI states"
layer: "tests"
deps: ["T5", "T7"]
acs: ["AC-04", "AC-05", "AC-06", "AC-07"]
files_hint: [
  "src/renderer/src/features/rename/hooks/useRenamePlan.test.ts",
  "src/renderer/src/features/rename/components/PreviewTable.test.tsx"
]
owner: "Sergiy Seletskyy"
estimate: "S"
status: "todo"
---

# T9 — Add integration coverage for preselection and collision UI states

## Why

T1/T2 unit-test the pure computation in isolation; this task proves the pieces integrate correctly end to end, per [spec §AC-04/05/06/07](../spec.md).

## What

New `useRenamePlan.test.ts` exercising all three preselection outcomes (exactly one rule matches, zero match, more than one match — including the date-gated case from AC-06c) through the real hook wired to `patterns.ts` + a `folderDate`. Extend `PreviewTable.test.tsx` (already exists) to cover the collision-marked / Apply-disabled render state.

## Definition of Done

- [ ] `useRenamePlan.test.ts` passes covering all three preselection outcomes
- [ ] `PreviewTable.test.tsx` covers the collision state
- [ ] lint + vet clean

## Notes

Closes the loop between T1/T2's unit tests and T5/T7's wiring — no new production code, tests only.
