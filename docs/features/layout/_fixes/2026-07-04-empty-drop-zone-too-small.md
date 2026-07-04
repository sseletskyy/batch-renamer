---
slug: layout
date: 2026-07-04
triage: regression
acs: [AC-01]
commit: <sha>             # filled after the fix commit lands
recurrence_of: none
---

# Fix: dragging a folder from Finder onto the app does nothing when no folder is loaded yet

## Symptom

Doing: open the app fresh (no folder loaded) and drag a folder from Finder onto the
app window. Expected: the folder loads (AC-01's happy path is explicitly "no folder
loaded"). Got: nothing happens — the drop is silently swallowed. Affects every user
on first launch, since the drag-and-drop feature (T8) landed.

## Root cause

`RenameView.tsx`'s `onDrop`/`onDragOver` handlers are attached to a `<div>` that
wraps `<PreviewTable>` (`RenameView.tsx:88`). That div has no min-height — its size
is whatever its content needs. When no folder is loaded, `PreviewTable` renders a
single line of placeholder text ("No files in this folder.", `PreviewTable.tsx:18`),
so the actual droppable area collapses to roughly one text line. `App.tsx` also
`preventDefault`s `dragover`/`drop` at the window level specifically so *only* this
div's handler acts on a drop — so a drop landing anywhere outside that thin strip is
correctly prevented from navigating, but never reaches `handleDrop` either. No test
exercised the empty-state drop target's size, so this shipped unnoticed.

## The pinning test

`RenameView.test.tsx` — unit/component (RTL) — "gives the drop zone a real minimum
height before any folder is loaded". First run (RED):

```
Error: expect(received).toHaveClass()
received value must be an HTMLElement or an SVGElement.
Received has type:  Null
```

(the `[data-testid="drop-zone"]` ancestor didn't exist yet — GOOD red, failing on
the exact thing the fix adds).

## Spec patch

None — AC-01 was right; re-verified: "no folder loaded" is still the happy-path
precondition, satisfied now that the drop zone has a real size in that state.

## Follow-ups

- None. The empty-state placeholder still reads "No files in this folder." rather
  than a "drop a folder here" affordance — a UX polish, not required by any AC.
