import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { readdir, stat, rename } from 'fs/promises'
import { randomUUID } from 'crypto'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import type {
  FileEntry,
  ListFilesResult,
  RenameOperation,
  RenameFilesResult,
  SelectFolderFromPathResult
} from '@shared/ipc'
import { resolveWithinRoot } from './lib/safePath'
import { validateRenameOperations } from './lib/renamePlanValidation'
import { findAncestorDate } from './lib/ancestorDate'
import { resolveFolderPath } from './lib/folderPath'

// The renderer never supplies a folder path directly - it can only trigger
// dialog:selectFolder, which is the sole way this variable is set. This keeps
// "which directory are we operating on" entirely main-process-owned.
let selectedFolder: string | null = null

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  ipcMain.handle('dialog:selectFolder', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openDirectory'] })
    if (result.canceled || result.filePaths.length === 0) return selectedFolder
    selectedFolder = result.filePaths[0]
    return selectedFolder
  })

  ipcMain.handle('fs:listFiles', async (): Promise<ListFilesResult> => {
    if (!selectedFolder) return { files: [], folderDate: null }
    const names = await readdir(selectedFolder)
    const entries: FileEntry[] = []
    for (const name of names) {
      const info = await stat(join(selectedFolder, name))
      const extIdx = name.lastIndexOf('.')
      entries.push({
        name,
        isDirectory: info.isDirectory(),
        size: info.size,
        extension: extIdx > 0 ? name.slice(extIdx) : ''
      })
    }
    return { files: entries, folderDate: findAncestorDate(selectedFolder) }
  })

  ipcMain.handle(
    'dialog:selectFolderFromPath',
    async (_event, candidatePath: string): Promise<SelectFolderFromPathResult> => {
      try {
        const folder = await resolveFolderPath(candidatePath)
        selectedFolder = folder
        return { folder }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Invalid folder'
        return { folder: null, error: message }
      }
    }
  )

  ipcMain.handle(
    'fs:renameFiles',
    async (_event, operations: RenameOperation[]): Promise<RenameFilesResult> => {
      if (!selectedFolder) return { ok: false, outcomes: [] }
      const root = selectedFolder
      const existingNames = await readdir(root)

      try {
        validateRenameOperations(operations, existingNames)
        for (const op of operations) {
          resolveWithinRoot(root, op.oldName)
          resolveWithinRoot(root, op.newName)
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Validation failed'
        return {
          ok: false,
          outcomes: operations.map((op) => ({ ...op, success: false, error: message }))
        }
      }

      // Two-phase rename (old -> temp -> new) so permutations/swaps never
      // collide mid-flight; the OS gives us no cross-file rename transaction.
      const withTemp = operations.map((op) => ({
        ...op,
        tempName: `.batch-renamer-tmp-${randomUUID()}`
      }))
      const completedTemp: typeof withTemp = []

      try {
        for (const op of withTemp) {
          await rename(resolveWithinRoot(root, op.oldName), resolveWithinRoot(root, op.tempName))
          completedTemp.push(op)
        }
        const outcomes: RenameFilesResult['outcomes'] = []
        for (const op of withTemp) {
          await rename(resolveWithinRoot(root, op.tempName), resolveWithinRoot(root, op.newName))
          outcomes.push({ oldName: op.oldName, newName: op.newName, success: true })
        }
        return { ok: true, outcomes }
      } catch (error) {
        // Best-effort rollback - not a true filesystem transaction.
        for (const op of completedTemp) {
          try {
            await rename(resolveWithinRoot(root, op.tempName), resolveWithinRoot(root, op.oldName))
          } catch {
            // Original name could not be restored; surfaced to the user via the error below.
          }
        }
        const message = error instanceof Error ? error.message : 'Rename failed'
        return {
          ok: false,
          outcomes: operations.map((op) => ({ ...op, success: false, error: message }))
        }
      }
    }
  )

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
