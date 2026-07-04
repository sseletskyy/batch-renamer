import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { readdir, stat, rename } from 'fs/promises'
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
import { executeRenamePlan } from './lib/renameExecutor'

// The renderer never supplies a folder path directly - it can only trigger
// dialog:selectFolder/dialog:selectFolderFromPath to set it, or
// dialog:clearFolder to reset it to null. This keeps "which directory are we
// operating on" entirely main-process-owned.
let selectedFolder: string | null = null
let mainWindow: BrowserWindow | null = null

// Finder's Services menu (an Automator Quick Action, see docs) launches the app
// as `open -a "Batch Renamer" "<folder>"`, appending the path as a plain argv entry.
function folderPathFromArgv(argv: string[]): string | null {
  return argv.find((arg) => !arg.startsWith('-') && arg !== app.getPath('exe')) ?? null
}

function sendFolderOpened(path: string): void {
  if (!mainWindow) return
  if (mainWindow.webContents.isLoadingMainFrame()) {
    mainWindow.webContents.once('did-finish-load', () =>
      mainWindow?.webContents.send('folder:opened', path)
    )
  } else {
    mainWindow.webContents.send('folder:opened', path)
  }
}

function createWindow(): void {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 900,
    height: 780,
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
    mainWindow?.show()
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

  const launchFolder = folderPathFromArgv(process.argv.slice(app.isPackaged ? 1 : 2))
  if (launchFolder) sendFolderOpened(launchFolder)
}

// A folder-click launch while the app is already running re-enters here instead
// of spawning a second instance - single-instance lock forwards its argv to us.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', (_event, argv) => {
    const folder = folderPathFromArgv(argv.slice(1))
    if (folder) sendFolderOpened(folder)
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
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

  ipcMain.handle('dialog:clearFolder', async (): Promise<void> => {
    selectedFolder = null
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

      return executeRenamePlan(operations, {
        rename,
        resolvePath: (name) => resolveWithinRoot(root, name)
      })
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
