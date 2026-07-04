import { useMemo, useState } from 'react'
import type { FileEntry } from '@shared/ipc'
import { buildRenamePlan } from '../lib/renameRules'
import type { RenamePlanResult } from '../lib/renameRules'
import { computeNewNames, preselectPattern } from '../lib/patterns'
import type { Pattern } from '../lib/patterns'

export interface UseRenamePlanResult {
  pattern: Pattern | null
  setPattern: (pattern: Pattern | null) => void
  plan: RenamePlanResult
  // ORIGINAL/SMALL picked with no date-bearing ancestor folder (AC-04) - preview is
  // left as an identity plan and Apply must stay disabled.
  patternBlocked: boolean
}

export function useRenamePlan(
  files: FileEntry[],
  folderDate: string | null,
  justApplied = false
): UseRenamePlanResult {
  const [pattern, setPattern] = useState<Pattern | null>(() => preselectPattern(files, folderDate))
  // Tracks the last `files` reference we've reacted to, so a new folder's contents
  // (a new array, including the very first load and AC-13's folder switch) resets
  // the pattern to the fresh preselection, discarding any prior manual pick - without
  // an extra render pass through useEffect (see react.dev "adjusting state on props change").
  const [lastFiles, setLastFiles] = useState(files)

  if (files !== lastFiles) {
    setLastFiles(files)
    // A post-Apply refresh (AC-14) reuses this same "files changed" path as a real
    // folder switch (AC-13) - the renamed files can coincidentally match a different
    // preselection rule (e.g. now date-prefixed, matching SORT), which would silently
    // swap the pattern and re-enable Apply. justApplied keeps the just-used pattern so
    // the preview recomputes idempotently and Apply naturally stays disabled instead.
    if (!justApplied) {
      setPattern(preselectPattern(files, folderDate))
    }
  }

  const fileNames = useMemo(() => files.filter((f) => !f.isDirectory).map((f) => f.name), [files])

  const patternBlocked = pattern !== null && pattern !== 'SORT' && folderDate === null

  const plan: RenamePlanResult = useMemo(() => {
    if (!pattern || patternBlocked) return buildRenamePlan(fileNames, fileNames)
    return buildRenamePlan(fileNames, computeNewNames(pattern, fileNames, folderDate))
  }, [fileNames, pattern, folderDate, patternBlocked])

  return { pattern, setPattern, plan, patternBlocked }
}
