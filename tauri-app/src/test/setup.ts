import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import type { BatchRenamerApi } from '@shared/ipc'

// Components import `api` from '../lib/api' (an invoke()-based Tauri wrapper),
// not a window global - mock the module itself so it works without a real
// Tauri backend behind it.
vi.mock('../lib/api', () => ({
  api: {
    selectFolder: vi.fn(),
    selectFolderFromPath: vi.fn(),
    listFiles: vi.fn(),
    renameFiles: vi.fn(),
    clearFolder: vi.fn(),
    onFolderOpened: vi.fn()
  } satisfies BatchRenamerApi
}))

beforeEach(async () => {
  const { api } = await import('../lib/api')
  vi.mocked(api.selectFolder).mockReset().mockResolvedValue(null)
  vi.mocked(api.selectFolderFromPath).mockReset().mockResolvedValue({ folder: null })
  vi.mocked(api.listFiles).mockReset().mockResolvedValue({ files: [], folderDate: null })
  vi.mocked(api.renameFiles).mockReset().mockResolvedValue({ ok: true, outcomes: [] })
  vi.mocked(api.clearFolder).mockReset().mockResolvedValue(undefined)
  vi.mocked(api.onFolderOpened).mockReset().mockReturnValue(() => {})
})

afterEach(() => {
  cleanup()
})
