import { useCallback, useEffect, useState } from 'react'
import type { FileEntry, RenameOperation } from '@shared/ipc'
import { FolderPicker } from './components/FolderPicker'
import { PatternBar } from './components/PatternBar'
import { PreviewTable } from './components/PreviewTable'
import { ApplyButton } from './components/ApplyButton'
import { useRenamePlan } from './hooks/useRenamePlan'

export function RenameView(): React.JSX.Element {
  const [folder, setFolder] = useState<string | null>(null)
  const [files, setFiles] = useState<FileEntry[]>([])
  const [folderDate, setFolderDate] = useState<string | null>(null)
  const [dropError, setDropError] = useState<string | null>(null)
  // AC-14: a successful Apply refreshes `files` in place - tell the hook to keep the
  // pattern it just used (instead of re-preselecting) so Apply naturally stays disabled.
  const [justApplied, setJustApplied] = useState(false)
  const { pattern, setPattern, plan, patternBlocked } = useRenamePlan(
    files,
    folderDate,
    justApplied
  )

  function handlePatternSelect(next: Parameters<typeof setPattern>[0]): void {
    setJustApplied(false)
    setPattern(next)
  }

  async function loadFolder(selected: string): Promise<void> {
    setJustApplied(false)
    setFolder(selected)
    const result = await window.api.listFiles()
    setFiles(result.files)
    setFolderDate(result.folderDate)
  }

  async function handleSelectFolder(): Promise<void> {
    const selected = await window.api.selectFolder()
    if (!selected) return
    setDropError(null)
    await loadFolder(selected)
  }

  async function handleRefresh(): Promise<void> {
    if (!folder) return
    setDropError(null)
    await loadFolder(folder)
  }

  async function handleClear(): Promise<void> {
    await window.api.clearFolder()
    setDropError(null)
    setJustApplied(false)
    setFolder(null)
    setFiles([])
    setFolderDate(null)
  }

  async function handleApply(): Promise<void> {
    const operations: RenameOperation[] = plan.items
      .filter((i) => i.changed)
      .map(({ oldName, newName }) => ({ oldName, newName }))
    if (operations.length === 0) return
    const result = await window.api.renameFiles(operations)
    if (result.ok) {
      const refreshed = await window.api.listFiles()
      setFiles(refreshed.files)
      setFolderDate(refreshed.folderDate)
      setJustApplied(true)
    }
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>): void {
    event.preventDefault()
  }

  const loadFromCandidatePath = useCallback(async (candidatePath: string): Promise<void> => {
    const result = await window.api.selectFolderFromPath(candidatePath)
    if (!result.folder) {
      setDropError(result.error ?? 'Only a single folder can be dropped.')
      return
    }
    setDropError(null)
    await loadFolder(result.folder)
  }, [])

  async function handleDrop(event: React.DragEvent<HTMLDivElement>): Promise<void> {
    event.preventDefault()
    const dropped = event.dataTransfer.files
    if (dropped.length !== 1) {
      setDropError('Only a single folder can be dropped.')
      return
    }
    const candidatePath = window.electron.webUtils.getPathForFile(dropped[0])
    await loadFromCandidatePath(candidatePath)
  }

  // Finder "Services" integration (Automator Quick Action) launches/relaunches the
  // app with the clicked folder's path; main pushes it here once the window is ready.
  useEffect(() => {
    return window.api.onFolderOpened((path) => {
      loadFromCandidatePath(path)
    })
  }, [loadFromCandidatePath])

  return (
    // AC-01 accepts a drop anywhere on the app window (not just the file-list area) -
    // min-h-screen makes this container actually cover the window so the handlers see it.
    <div
      className="mx-auto flex min-h-screen max-w-3xl flex-col gap-4 p-6"
      data-testid="app-drop-zone"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <h1 className="text-xl font-semibold">Batch Renamer</h1>
      <FolderPicker
        folder={folder}
        onSelect={handleSelectFolder}
        onRefresh={handleRefresh}
        onClear={handleClear}
      />
      <p className="text-xs text-gray-500">Or drag a folder anywhere onto this window.</p>
      <PatternBar pattern={pattern} onSelect={handlePatternSelect} blocked={patternBlocked} />
      {dropError && (
        <p role="alert" className="rounded bg-red-100 px-3 py-2 text-sm text-red-800">
          {dropError}
        </p>
      )}
      <PreviewTable items={plan.items} duplicateNames={plan.duplicateNames} files={files} />
      <ApplyButton
        disabled={
          !folder || patternBlocked || plan.hasDuplicates || !plan.items.some((i) => i.changed)
        }
        onApply={handleApply}
      />
    </div>
  )
}
