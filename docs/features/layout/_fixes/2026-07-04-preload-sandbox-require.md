---
slug: layout
date: 2026-07-04
triage: regression
acs: [AC-01, AC-11]
commit: d7e6982ce17d9221aaddd18e205fdb1fe3e74a66
recurrence_of: none
---

# Fix: Select Folder button and folder drag-and-drop both do nothing

## Symptom

Running the app via `bun run start`: clicking "Select Folder" does nothing (no
native dialog appears), and dragging a folder from Finder onto the two-list
area does nothing either. Expected: the folder picker to open (AC-11), and a
dropped folder to load into the left-hand list (AC-01). Affects every user,
every launch — not a one-off; reproduced fresh via `bun run start`.

## Root cause

`src/main/index.ts` creates the `BrowserWindow` with `sandbox: true`
(`contextIsolation`/`nodeIntegration: false` alongside it — a deliberate
security posture recorded in `docs/architecture-map.md`). A sandboxed
preload script is loaded through a restricted loader that can only
`require()` Electron/Node built-ins — it cannot resolve arbitrary
`node_modules` packages at runtime.

`electron.vite.config.ts` left electron-vite's default dependency
externalization on for the preload build, so `src/preload/index.ts`'s
`import { electronAPI } from '@electron-toolkit/preload'` was emitted as a
bare `require("@electron-toolkit/preload")` in `out/preload/index.js`
instead of being bundled inline. In the sandboxed loader that require throws
`Error: module not found: @electron-toolkit/preload`, so the whole preload
script fails before `contextBridge.exposeInMainWorld` ever runs. `window.api`
and `window.electron` stay `undefined`, so both the button handler
(`window.api.selectFolder`) and the drop handler
(`window.electron.webUtils`, `window.api.selectFolderFromPath`) throw
inside an `async` handler — an unhandled promise rejection visible only in
DevTools, never surfaced to the user. Same root cause, both symptoms.

No existing test caught this because the unit suite exercises the renderer
logic and main-process `fs`/validation logic in isolation (mocking
`window.api`) — none of it runs the actual electron-vite bundler with
`sandbox: true`, which is where the break lives.

## The pinning test

`src/main/electronViteConfig.test.ts` — unit level, reads
`electron.vite.config.ts` as text (importing it directly pulls in
`electron-vite` → `esbuild`, which breaks under this project's `jsdom` test
environment) and asserts the preload block disables dependency
externalization.

RED (before the fix, `electron.vite.config.ts` preload block missing
`build: { externalizeDeps: false }`):

```
+ Received:
"preload: {
    resolve: { alias: { '@shared': resolve('src/shared') } }
  },
  "
 ❯ src/main/electronViteConfig.test.ts:18:26
   expect(preloadBlock).toMatch(/externalizeDeps:\s*false/)
```

Manually confirmed end-to-end too: launched the real app, drove the
"Select Folder" button via the accessibility tree, and watched main-process
console output — before the fix, `dialog:selectFolder`'s `ipcMain.handle`
callback was never reached at all (renderer-side `window.api` was
`undefined`, throwing before the IPC call); after the fix, the native
"Open" folder-picker window appeared.

## Spec patch

None — spec was right; AC-01 and AC-11 re-verified against the fixed build
(folder picker opens per AC-11; drag-and-drop loads a folder per AC-01).

## Follow-ups

- `dialog.showOpenDialog(...)` in `src/main/index.ts` is called without a
  parent `BrowserWindow` — harmless today (single-window app) but worth
  passing the window explicitly if a second window is ever added, so the
  dialog is modal to the right one.
