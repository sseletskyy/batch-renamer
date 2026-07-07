import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import type {
  BatchRenamerApi,
  ListFilesResult,
  RenameFilesResult,
  RenameOperation,
  SelectFolderFromPathResult
} from './ipc'

export const api: BatchRenamerApi = {
  selectFolder: () => invoke<string | null>('select_folder'),
  selectFolderFromPath: (candidatePath) =>
    invoke<SelectFolderFromPathResult>('select_folder_from_path', { candidatePath }),
  listFiles: () => invoke<ListFilesResult>('list_files'),
  renameFiles: (operations: RenameOperation[]) => invoke<RenameFilesResult>('rename_files', { operations }),
  clearFolder: () => invoke('clear_folder'),
  onFolderOpened: (callback) => {
    let unlisten: (() => void) | undefined
    let cancelled = false

    // Finder "Services" integration (Automator Quick Action) launches/relaunches
    // the app with the clicked folder's path. A relaunch arrives as a live
    // 'folder-opened' event (single-instance plugin); the initial launch is
    // pulled here instead, since the window is already up by the time this
    // effect runs - no did-finish-load-style race to guard against.
    invoke<string | null>('take_launch_folder').then((path) => {
      if (!cancelled && path) callback(path)
    })
    listen<string>('folder-opened', (event) => callback(event.payload)).then((fn) => {
      if (cancelled) fn()
      else unlisten = fn
    })

    return () => {
      cancelled = true
      unlisten?.()
    }
  }
}
