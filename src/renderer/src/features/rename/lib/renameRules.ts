export type FindReplaceMode = 'literal' | 'regex'

export interface FindReplaceRule {
  type: 'find-replace'
  find: string
  replace: string
  mode: FindReplaceMode
  caseSensitive: boolean
}

export interface CaseTransformRule {
  type: 'case-transform'
  target: 'upper' | 'lower' | 'title' | 'camel' | 'kebab' | 'snake'
  scope: 'base' | 'full' // 'base' skips the extension, 'full' includes it
}

export interface SequentialNumberRule {
  type: 'sequential-number'
  start: number
  padding: number
  position: 'prefix' | 'suffix'
  separator: string
}

export type RenameRule = FindReplaceRule | CaseTransformRule | SequentialNumberRule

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

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function applyFindReplace(fileName: string, rule: FindReplaceRule): string {
  if (rule.find === '') return fileName
  const { base, ext } = splitExtension(fileName)
  const flags = rule.caseSensitive ? 'g' : 'gi'
  try {
    const pattern = new RegExp(rule.mode === 'literal' ? escapeRegExp(rule.find) : rule.find, flags)
    return base.replace(pattern, rule.replace) + ext
  } catch {
    return fileName // invalid user regex: no-op; caller surfaces this as a validation warning
  }
}

function toTitleCase(v: string): string {
  return v.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
}
function toCamelCase(v: string): string {
  return v
    .replace(/[_-]+(.)/g, (_, c: string) => c.toUpperCase())
    .replace(/^(.)/, (c) => c.toLowerCase())
}
function toKebabCase(v: string): string {
  return v
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .toLowerCase()
}
function toSnakeCase(v: string): string {
  return v
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[-\s]+/g, '_')
    .toLowerCase()
}

function applyCaseTransform(fileName: string, rule: CaseTransformRule): string {
  const { base, ext } = splitExtension(fileName)
  const target = rule.scope === 'full' ? fileName : base
  const map = {
    upper: (s: string) => s.toUpperCase(),
    lower: (s: string) => s.toLowerCase(),
    title: toTitleCase,
    camel: toCamelCase,
    kebab: toKebabCase,
    snake: toSnakeCase
  }
  const transformed = map[rule.target](target)
  return rule.scope === 'full' ? transformed : transformed + ext
}

function applySequentialNumber(
  fileName: string,
  rule: SequentialNumberRule,
  index: number
): string {
  const { base, ext } = splitExtension(fileName)
  const num = String(rule.start + index).padStart(rule.padding, '0')
  return rule.position === 'prefix'
    ? `${num}${rule.separator}${base}${ext}`
    : `${base}${rule.separator}${num}${ext}`
}

export function applyRule(fileName: string, rule: RenameRule, index: number): string {
  switch (rule.type) {
    case 'find-replace':
      return applyFindReplace(fileName, rule)
    case 'case-transform':
      return applyCaseTransform(fileName, rule)
    case 'sequential-number':
      return applySequentialNumber(fileName, rule, index)
  }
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

export function buildRenamePlan(fileNames: string[], rules: RenameRule[]): RenamePlanResult {
  const items: RenamePlanItem[] = fileNames.map((oldName, index) => {
    const newName = rules.reduce((name, rule) => applyRule(name, rule, index), oldName)
    return { index, oldName, newName, changed: newName !== oldName }
  })

  // Only names that actually change need to be collision-checked against each other.
  const duplicateNames = detectDuplicates(items.filter((i) => i.changed).map((i) => i.newName))
  const hasInvalidNames = items.some(({ newName }) => splitExtension(newName).base.trim() === '')

  return { items, duplicateNames, hasDuplicates: duplicateNames.length > 0, hasInvalidNames }
}
