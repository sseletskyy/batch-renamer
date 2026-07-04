# API contract — layout

**N/A — no external interface.**

`target_surfaces: [desktop-app]` (sad.md frontmatter) is the feature's only declared surface, and a
UI surface consumes a backend contract rather than authoring one — there is no `[backend-service]`
surface here to project. The Main↔Preload↔Renderer IPC (`dialog:selectFolderFromPath`,
`fs:listFiles`, `fs:renameFiles`) is internal to the single `desktop-app` C4 container, not a
separately-owned service boundary, and its shape is already fixed by repo convention
(`docs/architecture-map.md` §Conventions: inline handlers, `{ ok: false, outcomes: [...] }` error
envelope, literal channel-name strings) — nothing new to derive into `contracts/openapi.yaml`.

No `openapi.yaml`, `cli.md`, `public-api.md`, or `events.md` produced. Proceeding straight to
`/sdd:tasks layout`.
