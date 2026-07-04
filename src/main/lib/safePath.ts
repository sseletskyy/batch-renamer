import { resolve, sep, basename } from 'path'

export function assertSafeFileName(name: string): void {
  if (!name || name.trim().length === 0) throw new Error('Filename cannot be empty')
  if (name === '.' || name === '..') throw new Error(`Invalid filename: "${name}"`)
  if (name.includes('/') || name.includes('\\') || name.includes('\0')) {
    throw new Error(`Filename must not contain path separators: "${name}"`)
  }
  if (basename(name) !== name) throw new Error(`Invalid filename: "${name}"`)
}

export function resolveWithinRoot(rootDir: string, name: string): string {
  assertSafeFileName(name)
  const rootResolved = resolve(rootDir)
  const target = resolve(rootResolved, name)
  if (target !== rootResolved && !target.startsWith(rootResolved + sep)) {
    throw new Error(`Resolved path escapes the selected folder: "${name}"`)
  }
  return target
}
