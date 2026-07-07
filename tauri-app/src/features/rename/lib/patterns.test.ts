import { describe, expect, it } from 'vitest'
import { computeNewNames, preselectPattern } from './patterns'

describe('SORT pattern', () => {
  it('starts at 0020 and steps by 20, zero-padded to 4 digits', () => {
    expect(computeNewNames('SORT', ['a.jpg', 'b.jpg', 'c.jpg'], null)).toEqual([
      '0020.jpg',
      '0040.jpg',
      '0060.jpg'
    ])
  })

  it('grows unpadded past 4 digits for large batches (file #2000 -> 40000)', () => {
    const names = Array.from({ length: 2000 }, (_, i) => `f${i}.jpg`)
    const result = computeNewNames('SORT', names, null)
    expect(result[1999]).toBe('40000.jpg')
  })

  it('preserves each file’s own extension, case-insensitively matched but unchanged', () => {
    expect(computeNewNames('SORT', ['a.TIFF', 'b.jpg'], null)).toEqual(['0020.TIFF', '0040.jpg'])
  })
})

describe('ORIGINAL pattern', () => {
  it('combines the ancestor date with a 3-digit counter starting at 1', () => {
    expect(computeNewNames('ORIGINAL', ['0105.tiff', '0106.tiff'], '2026-01-02')).toEqual([
      '2026-01-02_001.tiff',
      '2026-01-02_002.tiff'
    ])
  })
})

describe('SMALL pattern', () => {
  it('combines the ancestor date with "_s_" and a 3-digit counter starting at 1', () => {
    expect(computeNewNames('SMALL', ['a.jpg', 'b.jpeg'], '2026-01-02')).toEqual([
      '2026-01-02_s_001.jpg',
      '2026-01-02_s_002.jpeg'
    ])
  })
})

describe('preselection', () => {
  const file = (name: string): { name: string; isDirectory: boolean } => ({
    name,
    isDirectory: false
  })

  it('preselects SORT for date-prefixed TIFF/TIF names, case-insensitively', () => {
    expect(preselectPattern([file('2025-03-05.TIF')], null)).toBe('SORT')
  })

  it('preselects ORIGINAL for 4-digit TIFF names when a folder date exists', () => {
    expect(preselectPattern([file('0105.tiff')], '2026-01-02')).toBe('ORIGINAL')
  })

  it('preselects SMALL for jpg/jpeg names, case-insensitively, when a folder date exists', () => {
    expect(preselectPattern([file('photo.JPEG')], '2026-01-02')).toBe('SMALL')
  })

  it('AC-06(a): preselects nothing when no rule matches (PNGs)', () => {
    expect(preselectPattern([file('a.png')], null)).toBeNull()
  })

  it('AC-06(a): preselects nothing for shapeless TIFF names', () => {
    expect(preselectPattern([file('scan-final.tiff')], null)).toBeNull()
  })

  it('AC-06(b): preselects nothing when more than one rule matches at once', () => {
    expect(preselectPattern([file('0105.tiff'), file('photo.jpg')], '2026-01-02')).toBeNull()
  })

  it('AC-06(c): preselects nothing when the shape matches but no ancestor date exists', () => {
    expect(preselectPattern([file('0105.tiff')], null)).toBeNull()
    expect(preselectPattern([file('photo.jpg')], null)).toBeNull()
  })
})
