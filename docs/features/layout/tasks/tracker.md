# Tracker — layout

> Status of every task in the epic. `implement` updates `done` as it commits each task.
> States: `todo` · `in_progress` · `blocked` · `review` · `done`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status |
|---|---|---|---|---|---|---|
| T1 | Ancestor date-shape walk-up matcher | domain | Sergiy Seletskyy | S | — | todo |
| T2 | SORT/ORIGINAL/SMALL pattern computation + preselection | domain | Sergiy Seletskyy | M | — | todo |
| T3 | Extend `fs:listFiles` with `folderDate`, add `dialog:selectFolderFromPath` | ports | Sergiy Seletskyy | M | T1 | todo |
| T4 | Fix mid-batch rollback to report unrestorable files | ports | Sergiy Seletskyy | S | — | todo |
| T5 | Rewrite `useRenamePlan` off Pattern + folderDate | app | Sergiy Seletskyy | M | T2, T3 | todo |
| T6 | Replace `RuleForm` with `PatternBar` | ui | Sergiy Seletskyy | M | T5 | todo |
| T7 | Extension/size columns + collision marking | ui | Sergiy Seletskyy | M | T6 | todo |
| T8 | Drag-and-drop folder import | ui | Sergiy Seletskyy | M | T3, T7 | todo |
| T9 | Integration coverage for preselection + collision UI | tests | Sergiy Seletskyy | S | T5, T7 | todo |

**Total:** 9 tasks, ~1.5 person-weeks (S-size feature).
