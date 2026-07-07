import { describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import type { FileEntry } from '@shared/ipc'
import { useRenamePlan } from './useRenamePlan'

const file = (name: string): FileEntry => ({ name, isDirectory: false, size: 100, extension: '' })

describe('useRenamePlan', () => {
  it('preselects a single matching pattern and computes its preview (AC-05)', () => {
    const files = [file('0105.tiff'), file('0106.tiff')]
    const { result } = renderHook(() => useRenamePlan(files, '2026-01-02'))
    expect(result.current.pattern).toBe('ORIGINAL')
    expect(result.current.plan.items.map((i) => i.newName)).toEqual([
      '2026-01-02_001.tiff',
      '2026-01-02_002.tiff'
    ])
    expect(result.current.patternBlocked).toBe(false)
  })

  it('preselects nothing when no rule matches (AC-06a)', () => {
    const files = [file('a.png'), file('b.png')]
    const { result } = renderHook(() => useRenamePlan(files, null))
    expect(result.current.pattern).toBeNull()
  })

  it('preselects nothing when more than one rule matches at once (AC-06b)', () => {
    const files = [file('0105.tiff'), file('photo.jpg')]
    const { result } = renderHook(() => useRenamePlan(files, '2026-01-02'))
    expect(result.current.pattern).toBeNull()
  })

  it('blocks ORIGINAL/SMALL and leaves an identity preview when no ancestor date exists (AC-04)', () => {
    const files = [file('a.jpg'), file('b.jpg')]
    const { result } = renderHook(() => useRenamePlan(files, null))

    act(() => {
      result.current.setPattern('SMALL')
    })

    expect(result.current.patternBlocked).toBe(true)
    expect(result.current.plan.items.map((i) => i.newName)).toEqual(['a.jpg', 'b.jpg'])
  })

  it('resets to a fresh preselection when a new folder loads (AC-13)', () => {
    const { result, rerender } = renderHook(
      ({ files }: { files: FileEntry[] }) => useRenamePlan(files, '2026-01-02'),
      { initialProps: { files: [file('0105.tiff')] } }
    )
    expect(result.current.pattern).toBe('ORIGINAL')

    rerender({ files: [file('photo.jpg')] })
    expect(result.current.pattern).toBe('SMALL')
  })

  it('keeps the applied pattern (and a disabled-Apply preview) when files refresh post-Apply (AC-14)', () => {
    const { result, rerender } = renderHook(
      ({ files, justApplied }: { files: FileEntry[]; justApplied: boolean }) =>
        useRenamePlan(files, '2026-01-02', justApplied),
      { initialProps: { files: [file('0105.tiff'), file('0106.tiff')], justApplied: false } }
    )
    expect(result.current.pattern).toBe('ORIGINAL')

    // Renamed files happen to also match SORT's preselection rule (date-prefixed TIFF) -
    // without the fix this flips the pattern out from under the user right after Apply.
    const renamed = [file('2026-01-02_001.tiff'), file('2026-01-02_002.tiff')]
    rerender({ files: renamed, justApplied: true })

    expect(result.current.pattern).toBe('ORIGINAL')
    expect(result.current.plan.items.every((i) => !i.changed)).toBe(true)
  })
})
