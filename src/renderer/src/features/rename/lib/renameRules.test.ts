import { describe, expect, it } from 'vitest'
import { buildRenamePlan, detectDuplicates } from './renameRules'
import type { CaseTransformRule, FindReplaceRule, SequentialNumberRule } from './renameRules'

describe('find/replace', () => {
  it('replaces literal text in the base name, preserving extension', () => {
    const rule: FindReplaceRule = {
      type: 'find-replace',
      find: 'IMG',
      replace: 'Photo',
      mode: 'literal',
      caseSensitive: true
    }
    const result = buildRenamePlan(['IMG_001.jpg', 'IMG_002.jpg'], [rule])
    expect(result.items.map((i) => i.newName)).toEqual(['Photo_001.jpg', 'Photo_002.jpg'])
  })

  it('supports regex mode with capture groups', () => {
    const rule: FindReplaceRule = {
      type: 'find-replace',
      find: '(\\d+)',
      replace: 'no$1',
      mode: 'regex',
      caseSensitive: true
    }
    expect(buildRenamePlan(['track01.mp3'], [rule]).items[0].newName).toBe('trackno01.mp3')
  })

  it('leaves the name untouched when the regex is invalid', () => {
    const rule: FindReplaceRule = {
      type: 'find-replace',
      find: '(',
      replace: 'x',
      mode: 'regex',
      caseSensitive: true
    }
    expect(buildRenamePlan(['a.txt'], [rule]).items[0].newName).toBe('a.txt')
  })
})

describe('case transform', () => {
  it('lowercases the base name only, keeping extension untouched', () => {
    const rule: CaseTransformRule = { type: 'case-transform', target: 'lower', scope: 'base' }
    expect(buildRenamePlan(['REPORT.PDF'], [rule]).items[0].newName).toBe('report.PDF')
  })

  it('handles dotfiles with no extension', () => {
    const rule: CaseTransformRule = { type: 'case-transform', target: 'upper', scope: 'base' }
    expect(buildRenamePlan(['.gitignore'], [rule]).items[0].newName).toBe('.GITIGNORE')
  })
})

describe('sequential numbering', () => {
  it('appends a zero-padded sequence as a suffix', () => {
    const rule: SequentialNumberRule = {
      type: 'sequential-number',
      start: 1,
      padding: 3,
      position: 'suffix',
      separator: '-'
    }
    const result = buildRenamePlan(['a.txt', 'b.txt', 'c.txt'], [rule])
    expect(result.items.map((i) => i.newName)).toEqual(['a-001.txt', 'b-002.txt', 'c-003.txt'])
  })
})

describe('duplicate detection', () => {
  it('flags collisions when two different files resolve to the same new name', () => {
    const rule: FindReplaceRule = {
      type: 'find-replace',
      find: 'file-\\d+',
      replace: 'file',
      mode: 'regex',
      caseSensitive: true
    }
    const result = buildRenamePlan(['file-1.txt', 'file-2.txt'], [rule])
    expect(result.hasDuplicates).toBe(true)
    expect(result.duplicateNames).toContain('file.txt')
  })

  it('is case-insensitive by default', () => {
    expect(detectDuplicates(['a.txt', 'A.txt'])).toEqual(['a.txt'])
  })

  it('does not flag a name that stays identical to its own original', () => {
    const rule: FindReplaceRule = {
      type: 'find-replace',
      find: 'nonexistent',
      replace: 'x',
      mode: 'literal',
      caseSensitive: true
    }
    const result = buildRenamePlan(['a.txt', 'b.txt'], [rule])
    expect(result.hasDuplicates).toBe(false)
  })
})
