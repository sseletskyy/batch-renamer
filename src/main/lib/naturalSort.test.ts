import { describe, expect, it } from 'vitest'
import { naturalSort } from './naturalSort'

describe('naturalSort', () => {
  it('sorts numeric suffixes numerically, not lexicographically', () => {
    expect(['file10', 'file2', 'file1'].sort(naturalSort)).toEqual(['file1', 'file2', 'file10'])
  })

  it('sorts case-insensitively', () => {
    expect(['banana', 'Apple', 'cherry'].sort(naturalSort)).toEqual(['Apple', 'banana', 'cherry'])
  })
})
