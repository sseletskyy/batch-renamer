# Tracker — layout

> Status of every task in the epic. `implement` updates `done` as it commits each task.
> States: `todo` · `in_progress` · `blocked` · `review` · `done`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status |
|---|---|---|---|---|---|---|
| T1 | Ancestor date-shape walk-up matcher | domain | Sergiy Seletskyy | S | — | done |
| T2 | SORT/ORIGINAL/SMALL pattern computation + preselection | domain | Sergiy Seletskyy | M | — | done |
| T3 | Extend `fs:listFiles` with `folderDate`, add `dialog:selectFolderFromPath` | ports | Sergiy Seletskyy | M | T1 | done |
| T4 | Fix mid-batch rollback to report unrestorable files | ports | Sergiy Seletskyy | S | — | done |
| T5 | Rewrite `useRenamePlan` off Pattern + folderDate | app | Sergiy Seletskyy | M | T2, T3 | done |
| T6 | Replace `RuleForm` with `PatternBar` | ui | Sergiy Seletskyy | M | T5 | done |
| T7 | Extension/size columns + collision marking | ui | Sergiy Seletskyy | M | T6 | done |
| T8 | Drag-and-drop folder import | ui | Sergiy Seletskyy | M | T3, T7 | done |
| T9 | Integration coverage for preselection + collision UI | tests | Sergiy Seletskyy | S | T5, T7 | done |
| T10 | Sort `fs:listFiles` output (natural, case-insensitive) | ports | Sergiy Seletskyy | XS | — | done |
| T11 | Fix rollback to correctly restore phase-2-completed files | ports | Sergiy Seletskyy | XS | — | done |
| T12 | Document Finder folder-click scope + test argv parsing | ports | Sergiy Seletskyy | XS | — | done |
| T13 | Add real drop-event tests for RenameView | tests | Sergiy Seletskyy | XS | — | done |

**Total:** 9 tasks, ~1.5 person-weeks (S-size feature), + 4 review-followup tasks (T10-T13).
