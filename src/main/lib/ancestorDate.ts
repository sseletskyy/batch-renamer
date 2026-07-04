import { dirname, basename } from 'path'

const DATE_SHAPE = /^\d{4}(-\d{2}-\d{2}|_\d{2}_\d{2})$/

export function findAncestorDate(startDir: string): string | null {
  let dir = startDir
  for (;;) {
    const name = basename(dir)
    if (DATE_SHAPE.test(name)) return name
    const parent = dirname(dir)
    if (parent === dir) return null
    dir = parent
  }
}
