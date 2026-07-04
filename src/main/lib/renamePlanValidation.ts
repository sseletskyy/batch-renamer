import type { RenameOperation } from '@shared/ipc'

export function validateRenameOperations(
  operations: RenameOperation[],
  existingNames: string[]
): void {
  if (operations.length === 0) throw new Error('No rename operations supplied')

  const existing = new Set(existingNames)
  const finalNameCounts = new Map<string, number>()

  for (const op of operations) {
    if (!existing.has(op.oldName))
      throw new Error(`File not found in selected folder: "${op.oldName}"`)
    const key = op.newName.toLowerCase()
    finalNameCounts.set(key, (finalNameCounts.get(key) ?? 0) + 1)
  }

  // Guard against colliding with a file that is staying put (not part of this batch).
  const renamedOld = new Set(operations.map((o) => o.oldName.toLowerCase()))
  for (const name of existing) {
    const key = name.toLowerCase()
    if (!renamedOld.has(key) && finalNameCounts.has(key)) {
      finalNameCounts.set(key, (finalNameCounts.get(key) ?? 0) + 1)
    }
  }

  const duplicates = [...finalNameCounts.entries()].filter(([, n]) => n > 1).map(([n]) => n)
  if (duplicates.length > 0)
    throw new Error(`Duplicate target filenames detected: ${duplicates.join(', ')}`)
}
