# Handoff: batch-renamer → Tauri migration plan

## Session context

Repo: `/Users/x86/projects/agenticengineering-it-com/batch-renamer` (branch `feature/layout`, clean).
This is an Electron + React/TS desktop app (electron-vite) for batch-renaming image files via
user-defined patterns, with a Finder Services-menu (Automator Quick Action) integration.

User asked what benefits a Rust rewrite would bring, macOS-only. Answer given: a full native
(Swift) rewrite isn't worth it since the app's logic is thin (string/path manipulation, not
compute-heavy) — the pragmatic move is **Tauri** (Rust backend, keep the existing React
renderer). User said "yes" to sketching that migration.

An Explore subagent inventoried the full Electron main/preload/renderer surface. Findings and
the resulting migration plan were written to the plan-mode plan file (this session was running
in plan mode):

**Plan file: `/Users/x86/.claude/plans/what-would-be-the-snappy-steele.md`**

That file is the authoritative scope document — IPC-channel → Tauri-command mapping table,
list of Rust modules to port (`safe_path.rs`, `rename_executor.rs`, `ancestor_date.rs`,
`folder_path.rs`, `argv.rs`, `rename_plan_validation.rs`, `natural_sort.rs`,
`should_list_file.rs`), config/build replacements (`electron.vite.config.ts` →
`tauri.conf.json`, `electron-builder.yml` → Tauri bundle config), test-migration notes
(renderer tests survive with a mock swap, main-process `.test.ts` files become Rust
`#[cfg(test)]` specs), a 7-step suggested sequencing, and a verification section. Read that
file in full before doing anything else — do not re-derive it.

## What happened at the end of this session

- Plan mode was active. I wrote the plan to the plan file above and called `ExitPlanMode` to
  request approval.
- **The user rejected the `ExitPlanMode` call** (did not approve exiting plan mode yet).
- Immediately after, the user invoked `/handoff` with arguments: **"save the plan to a file in
  this repo."**

## Task for the next session

Take the plan currently sitting in `/Users/x86/.claude/plans/what-would-be-the-snappy-steele.md`
and save it as a file inside the batch-renamer repo (not the global Claude plans directory).
Reasonable target: something like `docs/tauri-migration-plan.md` — check `docs/` first for the
repo's existing doc conventions (there's already a `CONTEXT.md` and a `docs/` folder with prior
review/task notes per recent commit history, e.g. `docs: record layout review + T10-T13
followup tasks`) and match its structure/naming style rather than inventing a new one.

Open question to resolve with the user if unclear: whether they want the plan committed as a
design doc for future reference, or whether they're about to start implementing it and want a
tracked planning artifact alongside the code. Don't assume — the rejected `ExitPlanMode` call
suggests they are not ready to start implementation yet, just want the scope written down
in-repo first.

## Suggested skills for next session

- None of the SDD pipeline skills are needed unless the user wants to formalize this as a
  tracked feature (`sdd:specify` / `sdd:design` would be overkill for what is currently just a
  scoping sketch the user asked for informally).
- If, after saving the plan doc, the user decides to actually start the migration, the
  `codebase-design` skill may be useful when scaffolding the new `src-tauri/` Rust module
  boundaries (the plan's Rust module list maps closely to deep-module design questions).
- No coding has started — `code-review` / `verify` skills are not yet relevant.
