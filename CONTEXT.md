---
status: Living
updated_at: "2026-07-04"
---

# Domain Context — batch-renamer

## Glossary

- Desktop user — the single actor of this app: the person running the Electron app locally to rename files in a folder they select. NOT a multi-tenant "account" — there is no login, no server, no other user role.
- Pattern — a named rule (SORT, ORIGINAL, or SMALL) that maps a file's position in the sorted list, or its parent folder's date, to its new filename. NOT a find/replace rule (the old per-character substitution rule this feature replaces).
- Preselection — the system's automatic choice of which pattern is active when a folder is loaded, based on the file extensions and existing filenames it contains. NOT the user's manual pattern choice, which always overrides it.
