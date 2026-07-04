---
slug: layout
date: 2026-07-04
triage: gap
acs: [AC-14]
commit: 59b5def2574658a1d5d982850f75a7f2e6d20159
recurrence_of: none
---

# Fix: pattern flips and Apply re-enables right after a successful rename

## Symptom

Doing: pick a pattern (e.g. ORIGINAL), click Apply once the preview looks
right. Expected: the result stays visible and Apply is unusable until the
user deliberately changes something. Got: the pattern silently switches to a
different one (e.g. SORT) and the Apply button re-enables itself right after
the rename completes — a second click re-runs the batch under a pattern the
user never chose. Affects every user, every Apply, whenever the renamed
files happen to also match a different preselection rule; present since the
pattern-preselection mechanic (AC-05/AC-13) landed.

## Root cause

`useRenamePlan.ts` resets the pattern to a fresh `preselectPattern(files,
folderDate)` any time the `files` array reference changes (`files !==
lastFiles`). That reset is correct for AC-13 (a genuinely new folder loaded)
but `RenameView.handleApply` reuses the *exact same* files-changed path to
refresh the table after a successful rename (`src/renderer/src/features/rename/RenameView.tsx:30-41`
calling `setFiles(refreshed.files)`). The hook can't tell "new folder" from
"same folder, just renamed" apart, so it always re-preselects — and renamed
files can coincidentally match a *different* rule (e.g. now date-prefixed,
matching SORT) than the one just applied, flipping the pattern and making
`plan.items` show "changed" again, which re-enables Apply.

No AC covered what should happen to the pattern/Apply state right after a
successful Apply (AC-08 only specifies the rename + table refresh) — a gap,
not a violated AC.

## The pinning test

`useRenamePlan.test.ts` — unit level — "keeps the applied pattern (and a
disabled-Apply preview) when files refresh post-Apply (AC-14)".

RED (before the fix):

```
AssertionError: expected 'SORT' to be 'ORIGINAL' // Object.is equality
 ❯ src/renderer/src/features/rename/hooks/useRenamePlan.test.ts:68:36
```

## Spec patch

(c) gap — new AC-14 added under US-07 in `docs/features/layout/spec.md`,
marked `<!-- added-by-fix: 2026-07-04 -->`:

> **Given** Apply just completed successfully
> **When** the table refreshes to reflect the renamed files
> **Then** the system keeps the previously-selected pattern unchanged and
> keeps the Apply button disabled until the Desktop user picks a different
> pattern or loads a different folder

## Follow-ups

- None — the fix is the root-cause guard in `useRenamePlan`; disabling Apply
  falls out naturally (the idempotent preview shows no changes) rather than
  needing a separate forced-disabled flag.
