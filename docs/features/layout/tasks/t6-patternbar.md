---
id: T6
title: "Replace RuleForm with PatternBar"
layer: "ui"
deps: ["T5"]
acs: ["AC-03", "AC-04", "AC-06", "AC-07"]
files_hint: [
  "src/renderer/src/features/rename/components/PatternBar.tsx",
  "src/renderer/src/features/rename/components/RuleForm.tsx",
  "src/renderer/src/features/rename/RenameView.tsx",
  "src/renderer/src/features/rename/lib/renameRules.ts",
  "src/renderer/src/features/rename/lib/renameRules.test.ts"
]
owner: "Sergiy Seletskyy"
estimate: "M"
status: "todo"
---

# T6 — Replace RuleForm with PatternBar

## Why

Spec §3 non-goals confirm free-form rules are out of scope; sad §5/§11 call for `RuleForm.tsx` and the old rule types to be deleted, not deprecated in place, in the same swap that introduces the new bar. Derives from [spec §AC-03/04/06/07](../spec.md), [sad §5](../sad.md), [sad §11 accepted debt](../sad.md).

## What

New `PatternBar.tsx`: a single-select SORT/ORIGINAL/SMALL bar wired into `RenameView.tsx` in place of `RuleForm`. Picking ORIGINAL or SMALL with no date-bearing ancestor folder is blocked, naming the two accepted date formats (AC-04). In the same task, delete `RuleForm.tsx` and remove `FindReplaceRule`/`CaseTransformRule`/`SequentialNumberRule`/`applyRule` from `renameRules.ts`, trimming the matching cases from `renameRules.test.ts` (keep tests for `splitExtension`/`detectDuplicates`/`buildRenamePlan`).

## Definition of Done

- [ ] `PatternBar` renders and drives pattern selection through `useRenamePlan` (T5)
- [ ] Selecting a blocked pattern (no date-bearing ancestor) surfaces the plain-language message naming both accepted formats
- [ ] `RuleForm.tsx` and the deleted rule types no longer exist anywhere in the tree; app builds
- [ ] `renameRules.test.ts` passes with only the kept functions covered
- [ ] lint + vet clean

## Notes

New component + old-component deletion are one atomic swap — `RenameView.tsx` can't reference both at once.
