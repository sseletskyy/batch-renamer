import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import type { BatchRenamerApi } from '@shared/ipc'

// jsdom never runs the preload script, so window.api is normally undefined.
// Stub it so components can subscribe to it (e.g. onFolderOpened) without a
// real Electron main process behind it.
beforeEach(() => {
  window.api = {
    selectFolder: vi.fn().mockResolvedValue(null),
    selectFolderFromPath: vi.fn().mockResolvedValue({ folder: null }),
    listFiles: vi.fn().mockResolvedValue({ files: [], folderDate: null }),
    renameFiles: vi.fn().mockResolvedValue({ ok: true, outcomes: [] }),
    clearFolder: vi.fn().mockResolvedValue(undefined),
    onFolderOpened: vi.fn().mockReturnValue(() => {})
  } satisfies BatchRenamerApi
})

afterEach(() => {
  cleanup()
})
