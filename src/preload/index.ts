import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { BatchRenamerApi, RenameOperation } from '@shared/ipc'

// Custom APIs for renderer
const api: BatchRenamerApi = {
  selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
  selectFolderFromPath: (candidatePath: string) =>
    ipcRenderer.invoke('dialog:selectFolderFromPath', candidatePath),
  listFiles: () => ipcRenderer.invoke('fs:listFiles'),
  renameFiles: (operations: RenameOperation[]) => ipcRenderer.invoke('fs:renameFiles', operations),
  clearFolder: () => ipcRenderer.invoke('dialog:clearFolder'),
  onFolderOpened: (callback: (path: string) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, path: string): void => callback(path)
    ipcRenderer.on('folder:opened', listener)
    return () => ipcRenderer.removeListener('folder:opened', listener)
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
