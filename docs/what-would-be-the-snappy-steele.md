# Migrate batch-renamer from Electron to Tauri (macOS-only)

## Context

batch-renamer is a small Electron + React/TS desktop app (electron-vite) for batch-renaming
image files via user-defined patterns, with a Finder Services-menu (Automator Quick Action)
integration for launching the app pointed at a folder. The user asked what a Rust rewrite
would buy them; since the app targets macOS only and its logic is thin (string/path
manipulation, not compute-heavy), a full Swift/native rewrite isn't worth discarding the
existing React UI for. The pragmatic move is **Tauri**: swap the Electron/Node main process
for a Rust backend, keep the React renderer almost untouched. This plan sketches exactly what
that swap touches, based on a full inventory of the current `src/main`, `src/preload`, and
`src/renderer` trees.

Goal of this plan is to scope the migration, not execute it yet — it's a sizeable, deliberate
change (new toolchain, Rust code for security-relevant logic) that the user should sign off on
before work starts.

## What stays untouched

Nearly all of `src/renderer/` has zero Electron/Node coupling and ports as-is:
`PatternBar`, `PreviewTable`, `FolderPicker`, `ApplyButton`, `useRenamePlan`,
`lib/patterns.ts`, `lib/renameRules.ts`, `lib/formatFileSize.ts`, and their tests.
Only `src/renderer/**/RenameView.tsx` calls into the native layer (6 call sites) and needs a
thin adapter change (see below).

## IPC surface → Tauri commands (1:1 rename, not redesign)

| Electron IPC channel | Tauri command | Rust responsibility |
|---|---|---|
| `dialog:selectFolder` | `select_folder` | native folder picker (`tauri-plugin-dialog`) |
| `dialog:selectFolderFromPath` | `select_folder_from_path` | validate/canonicalize path (`std::fs::canonicalize`) |
| `dialog:clearFolder` | `clear_folder` | reset in-memory app state |
| `fs:listFiles` | `list_files` | read dir, filter images, sort, stat, infer folder date |
| `fs:renameFiles` | `rename_files` | two-phase rename with rollback |
| `folder:opened` (push event) | Tauri `emit`/`listen` | single-instance + argv forwarding, deferred until frontend ready |

`src/shared/ipc.ts` (`BatchRenamerApi`) is the exact contract — treat it as the spec for the
Rust command signatures and for a new thin `src/renderer/lib/api.ts` wrapper around
`@tauri-apps/api/core.invoke()`, so `RenameView.tsx` only needs its import swapped, not rewritten.

## Rust modules to write (ports of `src/main/lib/*`)

- `safe_path.rs` — port of `safePath.ts` (path-traversal guard). Security-relevant: re-audit,
  don't just transliterate.
- `rename_executor.rs` — port of `renameExecutor.ts` (old→temp→new two-phase rename +
  rollback-on-failure). Same crash-safety guarantee must hold.
- `ancestor_date.rs`, `folder_path.rs`, `argv.rs`, `rename_plan_validation.rs`,
  `natural_sort.rs`, `should_list_file.rs` — straightforward ports, mostly pure logic already.
- Single-instance + launch-argv handling for the Finder Services-menu integration, via the
  official `tauri-plugin-single-instance` plugin — different callback shape than Electron's
  `second-instance` event, and the "wait until webview has loaded before emitting
  `folder:opened`" behavior needs re-implementing (e.g. emit once the frontend signals ready).

## Config/build replacements

- `electron.vite.config.ts` → plain Vite config for the renderer only, referenced from
  `tauri.conf.json`'s `build.beforeDevCommand`/`distDir`.
- `electron-builder.yml` → `tauri.conf.json` bundle config; keep only the macOS target (drop
  Win/Linux entries). `mac.extendInfo` folder-usage permission strings need to be re-declared
  in Tauri's `Info.plist`.
- Drop `electron`, `electron-builder`, `electron-vite`, `@electron-toolkit/*` from
  `package.json`; add `@tauri-apps/cli`, `@tauri-apps/api`, plus a new `src-tauri/` Rust crate
  (Cargo.toml, `tauri-plugin-dialog`, `tauri-plugin-single-instance`).

## Tests

- Renderer tests (component tests, `useRenamePlan`, `patterns`, `renameRules`,
  `formatFileSize`) survive intact — just re-mock the new `invoke()`-based API wrapper instead
  of `window.api` in `test/setup.ts`.
- Main-process tests (`renameExecutor`, `safePath`, `renamePlanValidation`, `ancestorDate`,
  `argv`, `naturalSort`, `shouldListFile`, `folderPath`) do **not** survive — they test TS
  functions that no longer exist. Each becomes a Rust `#[cfg(test)]` unit test alongside its
  ported module; treat the existing `.test.ts` files as the spec for what each Rust test must
  cover (same cases, same edge conditions — especially the rollback and path-traversal tests).

## Suggested sequencing (once approved)

1. Scaffold `src-tauri/` alongside the existing app (Tauri can coexist with electron-vite
   during the transition — don't delete Electron until the Rust side is verified).
2. Port pure-logic modules first (`natural_sort`, `should_list_file`, `ancestor_date`,
   `rename_plan_validation`) with their Rust unit tests — lowest risk, no I/O.
3. Port `safe_path` and `rename_executor` with unit tests — highest scrutiny (security +
   crash-safety), test rollback-on-partial-failure explicitly.
4. Wire up the 5 Tauri commands + `list_files`/`folder_path` stat logic.
5. Add single-instance + argv-forwarding + `folder:opened` emit, test the Finder Services-menu
   flow end-to-end manually (this is the one piece with no automated test today either).
6. Swap `window.api` for the `invoke()` wrapper in `RenameView.tsx`, re-point renderer test
   mocks, run the full vitest suite.
7. Replace `electron-builder.yml` packaging with `tauri.conf.json`, verify a signed/notarized
   (or at least locally-runnable) `.app` bundle, remove Electron deps.

## Verification

- `cargo test` for all ported Rust modules (mirror coverage of the removed `.test.ts` files).
- `npm run test` (vitest) for renderer, using the swapped API wrapper.
- Manual: build the `.app`, run it, test the full rename flow (pick folder → preview → apply →
  confirm files renamed) and the Finder Services-menu launch path, which has no automated
  coverage in either stack today.
