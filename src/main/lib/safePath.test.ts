import { describe, expect, it } from 'vitest'
import { assertSafeFileName, resolveWithinRoot } from './safePath'

describe('assertSafeFileName', () => {
  it('rejects names containing path separators or traversal', () => {
    expect(() => assertSafeFileName('../etc/passwd')).toThrow()
    expect(() => assertSafeFileName('sub/dir.txt')).toThrow()
    expect(() => assertSafeFileName('..')).toThrow()
    expect(() => assertSafeFileName('')).toThrow()
  })

  it('accepts a plain filename', () => {
    expect(() => assertSafeFileName('report.pdf')).not.toThrow()
  })
})

describe('resolveWithinRoot', () => {
  it('resolves a safe name to a path inside the root', () => {
    expect(
      resolveWithinRoot('/Users/me/Documents', 'a.txt').startsWith('/Users/me/Documents')
    ).toBe(true)
  })

  it('throws when the name attempts to escape the root', () => {
    expect(() => resolveWithinRoot('/Users/me/Documents', '..')).toThrow()
  })
})
