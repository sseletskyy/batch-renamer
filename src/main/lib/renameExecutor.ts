import { randomUUID } from 'crypto'
import type { RenameOperation, RenameFilesResult } from '@shared/ipc'

export interface RenameExecutorDeps {
  rename: (oldPath: string, newPath: string) => Promise<void>
  resolvePath: (name: string) => string
}

// Two-phase rename (old -> temp -> new) so permutations/swaps never collide
// mid-flight; the OS gives us no cross-file rename transaction.
export async function executeRenamePlan(
  operations: RenameOperation[],
  { rename, resolvePath }: RenameExecutorDeps
): Promise<RenameFilesResult> {
  const withTemp = operations.map((op) => ({
    ...op,
    tempName: `.batch-renamer-tmp-${randomUUID()}`
  }))
  const completedTemp: typeof withTemp = []
  const completedFinal: typeof withTemp = []

  try {
    for (const op of withTemp) {
      await rename(resolvePath(op.oldName), resolvePath(op.tempName))
      completedTemp.push(op)
    }
    const outcomes: RenameFilesResult['outcomes'] = []
    for (const op of withTemp) {
      await rename(resolvePath(op.tempName), resolvePath(op.newName))
      completedFinal.push(op)
      outcomes.push({ oldName: op.oldName, newName: op.newName, success: true })
    }
    return { ok: true, outcomes }
  } catch (error) {
    // Best-effort rollback - not a true filesystem transaction.
    const stillTemp = completedTemp.filter((op) => !completedFinal.includes(op))
    const unrestorableFiles: string[] = []
    for (const op of stillTemp) {
      try {
        await rename(resolvePath(op.tempName), resolvePath(op.oldName))
      } catch {
        unrestorableFiles.push(op.oldName)
      }
    }
    const message = error instanceof Error ? error.message : 'Rename failed'
    const finalSet = new Set(completedFinal.map((op) => op.oldName))
    return {
      ok: false,
      outcomes: operations.map((op) =>
        finalSet.has(op.oldName)
          ? { oldName: op.oldName, newName: op.newName, success: true }
          : { ...op, success: false, error: message }
      ),
      ...(unrestorableFiles.length > 0 ? { unrestorableFiles } : {})
    }
  }
}
