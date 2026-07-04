---
status: current
mode: current            # current (brownfield scan) | greenfield-bootstrap (target foundation)
updated_at: "2026-07-04"
reflects_commit: "565b677"
# machine-readable keys — filled by survey from the explorer's findings; "" = unknown, NEVER guessed.
# implement's command-detection cascade reads test_cmd/lint_cmd right after the settings override.
language: "typescript 5.9.3"
build_cmd: "pnpm build"
test_cmd: "pnpm test"
lint_cmd: "pnpm lint"
migration_tool: ""
frontend: "react 19.2 + tailwindcss 4.3"
---

# Architecture map — batch-renamer

> The **current** architecture (what exists today), produced by `survey` and read by
> specify / design / data-model / implement. Refresh with `survey` when the repo drifts past
> `reflects_commit`. This is generated; a hand-maintained `docs/architecture.md`, if present, is
> authoritative and reconciled below — not replaced.

## Stack

- Language / runtime: TypeScript 5.9.3, Node.js 22+ (`README.md`, `package.json`)
- Frameworks: Electron 39.2 (main/preload/renderer split), React 19.2, Tailwind CSS 4.3, Vite 7.2 via `electron-vite` 5.0
- Build / test / lint:
  - Build: `pnpm build` → `npm run typecheck && npm run test && electron-vite build` (`package.json:11`)
  - Test: `pnpm test` → `vitest run` (`package.json:20`); watch/UI variants also present
  - Lint: `pnpm lint` → `eslint --cache .` (`package.json:8`)
  - Typecheck is split by TS project reference: `tsconfig.node.json` (main/preload) and `tsconfig.web.json` (renderer/shared), both extending `@electron-toolkit/tsconfig` (`tsconfig.json:1-4`)

## C4 — system as it is

```mermaid
C4Container
    title Current containers — batch-renamer
    Person(user, "Desktop user", "Selects a folder and defines rename rules")
    Container(renderer, "Renderer", "React 19 + Tailwind (Vite)", "UI: folder picker, rule form, rename preview")
    Container(preload, "Preload bridge", "Electron contextBridge", "Sole typed API surface exposed to the renderer (window.api)")
    Container(main, "Main process", "Electron + Node fs/promises", "Owns filesystem access, dialogs, validation, IPC handlers")
    ContainerDb(fs, "Local filesystem", "OS filesystem", "The folder the user selected; files being renamed")
    Rel(user, renderer, "Interacts via UI")
    Rel(renderer, preload, "Calls window.api.*")
    Rel(preload, main, "IPC invoke: dialog:selectFolder, fs:listFiles, fs:renameFiles")
    Rel(main, fs, "readdir / stat / rename")
```

## Module inventory

| Module | Path | Layers | Wired at | Responsibility |
|---|---|---|---|---|
| main | `src/main` | app (`index.ts`) + lib (pure logic) | `src/main/index.ts:64-144` (ipcMain.handle registrations) | Owns real filesystem access; registers IPC handlers; thin — delegates validation/path logic to `src/main/lib` |
| preload | `src/preload` | bridge only | `src/preload/index.ts` (contextBridge), typed by `src/preload/index.d.ts` | Sole main↔renderer bridge; contextIsolation+sandbox on, nodeIntegration off (`src/main/index.ts:26-29`) |
| renderer | `src/renderer/src` | features/<name>/{components,hooks,lib} | `src/renderer/src/main.tsx` → `App.tsx` → `features/rename/RenameView.tsx` | React UI; talks to OS only through `window.api` |
| shared | `src/shared` | types only | `src/shared/ipc.ts` | The IPC contract (`FileEntry`, `RenameOperation`, `RenameOutcome`, `BatchRenamerApi`) imported by all three processes via `@shared/*` |

## Conventions (cited — the rules a new feature must match)

- **Module wiring / registration:** IPC handlers registered inline in `app.whenReady()` via `ipcMain.handle(channel, fn)` — `src/main/index.ts:64-144`
- **Error handling:** main-process handlers catch and return `{ ok: false, outcomes: [...] }` rather than throwing across the IPC boundary — `src/main/index.ts:101-107, 128-141`
- **IDs:** none domain-wide; `randomUUID()` used only for scratch temp filenames during rename — `src/main/index.ts:113`
- **Persistence / DB access:** none — app is stateless; the "datastore" is the user's local filesystem, accessed via Node's `fs/promises` (`readdir`, `stat`, `rename`) — `src/main/index.ts:3, 71-86, 88-144`
- **Migrations:** N/A — no schema/database
- **Tests:** Vitest, co-located `*.test.ts`/`*.test.tsx` next to source; jsdom + `@testing-library/react` for renderer, plain Node for main-process lib; scoped via `vitest.config.ts:14-18` (`include`: `src/renderer/src/**`, `src/main/**`, `src/shared/**`)
- **Inter-module communication:** Electron IPC (`ipcMain.handle` / `contextBridge` / `ipcRenderer.invoke`); channel names (`dialog:selectFolder`, `fs:listFiles`, `fs:renameFiles`) are literal strings repeated at each call site, not centralized constants — `src/main/index.ts:64,71,89` mirrored in `src/preload/index.ts:7-9`; payload/response shapes are typed via `BatchRenamerApi` in `src/shared/ipc.ts:23-27`
- **Rule engine extensibility:** `RenameRule` is a discriminated union (`find-replace` / case-transform / sequential-number today) dispatched through a single `applyRule` switch — `src/renderer/src/features/rename/lib/renameRules.ts:25,111-120`; the README documents the extension recipe (`README.md:58-70`)
- **UI / styling:** Tailwind utility classes inline, no component library — `src/renderer/src/features/rename/RenameView.tsx:32-43` (detail in §Frontend / UI foundation below)

## Datastores

| Store | Engine | Accessed via | Notes |
|---|---|---|---|
| Local filesystem (user-selected folder) | OS filesystem | `fs/promises` (`readdir`, `stat`, `rename`) in `src/main/index.ts` | Not a database — no schema, no migrations; folder path lives only in main-process module state (`selectedFolder`, `src/main/index.ts:14`), never sent to the renderer |

## Frontend / UI foundation

- **Component library / design system:** none — no in-repo `shared/ui/` and no 3rd-party kit; components are feature-local under `src/renderer/src/features/rename/components/`
- **Design tokens:** none beyond Tailwind defaults; `tailwind.config.js:1-4` only sets `content` globs, no theme customization
- **Styling approach:** Tailwind CSS v4 via `@tailwindcss/postcss`, utility classes written inline in JSX — e.g. `src/renderer/src/features/rename/RenameView.tsx:32`
- **Shared primitives:** none yet — `FolderPicker`, `FileListTable`, `RuleForm`, `PreviewTable`, `ApplyButton` are all specific to the `rename` feature (`src/renderer/src/features/rename/components/`)
- **State / data-fetching:** no external state library or server-cache; local `useState` in `RenameView.tsx` + a `useMemo`-derived plan in `useRenamePlan.ts` (`src/renderer/src/features/rename/hooks/useRenamePlan.ts:13-30`)
- **Closest UI precedent:** a new screen looks like `RenameView.tsx` — a single top-level view composing feature-local components, wired to one custom hook (`src/renderer/src/features/rename/RenameView.tsx:10-44`)

## Where things live / closest precedents

- A new renderer feature → `src/renderer/src/features/<name>/{components,hooks,lib}`, modelled on `features/rename` (`src/renderer/src/features/rename/RenameView.tsx:1-44`). Pure logic goes in `lib/`, framework-agnostic and Vitest-tested with zero DOM/Electron dependency (e.g. `renameRules.ts`); local state glue goes in `hooks/` (e.g. `useRenamePlan.ts`); presentational components go in `components/`.
- A new IPC operation → add the type to `src/shared/ipc.ts`, add the handler in `src/main/index.ts` (validate untrusted input server-side, never trust renderer-side checks), expose it through `src/preload/index.ts` + `index.d.ts`.
- A new screen / UI component → composed from plain Tailwind utility classes (no design system to extend yet), modelled on `RenameView.tsx:31-44`.

## Constraints & known tech-debt

- No shared UI component library / design tokens exist yet — the first feature to need a second screen should decide whether to extract common primitives (`FolderPicker`-style pickers, tables, buttons) into a shared location, or continue duplicating per-feature. New work should not silently invent a second styling convention.
- Security invariants are load-bearing, not just README color (`README.md` "Security notes"): the renderer must never receive or hold a folder path (main-process-owned via `dialog:selectFolder` only); every filename crossing the IPC boundary must be re-validated main-side (`src/main/lib/safePath.ts`, `src/main/lib/renamePlanValidation.ts`) — renderer preview checks are UX only. Any new IPC operation touching the filesystem must repeat this validate-in-main pattern.
- Renames are two-phase (old → temp → new, `src/main/index.ts:109-142`) specifically to avoid mid-flight collisions on permutations/swaps; a future feature that mutates files must preserve or deliberately revisit this invariant rather than assume single-pass rename is safe.
- Single feature (`rename`) exists today — the module-inventory/precedent guide above is necessarily thin; expect it to need re-survey once a second feature lands.

## Reconciliation with the authored architecture doc

No authored `docs/architecture.md`, `ARCHITECTURE.md`, root `CLAUDE.md`, or ADR folder exists. `README.md` documents the folder structure, IPC/security conventions, and "adding a new rename rule type" recipe in prose; this map is consistent with it and adds the C4 view, module inventory, and machine-readable command keys the README doesn't carry. This map is the current reference.
