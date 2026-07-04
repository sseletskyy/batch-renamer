# Batch Renamer

A desktop app for renaming many files at once via user-defined rules
(find/replace, sequential numbering, case transforms).

## Requirements

- Node.js 22+ LTS (verify with `node -v`; Node 20 reached end-of-life in
  April 2026).
- pnpm (verify with `pnpm -v`).

## Recommended IDE Setup

- [VSCode](https://code.visualstudio.com/) + [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) + [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

## Setup

```bash
pnpm install
pnpm dev          # starts the Electron app with Vite HMR on the renderer
pnpm typecheck
pnpm lint
pnpm test
pnpm format
```

### Build

```bash
# Unpacked local build (no installer), useful to sanity-check packaging:
pnpm build:unpack

# Platform installers:
pnpm build:win
pnpm build:mac
pnpm build:linux
```

## Folder structure

- `src/main` — Electron main process. Owns all real filesystem access
  (`fs/promises`, `path`, `dialog`). Kept thin: logic lives in `src/main/lib`,
  imported as plain functions so it's unit-testable without spinning up
  Electron.
- `src/preload` — the only bridge between main and renderer, via
  `contextBridge.exposeInMainWorld('api', ...)`. `contextIsolation` and
  `sandbox` are on and `nodeIntegration` is off — the renderer never touches
  Node directly.
- `src/renderer/src` — the React UI. Talks to the OS exclusively through
  `window.api` (typed by `src/preload/index.d.ts`).
  - `features/<name>/components` — presentational React components.
  - `features/<name>/hooks` — local state glue (no external state library).
  - `features/<name>/lib` — pure business logic, framework-agnostic, unit
    tested with Vitest with zero Electron/DOM dependency.
- `src/shared` — TypeScript types shared by main, preload and renderer (the
  IPC contract, `src/shared/ipc.ts`).

## Adding a new rename rule type

1. Add a new variant to the `RenameRule` union in
   `src/renderer/src/features/rename/lib/renameRules.ts`.
2. Implement a pure `applyXxx(fileName, rule, index)` function next to the
   existing ones, and wire it into the `applyRule` switch.
3. Add Vitest cases in `renameRules.test.ts` covering the new rule's behavior
   and any interaction with the extension-splitting logic.
4. Expose a control for it: either extend `RuleForm.tsx` or add a new
   component under `features/rename/components`, and thread its state through
   `useRenamePlan.ts`.
5. No main-process changes are needed unless the rule requires new
   filesystem information — the rule engine only ever sees filenames.

## Security notes

- The renderer never receives or supplies a folder path — the selected
  directory lives only in the main process (`src/main/index.ts`), set solely
  by the `dialog:selectFolder` handler.
- Every filename crossing the IPC boundary is re-validated in the main
  process (`src/main/lib/safePath.ts`, `src/main/lib/renamePlanValidation.ts`)
  to reject path separators, `..`, and duplicate rename targets — the
  renderer's own preview checks are UX only, never trusted for the actual
  filesystem mutation.
- Renames run in two phases (old → temp → new) so permutations/swaps never
  collide mid-flight.
