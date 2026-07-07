import { describe, expect, it } from 'vitest'
import { formatFileSize } from './formatFileSize'

describe('formatFileSize', () => {
  it('shows bytes under 1 KB as-is', () => {
    expect(formatFileSize(500)).toBe('500 B')
  })

  it('formats kilobytes to one decimal place', () => {
    expect(formatFileSize(12595)).toBe('12.3 KB')
  })

  it('formats megabytes to one decimal place', () => {
    expect(formatFileSize(1468006)).toBe('1.4 MB')
  })
})
