import { describe, expect, it } from 'vitest'
import { buildRenamePlan, detectDuplicates, splitExtension } from './renameRules'

describe('splitExtension', () => {
  it('splits base and extension', () => {
    expect(splitExtension('report.PDF')).toEqual({ base: 'report', ext: '.PDF' })
  })

  it('treats a dotfile as having no extension', () => {
    expect(splitExtension('.gitignore')).toEqual({ base: '.gitignore', ext: '' })
  })
})

describe('buildRenamePlan', () => {
  it('pairs old names with precomputed new names in order', () => {
    const result = buildRenamePlan(['a.txt', 'b.txt'], ['0020.txt', '0040.txt'])
    expect(result.items).toEqual([
      { index: 0, oldName: 'a.txt', newName: '0020.txt', changed: true },
      { index: 1, oldName: 'b.txt', newName: '0040.txt', changed: true }
    ])
  })

  it('marks a row unchanged when the new name equals the old name', () => {
    const result = buildRenamePlan(['a.txt'], ['a.txt'])
    expect(result.items[0].changed).toBe(false)
  })

  it('flags collisions only among names that actually changed', () => {
    const result = buildRenamePlan(['a.txt', 'b.txt'], ['c.txt', 'c.txt'])
    expect(result.hasDuplicates).toBe(true)
    expect(result.duplicateNames).toContain('c.txt')
  })
})

describe('duplicate detection', () => {
  it('is case-insensitive by default', () => {
    expect(detectDuplicates(['a.txt', 'A.txt'])).toEqual(['a.txt'])
  })
})
