---
status: Draft
owner: "Sergiy Seletskyy"
reviewers: ["Sergiy Seletskyy"]
updated_at: "2026-07-04"
feature_size: "S"
target_surfaces: ["desktop-app"]
---

# Software Architecture Document — layout

<!-- 12 Arc42 sections. C4 Context (L1) lives inline in §3. C4 Container (L2) lives inline in §5. -->
<!-- Numbers in §10 come VERBATIM from spec.md §6 NFR. -->

## 1. Introduction and goals

**Intent.** Replace Batch Renamer's free-form find/replace rule with three named, parameterless patterns (SORT, ORIGINAL, SMALL) the Desktop user picks directly, add drag-and-drop folder import alongside the existing picker, and reshape the screen into two side-by-side lists (current names vs. previewed new names) so the effect of a pattern is visible before an irreversible rename is committed. The system also preselects a pattern automatically from the folder's contents so the common case needs no manual choice.

**Top-3 quality goals (1-liners; full scenarios in §10):**

1. Rename correctness & safety — the previewed name is always exactly what gets written, and a mid-batch failure never leaves the folder partially renamed.
2. Responsiveness — folder load, initial preview, and pattern-switch recompute stay fast enough to feel instant on batches up to 2,000 files.
3. Preselection accuracy — the common case (a folder matching a known convention) needs zero manual pattern choice.

**Stakeholders.**

| Role | Interest | Sign-off owner? |
|---|---|---|
| Desktop user (CONTEXT.md) | Uses the app locally to batch-rename a folder's files | No |
| Tech Lead | SAD approval | Yes |

<!-- Decision overrides (¶4) — none; the spec's two §8 open questions were resolved directly with the user during this design pass (see spec.md §8) rather than overridden. -->

## 2. Constraints

**Technical.**
- TypeScript 5.9.3, Node.js 22+
- Electron 39.2 (main/preload/renderer split) — `webUtils.getPathForFile()` is available (added Electron 32+), needed for drag-and-drop path resolution
- React 19.2, Tailwind CSS 4.3, Vite 7.2 via `electron-vite` 5.0
- Architecture convention: `src/renderer/src/features/<name>/{components,hooks,lib}`, pure logic in `lib/` (Vitest, no DOM/Electron deps), glue in `hooks/`, presentation in `components/` — this feature follows the same shape (`docs/architecture-map.md` §Where things live)

**Organisational.**
- No deadline or effort budget stated in spec.md — solo/informal project, tracked as an S-size feature (`.size`)
- Single-developer team (Sergiy Seletskyy)

**Conventions.**
- `docs/architecture-map.md` §Conventions is canonical: IPC handlers registered inline in `app.whenReady()`; errors returned as `{ ok: false, outcomes: [...] }` rather than thrown across the IPC boundary; channel names are literal strings repeated at each call site; tests are co-located `*.test.ts(x)` via Vitest
- `randomUUID()` stays scoped to scratch temp filenames during rename only (`src/main/index.ts:113`) — this feature introduces no new ID strategy

**Regulatory / external.**
- N/A — internal data classification, no PII beyond the user's own filenames, no accounts/auth model exist in this app (spec §6.1)

## 3. Context and scope

Batch Renamer is a single-user Electron desktop app: the Desktop user selects (or drags in) a folder on their own machine, picks a rename pattern, previews the effect, and applies it — nothing leaves the local machine. This feature changes what happens *inside* that boundary (which pattern, how it's chosen, how the folder gets loaded) without adding any new external actor or system.

<!-- brownfield: docs/architecture-map.md is current (reflects_commit 565b677, no source drift since) — main/preload/renderer split, IPC-only inter-process access, two-phase rename, no shared UI library yet. -->

**External systems (in / out):**

| Actor or system | Type | Interaction |
|---|---|---|
| Desktop user | Person | Drags in or picks a folder, chooses a pattern, reviews the preview, clicks Apply |
| Local filesystem | System (external to the app process, internal to the user's machine) | The folder being renamed — read via `readdir`/`stat`, written via `rename`; never a network or third-party system |

**C4 Context (L1):**

```mermaid
C4Context
    title layout — System Context

    Person(user, "Desktop user", "Selects or drags in a folder, picks a pattern, applies a rename")
    System(app, "Batch Renamer", "Electron desktop app: pattern selection, dual-list preview, rename execution")
    SystemDb(fs, "Local filesystem", "The user's own machine; the folder being renamed and its ancestor folders")

    Rel(user, app, "Drags in or picks a folder; picks a pattern; clicks Apply", "Desktop UI")
    Rel(app, fs, "Reads folder contents and ancestor folder names; writes renamed files", "Node fs/promises")
```

The Context shows only the Desktop user talking to Batch Renamer, which depends on nothing but the local OS filesystem — there is no third-party service, no network call, no identity provider, matching the "internal, nothing transmitted" data classification in spec §6.1.

## 4. Solution strategy

**Top strategic choices (the seeds for ADRs):**

1. **Target surface: `desktop-app` (single).** This feature stays entirely inside the existing one-process Electron app (renderer + preload + main) — it introduces no new deployable, no web/mobile counterpart. Not ADR-worthy: there's no alternative surface being weighed, this is continuity of what already exists.
2. **UI architecture: unchanged (single-window, local component state, no router, no state library).** The existing app has no navigation and no shared app-wide state; this feature adds a second visual arrangement of the same one screen, not a second screen or route. Not ADR-worthy for the same reason as (1) — it's continuity, not a new pick.
3. **Ancestor-date resolution bundled into the folder-load response.** AC-04/AC-05 require walking upward from the loaded folder toward the filesystem root looking for a date-shaped folder name (`YYYY-MM-DD` / `YYYY_MM_DD`), to gate and feed the ORIGINAL/SMALL patterns. Only the main process can do this walk (the renderer has no filesystem access). Chosen: extend the existing `fs:listFiles` response with a `folderDate: string | null` field, computed fresh on every load — one round trip, always in sync with the file list, and covers AC-13's folder-switch case for free. → **ADR-0001**.
4. **A dropped folder's path is re-validated in the main process before being trusted.** Drag-and-drop resolves a path in the renderer (`webUtils.getPathForFile()`), but the app's one real trust boundary is that the renderer never gets to trust its own idea of a path for filesystem operations. Chosen: a new `dialog:selectFolderFromPath` IPC handler where main runs `stat` + `isDirectory()` + `realpath()` before adopting the path, mirroring the existing per-filename validation in `safePath.ts`. → **ADR-0002**.
5. **The pattern engine replaces, not extends, the old free-form rule engine.** `FindReplaceRule` / `CaseTransformRule` / `SequentialNumberRule` and `RuleForm.tsx` are retired (spec non-goals confirm free-form rules are out of scope); a new pure module computes the three named patterns (SORT / ORIGINAL / SMALL) plus preselection, and a new `PatternBar.tsx` (single-select) replaces `RuleForm.tsx`. Not ADR-worthy: reversible within a single module, and the spec already settled the product direction — this is an implementation consequence, not an open architectural fork.
6. **Preselection is a pure function of `(files, folderDate)`, computed renderer-side right after folder load, with no persisted state.** Mirrors the existing `useRenamePlan` / `buildRenamePlan` shape (pure, `useMemo`-derived); no manual override is ever remembered across folder loads (AC-13 discards the prior selection with no confirmation). Not ADR-worthy: same computation shape the app already uses.

Tactical decisions in §5–§10 trace to these six; ADR-0001 and ADR-0002 are recorded under `adr/`.

## 5. Building block view

The feature stays inside the existing layered convention: pure computation in `lib/` (Vitest-tested, no Electron/DOM dependency), glue in `hooks/`, presentation in `components/`, with the main process owning all real filesystem access and validating everything the renderer proposes.

**Internal decomposition (new / changed files only):**

```
src/renderer/src/features/rename/
├── components/
│   ├── FolderPicker.tsx        (unchanged)
│   ├── FileListTable.tsx       (extended: + extension column; reused as the left "current names" list)
│   ├── PreviewTable.tsx        (extended: + extension/size columns; the right "new names" list)
│   ├── PatternBar.tsx          (new — single-select SORT/ORIGINAL/SMALL bar; replaces RuleForm.tsx)
│   └── ApplyButton.tsx         (unchanged)
├── hooks/
│   └── useRenamePlan.ts        (rewritten: drives off the selected Pattern + folderDate instead of find/replace text)
└── lib/
    ├── patterns.ts             (new — SORT/ORIGINAL/SMALL computation + preselection, pure + Vitest-tested)
    └── renameRules.ts          (kept: buildRenamePlan/detectDuplicates/splitExtension stay the shared collision-detection engine; FindReplaceRule/CaseTransformRule/SequentialNumberRule + applyRule removed)

src/main/
├── index.ts                    (fs:listFiles gains folderDate; new dialog:selectFolderFromPath handler)
└── lib/
    └── ancestorDate.ts         (new — pure walk-up + date-shape matcher, Vitest-tested like safePath.ts)

src/shared/ipc.ts               (listFiles' response gains folderDate; BatchRenamerApi gains selectFolderFromPath)
```

`RuleForm.tsx` and its find-replace/case-transform/sequential-number types are deleted, not deprecated in place (§11 accepted debt).

**C4 Container (L2):** one container boundary for the `desktop-app` surface — the same four containers as today, with responsibilities extended for this feature.

```mermaid
C4Container
    title layout — Containers

    Person(user, "Desktop user", "Drags in or picks a folder, picks a pattern, applies")

    Container_Boundary(app, "Batch Renamer (desktop-app)") {
        Container(renderer, "Renderer", "React 19 + Tailwind (Vite)", "Pattern bar, dual-list preview, drag-and-drop target, Apply")
        Container(preload, "Preload bridge", "Electron contextBridge", "Sole typed API surface exposed to the renderer (window.api)")
        Container(main, "Main process", "Electron + Node fs/promises", "Owns filesystem access, dialogs, folder + path validation, ancestor-date walk, IPC handlers")
    }

    SystemDb(fs, "Local filesystem", "OS filesystem", "The loaded folder, its ancestor folders, and the files being renamed")

    Rel(user, renderer, "Drags in a folder, picks a pattern, clicks Apply")
    Rel(renderer, preload, "Calls window.api.*")
    Rel(preload, main, "IPC invoke: dialog:selectFolder, dialog:selectFolderFromPath, fs:listFiles, fs:renameFiles")
    Rel(main, fs, "readdir / stat / rename / realpath / ancestor walk-up")
```

The Renderer now also owns the drag-and-drop target and the pattern bar; the Main process gained two responsibilities — validating a renderer-proposed drop path before trusting it, and walking a folder's ancestors for a date. Both new IPC operations (`dialog:selectFolderFromPath`, the extended `fs:listFiles`) still cross only the Preload bridge, unchanged from today's shape.

## 6. Runtime view

**Critical flow 1: import folder → preselect → preview → apply**

```mermaid
sequenceDiagram
    actor User
    participant Renderer
    participant Preload as "Preload bridge"
    participant Main as "Main process"
    participant FS as "Local filesystem"

    User->>Renderer: drags a folder onto the two-list area
    Renderer->>Renderer: resolve the dropped item's path (webUtils)
    Renderer->>Preload: selectFolderFromPath(candidatePath)
    Preload->>Main: IPC invoke dialog:selectFolderFromPath
    Main->>FS: stat, isDirectory, realpath(candidatePath)
    alt not a single real directory
        Main-->>Renderer: rejected, reason
        Renderer-->>User: only a single folder can be dropped
    else valid folder
        Main->>FS: readdir and stat each entry
        Main->>FS: walk ancestors for a date-shaped folder name
        Main-->>Renderer: files plus folderDate
        Renderer->>Renderer: preselect a pattern from files and folderDate
        alt exactly one preselection rule matches
            Renderer-->>User: shows the preselected pattern, current and previewed new names side by side
        else no rule matches, or more than one matches
            Renderer-->>User: shows no pattern preselected, a manual choice is required
        end
        opt Desktop user picks a pattern manually
            User->>Renderer: selects SORT, ORIGINAL, or SMALL
            alt ORIGINAL or SMALL picked with no date-bearing ancestor folder
                Renderer-->>User: blocks the pattern, names the two accepted date formats
            else pattern usable
                Renderer-->>User: recomputes the previewed new names
            end
        end
        User->>Renderer: clicks Apply
        alt a collision exists
            Renderer-->>User: Apply stays disabled, colliding files named
        else no collision
            Renderer->>Preload: renameFiles(operations)
            Preload->>Main: IPC invoke fs:renameFiles
            Main->>FS: two-phase rename, old to temp to new
            Main-->>Renderer: success outcomes
            Renderer-->>User: both lists refresh
        end
    end
```

**Critical flow 2: Apply fails mid-batch (AC-12 rollback)**

```mermaid
sequenceDiagram
    actor User
    participant Renderer
    participant Main as "Main process"
    participant FS as "Local filesystem"

    User->>Renderer: clicks Apply
    Renderer->>Main: fs:renameFiles(operations)
    Main->>FS: rename old to temp, per file
    Main->>FS: rename temp to new, per file
    FS-->>Main: OS denies write permission on one file
    Main->>FS: rename completed temps back to their original names
    alt a restore also fails
        Main-->>Renderer: batch failed, names the files that could not be restored
    else all restores succeed
        Main-->>Renderer: batch failed, folder unchanged
    end
    Renderer-->>User: shows the failure reason, nothing left partially renamed
```

Flow 1 covers AC-01/02/03/04/05/06/07/08/09/13, with dedicated `alt`/`opt` branches for the preselection outcome (AC-05/06) and for a manual pattern pick that AC-04 blocks; flow 2 covers AC-12 (the mid-batch rollback is materially different runtime behaviour, not a branch of the happy path). AC-10 (extension/size columns) and AC-11 (picker fallback) are structural/UI, not separate runtime flows — AC-11 reuses flow 1 from the `dialog:selectFolder` step onward (unchanged from today).

**Use-case → flow coverage:** US-01→flow 1 (drag path) + AC-11 note (picker path, reused); US-02→AC-11 note; US-03→flow 1 preview step; US-04→flow 1 manual-pick `opt`; US-05→flow 1 preselection `alt`; US-06→AC-10 note (structural, not runtime); US-07→flow 1 Apply/collision branch + flow 2 (rollback). No user story is left without a flow.

## 7. Deployment view

<!-- N/A: reuses the existing Electron app bundle (electron-builder, mac/win/linux targets already configured) — no new process, no new infra, no deployment topology change. -->

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Logging | None formalized; console-level only, unchanged by this feature | `docs/architecture-map.md` |
| Authentication | N/A — no accounts or permission model in this app | spec §6.1 |
| Error handling | Main-process IPC handlers return `{ ok: false, outcomes: [...] }` rather than throwing; validation failures surface as plain-language messages to the Desktop user (AC-02, AC-04, AC-07, AC-12) | `src/main/index.ts` convention |
| ID strategy | `randomUUID()` scoped to scratch temp rename filenames only; patterns carry no persisted IDs | `src/main/index.ts:113` |
| Internationalisation | N/A — single language (English UI) | — |
| Observability | None — no telemetry or tracing; the spec's KPIs (§7) are measured informally by the Desktop user, nothing is transmitted (spec §6.1) | spec §6.1, §7 |
| Events | N/A — no pub/sub or event bus in this app | — |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | Bundle ancestor-date resolution into the folder-load response | Accepted | §4 |
| 0002 | Validate a dropped folder path in the main process before adopting it | Accepted | §4 |

ADR files live under `docs/features/layout/adr/NNNN-<title>.md`.

## 10. Quality requirements

**QG-1. Responsiveness — folder load**
- **When:** the Desktop user loads a folder of up to 2,000 files (via drop or the picker)
- **Then:** the file list and initial preview render in ≤ 300 ms
- **How verify:** manual timing during dev on a representative folder (spec §6 NFR row 1)

**QG-2. Responsiveness — pattern switch**
- **When:** the Desktop user switches the selected pattern
- **Then:** the right-hand preview recomputes in ≤ 150 ms
- **How verify:** manual timing during dev (spec §6 NFR row 2)

**QG-3. Rename correctness & safety**
- **When:** the Desktop user clicks Apply
- **Then:** (a) the written filenames are 100% identical to what the preview showed — preview and Apply share the same pattern-computation code path, no separate implementations; (b) if the OS denies write permission mid-batch, 0 mid-flight naming collisions occur because renames always go old → temp → new, never old → new directly
- **How verify:** (a) `patterns.ts`/`renameRules.ts` functions are the sole computation path for both preview and the operations sent to `fs:renameFiles` — no duplicate implementation; (b) existing two-phase-rename test coverage in `src/main` (spec §6 NFR rows 3–4)

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| Retiring `FindReplaceRule`/`CaseTransformRule`/`SequentialNumberRule` removes the app's only free-form rename extensibility point | Low | Spec non-goals allow a future 4th "custom" pattern to reintroduce this later; not built now | Sergiy Seletskyy |
| No shared UI component library exists yet (`docs/architecture-map.md` Constraints & known tech-debt); this feature adds a second list-table shape, increasing duplication pressure between `FileListTable`/`PreviewTable` | Low | Acceptable at S size; extract shared table primitives only if a third screen needs them | Sergiy Seletskyy |
| The ancestor date-folder walk has no explicit depth cap coded | Low | Bounded naturally by the real filesystem's depth (practically shallow on a local desktop machine); acceptable for a local single-user tool | Sergiy Seletskyy |

**Accepted debt (acceptable in v1, plan to fix later):**
- The old rule engine (`FindReplaceRule`/`CaseTransformRule`/`SequentialNumberRule`, `RuleForm.tsx`, and their tests) is deleted wholesale rather than deprecated in place — acceptable since the spec's non-goals confirm no current caller needs it; a future "custom pattern" (spec §3 non-goals) would be a new, deliberately-designed addition, not a resurrection of the deleted code.

## 12. Glossary

| Term | Meaning |
|---|---|
| Desktop user | The single actor of this app — runs it locally to rename files in a folder they select (CONTEXT.md) |
| Pattern | A named rule (SORT, ORIGINAL, or SMALL) mapping a file's position in the sorted list, or its ancestor folder's date, to its new filename — not a find/replace rule (CONTEXT.md) |
| Preselection | The system's automatic choice of active pattern when a folder loads, from its file extensions/names and ancestor date; always overridden by a manual pick (CONTEXT.md) |
| SORT | The pattern producing a plain incrementing counter (`0020`, `0040`, ...) as each file's base name, starting at 20 and stepping by 20 |
| ORIGINAL | The pattern combining the nearest date-bearing ancestor folder's date with a 4-digit incrementing counter; requires TIFF/TIF files |
| SMALL | The pattern with the same date+counter shape as ORIGINAL, gated on `.jpg`/`.jpeg` files instead of TIFF |
| Date-bearing ancestor folder | The loaded folder itself, or the nearest folder above it toward the filesystem root, whose name matches `YYYY-MM-DD` or `YYYY_MM_DD` |
| Two-phase rename | Renaming old → temp → new (never old → new directly) so permutations/swaps within one batch never collide mid-flight — an existing invariant, unchanged by this feature |

`SORT`/`ORIGINAL`/`SMALL`, "date-bearing ancestor folder", and "two-phase rename" are new domain terms not yet in `CONTEXT.md` — recommend `/sdd:glossary layout` after this stage.
