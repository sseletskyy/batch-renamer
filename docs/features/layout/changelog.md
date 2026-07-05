# Changelog — layout

## layout — pattern-based batch rename with drag-and-drop import and side-by-side preview

**What:** The Desktop user can now drag a folder onto the app window (or use the existing Select Folder button) and rename its contents using one of three named patterns — SORT, ORIGINAL, SMALL — picked from a top bar instead of hand-authoring a find/replace rule. The system preselects the right pattern automatically from the folder's file extensions and existing filenames when the folder unambiguously matches one convention. The middle of the screen is one table showing current name, previewed new name, extension, and size per file (capped at 15 visible rows, scrollable), so the effect of a pattern is visible — and colliding new names are flagged — before the irreversible Apply.

**Why:** The prior free-form find/replace rule cost more typing than it saved for the user's actual recurring job (renaming batches of scanned/exported files into one of a few fixed conventions every time). See [spec](spec.md) §1/§2. Key decisions: [ADR-0001](adr/0001-bundle-ancestor-date-into-folder-load-response.md) (folder date bundled into the `listFiles` response rather than a second round trip) and [ADR-0002](adr/0002-validate-dropped-folder-path-in-main.md) (dropped-path validation stays in the main process, never trusted from the renderer).

**How to use:** Drag a folder anywhere onto the app window, or click Select Folder. If the folder's files unambiguously match SORT/ORIGINAL/SMALL's shape rules (and, for ORIGINAL/SMALL, a date-bearing ancestor folder exists), that pattern is preselected and the preview populates immediately; otherwise pick a pattern from the top bar. Click Apply once the preview shows no collisions.

**Operational notes:**
- Migration: none — no persisted schema, filenames/paths never leave the machine.
- Feature flag / config: none.
- Rollback: revert the PR; no data migration to undo. Mid-Apply OS-permission failures are rolled back live by the app itself (old→temp→new two-phase rename), reported per file.

**Acceptance criteria delivered:** AC-01 through AC-16 (§5) — drag-and-drop import with natural sort, drop-rejection messaging, pattern selection + preview, preselection (match/no-match/ambiguous), old-vs-new/extension/size table, Select Folder parity, Apply with two-phase rename and rollback-with-named-failures, scrollable 15-row cap, post-Apply pattern retention, folder-switch reset, Refresh/Clear buttons.
