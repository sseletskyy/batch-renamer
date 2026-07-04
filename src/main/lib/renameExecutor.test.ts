import { describe, expect, it } from 'vitest'
import { executeRenamePlan } from './renameExecutor'
import type { RenameOperation } from '@shared/ipc'

const resolvePath = (name: string): string => `/root/${name}`

describe('executeRenamePlan', () => {
  it('renames old -> temp -> new for every operation on success', async () => {
    const calls: [string, string][] = []
    const operations: RenameOperation[] = [
      { oldName: 'a.txt', newName: 'b.txt' },
      { oldName: 'b.txt', newName: 'a.txt' }
    ]
    const result = await executeRenamePlan(operations, {
      resolvePath,
      rename: async (oldPath, newPath) => {
        calls.push([oldPath, newPath])
      }
    })
    expect(result.ok).toBe(true)
    expect(result.outcomes).toEqual([
      { oldName: 'a.txt', newName: 'b.txt', success: true },
      { oldName: 'b.txt', newName: 'a.txt', success: true }
    ])
    // old -> temp -> new for both files, never old -> new directly (no mid-flight collision).
    expect(calls).toHaveLength(4)
  })

  it('rolls back completed renames and reports failure when a later rename fails', async () => {
    const operations: RenameOperation[] = [
      { oldName: 'a.txt', newName: 'b.txt' },
      { oldName: 'b.txt', newName: 'a.txt' }
    ]
    // Calls happen in order: phase1(op0), phase1(op1), phase2(op0) [fails],
    // rollback(op0), rollback(op1).
    let callIndex = 0
    const result = await executeRenamePlan(operations, {
      resolvePath,
      rename: async () => {
        if (callIndex++ === 2) throw new Error('disk full')
      }
    })
    expect(result.ok).toBe(false)
    expect(result.outcomes.every((o) => !o.success)).toBe(true)
    expect(result.unrestorableFiles).toBeUndefined()
  })

  it('reports an already-renamed file as success and only rolls back the still-temp ones', async () => {
    const operations: RenameOperation[] = [
      { oldName: 'a.txt', newName: 'b.txt' },
      { oldName: 'b.txt', newName: 'a.txt' }
    ]
    // Calls happen in order: phase1(op0), phase1(op1),
    // phase2(op0) [succeeds - op0 is now at newName], phase2(op1) [fails],
    // rollback(op1 temp->old).
    let callIndex = 0
    const result = await executeRenamePlan(operations, {
      resolvePath,
      rename: async () => {
        if (callIndex++ === 3) throw new Error('disk full')
      }
    })
    expect(result.ok).toBe(false)
    expect(result.outcomes).toEqual([
      { oldName: 'a.txt', newName: 'b.txt', success: true },
      { oldName: 'b.txt', newName: 'a.txt', success: false, error: 'disk full' }
    ])
    expect(result.unrestorableFiles).toBeUndefined()
  })

  it('names the files that could not be restored when rollback itself fails', async () => {
    const operations: RenameOperation[] = [
      { oldName: 'a.txt', newName: 'b.txt' },
      { oldName: 'b.txt', newName: 'a.txt' }
    ]
    // Same call order as above; this time the rollback restore for op0 also fails.
    let callIndex = 0
    const result = await executeRenamePlan(operations, {
      resolvePath,
      rename: async () => {
        const i = callIndex++
        if (i === 2) throw new Error('disk full')
        if (i === 3) throw new Error('cannot restore a.txt either')
      }
    })
    expect(result.ok).toBe(false)
    expect(result.unrestorableFiles).toEqual(['a.txt'])
  })
})
