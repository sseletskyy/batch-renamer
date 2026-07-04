import { describe, expect, it } from 'vitest'
import { mkdtemp, writeFile, rm, realpath } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { resolveFolderPath } from './folderPath'

describe('resolveFolderPath', () => {
  it('resolves a real directory to its realpath', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'batch-renamer-'))
    try {
      await expect(resolveFolderPath(dir)).resolves.toBe(await realpath(dir))
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('rejects a path that is a file, not a directory', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'batch-renamer-'))
    const file = join(dir, 'a.txt')
    await writeFile(file, 'x')
    try {
      await expect(resolveFolderPath(file)).rejects.toThrow(/not a directory/i)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('rejects a path that does not exist', async () => {
    await expect(resolveFolderPath('/no/such/path/at/all')).rejects.toThrow()
  })
})
