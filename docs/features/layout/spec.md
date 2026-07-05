---
status: Draft
owner: "Sergiy Seletskyy"
reviewers: ["Sergiy Seletskyy"]
updated_at: "2026-07-04"
feature_size: "S"
---

# Spec — layout

> **Glossary:** [CONTEXT](../../../CONTEXT.md)
> **Reference module / docs / channels used:** `docs/TODO.md` (the feature backlog this spec formalizes), `docs/architecture-map.md` (existing renderer/main/IPC conventions this feature must fit into).

## 1. Context

Today's Batch Renamer asks the Desktop user to pick a folder, then hand-write a find/replace rule to transform filenames — workable for a one-off rename, but tedious for the user's actual recurring job: renaming a folder of scanned or exported files (TIFF scans, JPEG previews) into one of a few fixed, well-known naming conventions every time. There is no drag-and-drop import, no way to see old and new names side by side before committing, and no shortcut for the three conventions the user actually applies over and over.

This spec exists now because the find/replace-based rule form has reached the point where it costs more typing than it saves: every batch requires re-deriving the same find/replace pattern by hand, with no memory of "this is just the SORT convention again."

The committed approach: replace the free-form find/replace rule with three named, parameterless **patterns** (SORT, ORIGINAL, SMALL) the Desktop user picks from directly; add drag-and-drop folder import alongside the existing folder-picker button; and reshape the middle of the screen into one table with old and new names side by side per row (current name vs. previewed new name) so the effect of a pattern is visible before the Desktop user commits. The system also **preselects** a pattern automatically from the folder's file extensions and existing filenames, so the common case needs no manual pattern choice at all.

Decision override: the third pattern's canonical name is **ORIGINAL**, not "ORIGIN" — `docs/TODO.md` uses both spellings inconsistently (introducing the pattern as "ORIGIN" but naming it "ORIGINAL" in the preselection rule); the Desktop user confirmed ORIGINAL is correct — rationale: matches the user's stated intent, verified directly rather than guessed.

## 2. Goals

- The Desktop user can batch-rename a folder of files into one of three standard naming conventions without hand-authoring a rule.
- The common case (a folder whose contents match a known convention) requires zero manual pattern selection — the system preselects correctly.
- The Desktop user can see exactly what will change (old name → new name, per file) before committing, so an irreversible rename is never a surprise.

## 3. Non-goals

- Recursing into nested folders — the list shows only files directly inside the selected folder, never contents of subfolders (matches today's single-level model; recursion is a separate feature if ever needed).
- A custom find/replace or regex-based rule — this feature replaces that workflow with the three fixed patterns; free-form rules are out of scope here (may return later as a fourth "custom" option, not decided now).
- Undo / rollback of an already-applied rename batch — no rename history is kept; the app has never supported this and this feature doesn't add it. (Distinct from AC-12's in-flight failure recovery, which only rolls back files renamed earlier in that same still-running Apply; once Apply finishes successfully the result is final and this non-goal applies.)
- Manual per-file name editing in the preview — the new name is always fully computed by the selected pattern; the Desktop user influences the outcome only by choosing a different pattern, not by hand-editing individual preview rows.

## 4. User stories

### US-01: Import a folder by dragging it in

**As a** Desktop user
**I want** to drag a folder from Finder onto the app
**So that** I can start a rename session without navigating a file-picker dialog

### US-02: Import a folder via the existing picker

**As a** Desktop user
**I want** to keep using the "Select Folder" button
**So that** I have a working fallback if drag-and-drop isn't convenient or discoverable

### US-03: Preview old vs. new names side by side

**As a** Desktop user
**I want** to see the current filenames and the previewed new filenames together, old vs. new, at once
**So that** I can check the effect of a pattern before committing to an irreversible rename

### US-04: Choose a rename pattern

**As a** Desktop user
**I want** to pick one of SORT, ORIGINAL, or SMALL from a single top bar
**So that** I can apply the exact convention my current batch needs, without authoring a rule

### US-05: Get the right pattern preselected automatically

**As a** Desktop user
**I want** the system to guess the correct pattern from the folder's file extensions and existing filenames
**So that** the common case needs no manual pattern choice at all

### US-06: See size and extension before renaming

**As a** Desktop user
**I want** the file list to show each file's extension and size alongside its name
**So that** I can sanity-check I dropped the right folder before committing

### US-07: Apply the batch rename

**As a** Desktop user
**I want** to click one Apply button once I'm satisfied with the preview
**So that** the whole folder is renamed in one action

## 5. Acceptance criteria

> **Pattern computation notes:**
> - SORT's counter and ORIGINAL/SMALL's counter are plain decimal integers with no fixed-width padding cap — the digit count shown in the examples below (e.g. `0020`, `001`) grows for large batches (e.g. file #2000 under SORT is `40000`) rather than being truncated, re-padded, or rejected.
> - Every pattern computes only the base name; each file keeps its own original extension unchanged — a folder mixing extensions renames each file to `<computed-base>.<that file's own extension>`.
> - TIFF matching (SORT's and ORIGINAL's preselection rules) accepts both `.tiff` and `.tif`, case-insensitive; SMALL's preselection rule accepts `.jpg`/`.jpeg`, case-insensitive.

### AC-01 (US-01) — happy path

**Given** the Desktop user has the app open with no folder loaded
**When** the Desktop user drags a folder from Finder anywhere onto the app window
**Then** the system loads that folder's files into the table's "Name" column, sorted alphabetically (case-insensitive natural sort, so `file2` sorts before `file10`), exactly as if the user had used the Select Folder button

### AC-02 (US-01) — error

**Given** the Desktop user is dragging an item onto the app
**When** the dropped item is a single file rather than a folder (or multiple items are dropped at once)
**Then** the system rejects the drop and tells the Desktop user plainly that only a single folder can be dropped, without changing the currently loaded folder

### AC-03 (US-04) — happy path

**Given** a folder is loaded and no pattern is selected yet
**When** the Desktop user picks the SORT pattern from the top bar
**Then** the table's "New name" column immediately shows each file's previewed new name following the SORT sequence (starting at 0020, incrementing by 20), and the Apply button becomes available

### AC-04 (US-04) — domain invariant

**Given** a folder is loaded such that no ancestor folder — starting at the loaded folder itself and walking upward toward the filesystem root — has a name that reads as a date (neither `YYYY-MM-DD` nor `YYYY_MM_DD`; a shape match on the digits is sufficient, e.g. `2026-13-45` still counts as date-shaped, no calendar validity check)
**When** the Desktop user picks the ORIGINAL or SMALL pattern, both of which require a date drawn from the nearest such date-bearing ancestor folder
**Then** the system blocks applying that pattern and tells the Desktop user plainly that a date-bearing ancestor folder (the loaded folder itself, or one of the folders above it) must exist for this pattern, naming the two accepted date formats

### AC-05 (US-05) — cross-context

**Given** a folder is loaded whose nearest date-bearing ancestor folder — the loaded folder itself, or the nearest one above it — is named e.g. `2026-01-02`, and whose files are TIFF (`.tiff` or `.tif`, case-insensitive) with 4-digit names (e.g. `0105`)
**When** the folder finishes loading
**Then** the system preselects the ORIGINAL pattern automatically (from the files' own extension and name shape, gated on that date-bearing ancestor folder actually existing — see AC-04), and if the Desktop user applies it, every previewed new name incorporates that same ancestor folder's date — the naming outcome draws on the folder's context, not just each file's own name

### AC-06 (US-05) — no match

**Given** a folder is loaded whose listed files (already narrowed to image types per AC-17 — a folder of only PNG files, for instance, loads an empty list rather than reaching preselection at all), taken together, either (a) match none of the three preselection rules (e.g. TIFF/TIF files that are neither date-prefixed nor 4-digit numbers), (b) match more than one preselection rule at once (e.g. a 4-digit-named TIFF alongside a JPEG), or (c) match the ORIGINAL/SMALL extension-and-shape rule but have no date-bearing ancestor folder to draw a date from
**When** the folder finishes loading
**Then** the system leaves no pattern preselected and shows the Desktop user that a pattern must be chosen manually, rather than guessing

### AC-07 (US-07) — domain invariant

**Given** the selected pattern would produce the same new filename for two or more files in the loaded folder
**When** the Desktop user views the preview
**Then** the system marks the colliding rows and disables the Apply button until the collision no longer exists (by switching pattern or folder), naming which files collide

### AC-08 (US-07) — happy path

**Given** a folder is loaded, a pattern is selected, and the preview shows no collisions
**When** the Desktop user clicks Apply
**Then** the system renames every listed file to its previewed new name and refreshes the table to reflect the renamed folder

### AC-09 (US-03) — happy path

**Given** a folder is loaded and a pattern is selected
**When** the Desktop user looks at the middle of the screen
**Then** the system shows one table with a row per file, a "Name" column with the current filename and a "New name" column with the previewed new name side by side in that row, so each row is a direct old-vs-new comparison

### AC-10 (US-06) — happy path

**Given** a folder is loaded
**When** the Desktop user looks at the table
**Then** each row shows that file's name, new name, extension, and size (human-readable, e.g. `12.3 KB`, `1.4 MB`) as separate columns, with extension and size appearing once per row (not duplicated)

### AC-11 (US-02) — happy path

**Given** the Desktop user has the app open with no folder loaded
**When** the Desktop user clicks the existing Select Folder button and picks a folder in the dialog
**Then** the system loads that folder's files exactly as it would from a drag-and-drop import (AC-01)

### AC-12 (US-07) — authorization

**Given** the OS denies write permission on at least one file in the batch when Apply runs
**When** the rename is in progress
**Then** the system rolls back any files it already renamed back to their original names, reports the batch as failed, and tells the Desktop user why — it never leaves the folder partially renamed; if restoring a file's original name during rollback also fails, the system still reports the batch as failed and additionally names which specific files could not be restored

### AC-14 (US-07) — domain invariant
<!-- added-by-fix: 2026-07-04 -->

**Given** Apply just completed successfully
**When** the table refreshes to reflect the renamed files
**Then** the system keeps the previously-selected pattern unchanged and keeps the Apply button disabled until the Desktop user picks a different pattern or loads a different folder

### AC-13 (US-01) — happy path

**Given** a folder is already loaded (with or without a pattern selected, with or without Apply having run)
**When** the Desktop user drags in or picks a different folder
**Then** the system replaces the loaded folder and its preview with the newly imported folder, exactly as if it were the first import (AC-01/AC-11), discarding any unapplied pattern selection with no confirmation prompt

### AC-15 (US-03) — domain invariant
<!-- added-by-fix: 2026-07-04 -->

**Given** a folder is loaded with more files than fit in 15 rows
**When** the Desktop user looks at the table
**Then** the system caps the visible table area at 15 rows and makes it scrollable, so the rest of the app layout stays fixed and only the file list scrolls

### AC-16 (US-02) — happy path
<!-- added-by-fix: 2026-07-04 -->

**Given** a folder is loaded
**When** the Desktop user looks at the folder row
**Then** the system shows a green Refresh button and a red Clear button between the Select Folder button and the folder path — Refresh re-reads the current folder's contents into the table without changing the loaded folder, and Clear discards the loaded folder (clearing the selection in both the renderer and the main process) and returns the app to its no-folder-loaded state; neither button appears when no folder is loaded

### AC-17 (US-06) — domain invariant
<!-- added-by-fix: 2026-07-05 -->

**Given** a folder is loaded
**When** the system reads its contents
**Then** the file list includes only entries whose extension is `.tiff`, `.tif`, `.jpg`, or `.jpeg` (case-insensitive), excluding any entry that is a directory or whose name starts with `.` — these never reach sorting, display, or pattern preselection

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Folder load + preview render | ≤ 300 ms for a folder of up to 2,000 files | manual timing during dev on a representative folder |
| Preview recompute on pattern switch | ≤ 150 ms | manual timing during dev |
| Preview/Apply consistency | 100% — the previewed new name is always exactly what gets written on Apply | preview and Apply share the same pattern-computation code path (no separate implementations) |
| Mid-batch rename safety | 0 mid-flight naming collisions when permutations/swaps are renamed (old → temp → new, never old → new directly) | existing two-phase-rename test coverage in `src/main` |

## 6.1 Security / privacy

- **Data classification:** internal — filenames and folder paths stay on the Desktop user's own machine; nothing is transmitted anywhere.
- **Personal data touched:** none beyond whatever the Desktop user's own filenames happen to contain (e.g. a scanned document's original name); this feature does not add any new field, storage, or transmission of that data.
- **AuthZ/AuthN impact:** none — no accounts or permission model exist in this app; the only real boundary is the OS's own filesystem permissions on the selected folder.
- **Abuse cases:**
  - dropped item is not a folder, or is multiple items: rejected with a plain-language message (AC-02), current folder unchanged.
  - drag-and-drop resolves to a path outside what the user actually selected (e.g. a symlink): the existing main-process path-validation invariant (`src/main/lib/safePath.ts`) is reused unchanged — the renderer never gets to trust its own idea of the path.
  - two files would collide on the same new name: blocked before Apply is enabled (AC-07), not discovered mid-rename.
  - the OS denies write permission on some files in the folder: the whole batch rolls back and fails with a named reason (AC-12) — never a silent partial rename.
- **Security review:** N/A — no new authorization boundary, no new PII, and drag-and-drop reuses the existing main-process path-validation invariant rather than introducing a new filesystem entry point. (`design` should confirm the concrete drag-and-drop path-resolution mechanism still routes through that same validation.)

## 7. Metrics / KPIs

- **Preselection accuracy** — baseline: 0% (feature doesn't exist yet), target: the system's preselected pattern matches the pattern the Desktop user actually applies in ≥80% of sessions, measured informally over the first 30 days of use.
- **Time from folder-drop to Apply** — baseline: not measured today (no drag-and-drop path exists), target: median ≤20 seconds once the folder matches a known convention, measured informally over the first 30 days of use.
- **Mis-renamed batches** — baseline: unknown (self-reported today, no tracking), target: 0 self-reported incidents of an unintended batch rename within the first 30 days of use.

## 8. Open questions

- [x] Should the "no pattern matched" case (AC-06) offer a sensible last-resort default (e.g. always fall back to SORT) instead of leaving nothing selected? **Resolved during `sdd:design layout`:** no fallback — the Desktop user must choose manually, confirmed as stated in the spec's own default.
- [x] Should drag-and-drop accept a folder dropped anywhere on the window, or only onto the specific two-list area described in the TODO? **Resolved during `sdd:design layout`:** only the two-list area (matches the TODO's literal wording "drag a folder... to the middle section"), confirmed as stated in the spec's own default. **Reopened and reversed (`_fixes/2026-07-04-drop-zone-not-visible.md`):** the two-list-only zone gave users nothing visible to aim a drag at; widened to the whole app window.
