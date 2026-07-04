import { ElectronAPI } from '@electron-toolkit/preload'
import type { BatchRenamerApi } from '@shared/ipc'

declare global {
  interface Window {
    electron: ElectronAPI
    api: BatchRenamerApi
  }
}
