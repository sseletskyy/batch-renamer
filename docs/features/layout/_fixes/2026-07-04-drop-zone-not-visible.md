---
slug: layout
date: 2026-07-04
triage: gap
acs: [AC-01]
commit: <sha>             # filled after the fix commit lands
recurrence_of: 2026-07-04-empty-drop-zone-too-small.md
---

# Fix: no visible indication of where to drop a folder

## Symptom

Doing: open the app and look for where to drag a folder. Expected: some visible
sign of where a drop lands. Got: nothing — the file-list area (the only spot
wired to accept a drop) carries no visual affordance and, before a folder is
loaded, is a single line of plain text easy to miss entirely. Affects every
user; a direct follow-up of the same-day fix
`_fixes/2026-07-04-empty-drop-zone-too-small.md`, which fixed the drop
target's *size* but not its *visibility*.

## Root cause

No AC required the drop zone to look droppable — US-02 explicitly frames the
Select Folder button as the fallback for when drag-and-drop "isn't
discoverable," so the gap was in the spec, not a code violation of an
existing AC. `RenameView.tsx` scoped the drag handlers to a small inner div
around `PreviewTable` (spec §8's "only the two-list area" resolution), with
no persistent hint and no highlight — so a user had to already know the
feature existed and where its boundaries were.

## The pinning test

`RenameView.test.tsx` — unit/component (RTL), two cases:

- "scopes the drop handlers to the whole app window" — before the fix,
  `screen.getByTestId('app-drop-zone')` threw `TestingLibraryElementError:
  Unable to find an element by: [data-testid="app-drop-zone"]` (GOOD red).
- "always shows a hint that drag-and-drop is supported" — before the fix,
  `screen.getByText(/drag a folder anywhere onto this window/i)` threw the
  same `Unable to find an element` error (GOOD red).

Both verified failing by stashing the `RenameView.tsx` fix and re-running.

## Spec patch

Gap — new user-facing behavior, confirmed with the user:

- **§8, item 2:** reopened the "only the two-list area" resolution — added:
  "Reopened and reversed (`_fixes/2026-07-04-drop-zone-not-visible.md`): the
  two-list-only zone gave users nothing visible to aim a drag at; widened to
  the whole app window."
- **AC-01:** "drags a folder from Finder onto the app's file-list area" →
  "drags a folder from Finder anywhere onto the app window".

## Follow-ups

- `sad.md`'s runtime-view sequence diagram (§6, flow 1) and
  `tasks/t8-drag-and-drop.md` still describe the drop target as "the
  two-list area only" — stale against the reversed §8 decision. Left
  unchanged here (design/task history, not the live contract); worth a pass
  next time `design layout` or `tasks layout` runs.
- No drag-over highlight (border/background change while a drag is actively
  over the window) — the persistent hint text was judged sufficient; add if
  users still report missing it.
