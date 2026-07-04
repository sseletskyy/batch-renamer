import { describe, expect, it } from 'vitest'
import { validateRenameOperations } from './renamePlanValidation'

describe('validateRenameOperations', () => {
  it('throws when given no operations', () => {
    expect(() => validateRenameOperations([], ['a.txt'])).toThrow()
  })

  it('throws when an operation references a file not in the folder', () => {
    expect(() =>
      validateRenameOperations([{ oldName: 'missing.txt', newName: 'x.txt' }], ['a.txt'])
    ).toThrow()
  })

  it('throws when two operations target the same new name', () => {
    expect(() =>
      validateRenameOperations(
        [
          { oldName: 'a.txt', newName: 'c.txt' },
          { oldName: 'b.txt', newName: 'c.txt' }
        ],
        ['a.txt', 'b.txt']
      )
    ).toThrow()
  })

  it('throws when a renamed file collides with an untouched file', () => {
    expect(() =>
      validateRenameOperations([{ oldName: 'a.txt', newName: 'b.txt' }], ['a.txt', 'b.txt'])
    ).toThrow()
  })

  it('allows a valid, collision-free batch', () => {
    expect(() =>
      validateRenameOperations(
        [
          { oldName: 'a.txt', newName: 'a1.txt' },
          { oldName: 'b.txt', newName: 'b1.txt' }
        ],
        ['a.txt', 'b.txt']
      )
    ).not.toThrow()
  })

  it('allows a permutation swap (a<->b) without false collision', () => {
    expect(() =>
      validateRenameOperations(
        [
          { oldName: 'a.txt', newName: 'b.txt' },
          { oldName: 'b.txt', newName: 'a.txt' }
        ],
        ['a.txt', 'b.txt']
      )
    ).not.toThrow()
  })
})
