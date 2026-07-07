export interface FileEntry {
  name: string
  isDirectory: boolean
  size: number
  extension: string
}

export interface RenameOperation {
  oldName: string
  newName: string
}

export interface RenameOutcome extends RenameOperation {
  success: boolean
  error?: string
}

export interface RenameFilesResult {
  ok: boolean
  outcomes: RenameOutcome[]
  unrestorableFiles?: string[]
}

export interface ListFilesResult {
  files: FileEntry[]
  folderDate: string | null
}

export interface SelectFolderFromPathResult {
  folder: string | null
  error?: string
}

export interface BatchRenamerApi {
  selectFolder(): Promise<string | null>
  selectFolderFromPath(candidatePath: string): Promise<SelectFolderFromPathResult>
  listFiles(): Promise<ListFilesResult>
  renameFiles(operations: RenameOperation[]): Promise<RenameFilesResult>
  clearFolder(): Promise<void>
  onFolderOpened(callback: (path: string) => void): () => void
}
