export interface RenamePlanItem {
  index: number
  oldName: string
  newName: string
  changed: boolean
}

export interface RenamePlanResult {
  items: RenamePlanItem[]
  duplicateNames: string[]
  hasDuplicates: boolean
  hasInvalidNames: boolean
}

export function splitExtension(fileName: string): { base: string; ext: string } {
  const idx = fileName.lastIndexOf('.')
  if (idx <= 0) return { base: fileName, ext: '' } // dotfiles (e.g. ".gitignore") have no ext
  return { base: fileName.slice(0, idx), ext: fileName.slice(idx) }
}

// Case-insensitive by default: Windows/macOS default filesystems are case-insensitive,
// so "a.txt" and "A.txt" are a real collision there even though they're distinct byte strings.
export function detectDuplicates(newNames: string[]): string[] {
  const counts = new Map<string, number>()
  for (const name of newNames) {
    const key = name.toLowerCase()
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()].filter(([, c]) => c > 1).map(([name]) => name)
}

export function buildRenamePlan(fileNames: string[], newNames: string[]): RenamePlanResult {
  const items: RenamePlanItem[] = fileNames.map((oldName, index) => {
    const newName = newNames[index]
    return { index, oldName, newName, changed: newName !== oldName }
  })

  // Only names that actually change need to be collision-checked against each other.
  const duplicateNames = detectDuplicates(items.filter((i) => i.changed).map((i) => i.newName))
  const hasInvalidNames = items.some(({ newName }) => splitExtension(newName).base.trim() === '')

  return { items, duplicateNames, hasDuplicates: duplicateNames.length > 0, hasInvalidNames }
}
