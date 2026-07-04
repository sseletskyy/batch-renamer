import { useCallback, useMemo, useState } from 'react'
import type { FileEntry } from '@shared/ipc'
import { buildRenamePlan } from '../lib/renameRules'
import type { RenamePlanResult } from '../lib/renameRules'

export function useRenamePlan(files: FileEntry[]): {
  plan: RenamePlanResult
  setFindReplaceRule: (find: string, replace: string) => void
} {
  const [find, setFind] = useState('')
  const [replace, setReplace] = useState('')

  const plan: RenamePlanResult = useMemo(() => {
    const rules =
      find === ''
        ? []
        : [
            {
              type: 'find-replace' as const,
              find,
              replace,
              mode: 'literal' as const,
              caseSensitive: false
            }
          ]
    return buildRenamePlan(
      files.filter((f) => !f.isDirectory).map((f) => f.name),
      rules
    )
  }, [files, find, replace])

  const setFindReplaceRule = useCallback((nextFind: string, nextReplace: string) => {
    setFind(nextFind)
    setReplace(nextReplace)
  }, [])

  return { plan, setFindReplaceRule }
}
