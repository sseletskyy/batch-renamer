---
slug: layout
date: 2026-07-05
triage: gap
acs: [AC-17]
commit: TBD (fill in after this fix is committed)
recurrence_of: none
---

# Fix: file list includes hidden files, directories, and non-image files

## Symptom

Doing: load a folder that contains a mix of image files, dotfiles
(`.DS_Store`, `.git`), subfolders, and non-image files (e.g. PNGs). Expected:
the rename table only ever shows the image files the app actually knows how
to rename. Got: every `readdir` entry is listed — dotfiles, directories, and
non-image extensions all show up as rows, cluttering the table and (per
AC-06) silently preventing pattern preselection whenever such a file happens
to also satisfy more than one rule or none at all. Affects every user, every
folder load; present since the initial `fs:listFiles` handler landed (predates
`layout`).

## Root cause

`fs:listFiles` (`src/main/index.ts`) builds its entry list directly from
Node's `readdir`, which has no dotfile-skipping option (unlike, say,
`FileManager.contentsOfDirectory(... .skipsHiddenFiles)` on native platforms)
and does not itself distinguish files from directories or filter by
extension. No acceptance criterion in `docs/features/layout/spec.md` ever
required narrowing the list to image types or excluding hidden
entries/directories — AC-06 even used "PNG files" as an example of a file
that stays *visible* but unmatched. A gap, not a violated AC.

## The pinning test

`src/main/lib/shouldListFile.test.ts` — unit level — accepts each image
extension (case-insensitive), rejects a non-image extension, rejects a
dotfile regardless of extension, and rejects a directory regardless of
name/extension (AC-17).

RED (before the fix, the predicate didn't exist / `fs:listFiles` didn't call
it):

```
Cannot find module './shouldListFile' imported from 'src/main/lib/shouldListFile.test.ts'
```

## Spec patch

(c) gap — new AC-17 added under US-06 in `docs/features/layout/spec.md`,
marked `<!-- added-by-fix: 2026-07-05 -->`:

> **Given** a folder is loaded
> **When** the system reads its contents
> **Then** the file list includes only entries whose extension is `.tiff`,
> `.tif`, `.jpg`, or `.jpeg` (case-insensitive), excluding any entry that is a
> directory or whose name starts with `.` — these never reach sorting,
> display, or pattern preselection

AC-06 reworded in place (no behavior change) to reflect that a non-matching
file like a PNG no longer reaches the list at all, rather than being shown
unmatched.

## Follow-ups

None — the filter lives in the one shared IPC handler every consumer
(table display, preselection, rename-plan) routes through, so no
renderer-side change was needed.
