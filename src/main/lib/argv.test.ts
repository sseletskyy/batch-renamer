import { describe, expect, it } from 'vitest'
import { folderPathFromArgv } from './argv'

describe('folderPathFromArgv', () => {
  it('finds the folder path among flags and the exe path', () => {
    expect(folderPathFromArgv(['/path/to/exe', '--flag', '/Users/x/Scans'], '/path/to/exe')).toBe(
      '/Users/x/Scans'
    )
  })

  it('returns null when only flags and the exe path are present', () => {
    expect(folderPathFromArgv(['/path/to/exe', '--flag'], '/path/to/exe')).toBeNull()
  })

  it('returns null for an empty argv', () => {
    expect(folderPathFromArgv([], '/path/to/exe')).toBeNull()
  })
})
