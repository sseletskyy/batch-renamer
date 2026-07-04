---
slug: layout
date: 2026-07-04
triage: gap
acs: [AC-15]
commit: a525f5c562052c98b8617f3271a75b0bf4ffa627
recurrence_of: none
---

# Fix: preview table grows unbounded instead of scrolling past 15 rows

## Symptom

For a folder with many files, the preview table (`PreviewTable.tsx`) had no
height cap — it rendered every row inline, growing the app's content area
indefinitely with no scrollbar. Expected: the list shows up to 15 files
without scrolling, and becomes independently scrollable beyond that so the
rest of the layout stays put. Affects every user loading a folder with more
than ~15 files.

## Root cause

No AC in `docs/features/layout/spec.md` ever addressed list height or
scrolling — AC-09/AC-10 specify the table's columns and row content but say
nothing about how many rows are visible at once. This is a gap, not a
violation: the code matched every existing AC, there was just nothing
constraining the list's height.

## The pinning test

`PreviewTable.test.tsx` — unit level — `caps the visible list height and
scrolls instead of growing past 15 rows (AC-15)`.

RED (before the fix, no scroll wrapper existed):

```
Unable to find an element by: [data-testid="preview-table-scroll"]
 ❯ src/renderer/src/features/rename/components/PreviewTable.test.tsx:65:31
   const scrollArea = screen.getByTestId('preview-table-scroll')
```

## Spec patch

(c) gap — added AC-15 (US-03, domain invariant) to §5:

> **Given** a folder is loaded with more files than fit in 15 rows
> **When** the Desktop user looks at the table
> **Then** the system caps the visible table area at 15 rows and makes it
> scrollable, so the rest of the app layout stays fixed and only the file
> list scrolls

## Follow-ups

- The 15-row cap is expressed as a fixed `max-h-[28rem]` (15 rows + header at
  the table's current `text-sm`/`py-1` row height, ~1.75rem each), marked
  with a `ponytail:` comment — if row styling changes, this constant needs
  retuning by hand rather than being derived automatically.
- No sticky header: scrolling the list also scrolls the column headers out of
  view. Not requested; add `sticky top-0` to the `<thead>` if it becomes an
  issue.
