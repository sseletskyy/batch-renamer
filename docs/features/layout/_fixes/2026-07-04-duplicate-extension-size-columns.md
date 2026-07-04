---
slug: layout
date: 2026-07-04
triage: spec-bug
acs: [AC-01, AC-03, AC-08, AC-09, AC-10]
commit: 29533ab47c474aeb6817a31ed7a2bb7bc69d10eb
recurrence_of: none
---

# Fix: Extension and Size columns are duplicated across the two-list preview

## Symptom

Screenshot of the running app: the left table (Name, Extension, Size) and the
right table (New name, Extension, Size) sit side by side, so Extension and
Size each appear twice on screen for the same file. Expected: one set of
columns — Name, New name, Extension, Size — per row. Affects every user,
every folder load; present since the T7 dual-list layout landed.

## Root cause

`docs/features/layout/spec.md` AC-09 literally specified "the left list
shows the current filenames and the right list shows the previewed new
names", and AC-10 required "each row shows that file's name, extension, and
size ... as separate columns" for "either list" — i.e. the spec itself
mandated two independent tables, each carrying its own Extension/Size
columns. `FileListTable.tsx` (left) and `PreviewTable.tsx` (right) each
implemented their own copy per the AC wording, so the duplication was spec-
compliant, not a coding mistake. A reasonable implementer reading AC-09/10
would build exactly what's on screen — the wording, not the code, is the
root cause.

No existing test caught this because `PreviewTable.test.tsx` only ever
rendered `PreviewTable` in isolation; nothing asserted on the combined
`RenameView` layout where the duplication becomes visible.

## The pinning test

`PreviewTable.test.tsx` — unit level — `renders name once, alongside new
name, extension, and size (AC-09/AC-10, no duplicate columns)`.

RED (before the fix, `PreviewTable` had no "Name" column at all):

```
Unable to find an element with the text: a.txt
 ❯ src/renderer/src/features/rename/components/PreviewTable.test.tsx:35:19
   expect(screen.getByText('a.txt')).toBeInTheDocument()
```

## Spec patch

(b) spec-bug — AC-09/AC-10 patched from a two-list model to a single merged
table (adjoining AC-01, AC-03, AC-08 wording updated for consistency, since
they referenced the same "left-hand/right-hand list" mechanic):

- **AC-09, before:** "the left list shows the current filenames and the
  right list shows the previewed new names in the same row order" → **after:**
  "the system shows one table with a row per file, a 'Name' column with the
  current filename and a 'New name' column with the previewed new name side
  by side in that row"
- **AC-10, before:** "each row shows that file's name, extension, and size
  ... as separate columns" (per "either list") → **after:** "each row shows
  that file's name, new name, extension, and size ... as separate columns,
  with extension and size appearing once per row (not duplicated)"
- **AC-01/AC-03/AC-08:** "left-hand list" / "right-hand list" / "both lists"
  reworded to "the table's 'Name' column" / "the table's 'New name' column" /
  "the table", matching the merged layout.
- US-03 and the §4 approach narrative reworded from "two lists" to "one
  table, old and new names side by side per row" for the same reason.

## Follow-ups

- `FileListTable.tsx` deleted (dead code once the two tables merged).
- None on the code side beyond the merge — no drive-by refactors.
