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
}

export interface BatchRenamerApi {
  selectFolder(): Promise<string | null>
  listFiles(): Promise<FileEntry[]>
  renameFiles(operations: RenameOperation[]): Promise<RenameFilesResult>
}
