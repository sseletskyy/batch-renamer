# Epic — layout

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **ADRs:** [adr/](../adr/)

## Goal

Replace the free-form find/replace rule with the three named SORT/ORIGINAL/SMALL patterns, add drag-and-drop folder import, and reshape the screen into a dual current-vs-preview list with automatic preselection — per spec.md §2 Goals.

## Scope

- **In:** main-process ancestor-date resolution + dropped-path validation (ADR-0001, ADR-0002), the renderer pattern engine, the `useRenamePlan` rewrite, `PatternBar`, dual-list columns/collision UI, drag-and-drop, and the AC-12 rollback-reporting fix.
- **Out:** nested-folder recursion, a custom find/replace/regex rule, undo/rollback of an already-applied batch, manual per-file preview editing (spec.md §3 Non-goals).

## Task map

```mermaid
flowchart LR
    T1[T1 ancestorDate domain] --> T3[T3 main IPC ports]
    T2[T2 patterns domain] --> T5[T5 useRenamePlan app]
    T3 --> T5
    T4[T4 rollback fix ports]
    T5 --> T6[T6 PatternBar ui]
    T6 --> T7[T7 dual-list columns ui]
    T3 --> T8[T8 drag-and-drop ui]
    T7 --> T8
    T5 --> T9[T9 integration tests]
    T7 --> T9
```

## Tasks

See [tracker.md](./tracker.md) for status. Machine contract: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | Ancestor date-shape walk-up matcher | domain | — | Vitest covers both date formats + no-match |
| T2 | SORT/ORIGINAL/SMALL pattern computation + preselection | domain | — | Vitest covers naming + preselection outcomes |
| T3 | Extend `fs:listFiles` with `folderDate`, add `dialog:selectFolderFromPath` | ports | T1 | validated main-process handlers, shared types compile |
| T4 | Fix mid-batch rollback to report unrestorable files | ports | — | Vitest proves named-file reporting on restore failure |
| T5 | Rewrite `useRenamePlan` off Pattern + folderDate | app | T2, T3 | preview and Apply share one computation path |
| T6 | Replace `RuleForm` with `PatternBar` | ui | T5 | old rule engine deleted, new bar wired in |
| T7 | Extension/size columns + collision marking | ui | T6 | dual lists show columns, Apply disabled on collision |
| T8 | Drag-and-drop folder import | ui | T3, T7 | single-folder drop loads folder, bad drops rejected |
| T9 | Integration coverage for preselection + collision UI | tests | T5, T7 | preselection outcomes and collision state covered |

## Risks / Hard rules

- Preview and Apply must share the same pattern-computation code path (spec §6 NFR row 3) — `useRenamePlan` (T5) is the single place both read from.
- Renames always go old → temp → new, never old → new directly (spec §6 NFR row 4) — T4 only fixes reporting, must not change the two-phase sequencing itself.
- The renderer must never be trusted with a raw filesystem path — every drag-and-drop path is re-validated main-side via `dialog:selectFolderFromPath` (ADR-0002) — T8 must not bypass T3's validation.
