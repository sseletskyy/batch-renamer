import { describe, expect, it } from 'vitest'
import { join, sep } from 'path'
import { findAncestorDate } from './ancestorDate'

describe('findAncestorDate', () => {
  it('matches a YYYY-MM-DD folder name', () => {
    expect(findAncestorDate(join(sep, 'scans', '2026-01-02'))).toBe('2026-01-02')
  })

  it('matches a YYYY_MM_DD folder name', () => {
    expect(findAncestorDate(join(sep, 'scans', '2026_01_02'))).toBe('2026_01_02')
  })

  it('is shape-only — an invalid calendar date still matches', () => {
    expect(findAncestorDate(join(sep, 'scans', '2026-13-45'))).toBe('2026-13-45')
  })

  it('walks up through non-matching ancestors to find a date-shaped one', () => {
    expect(findAncestorDate(join(sep, 'scans', '2026-01-02', 'batch', 'sub'))).toBe('2026-01-02')
  })

  it('returns null when no ancestor up to the filesystem root matches', () => {
    expect(findAncestorDate(join(sep, 'scans', 'batch', 'sub'))).toBeNull()
  })

  it('does not match mixed separators', () => {
    expect(findAncestorDate(join(sep, '2026-01_02'))).toBeNull()
  })
})
