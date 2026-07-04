import { useState } from 'react'
import type { FileEntry, RenameOperation } from '@shared/ipc'
import { FolderPicker } from './components/FolderPicker'
import { FileListTable } from './components/FileListTable'
import { PatternBar } from './components/PatternBar'
import { PreviewTable } from './components/PreviewTable'
import { ApplyButton } from './components/ApplyButton'
import { useRenamePlan } from './hooks/useRenamePlan'

export function RenameView(): React.JSX.Element {
  const [folder, setFolder] = useState<string | null>(null)
  const [files, setFiles] = useState<FileEntry[]>([])
  const [folderDate, setFolderDate] = useState<string | null>(null)
  const { pattern, setPattern, plan, patternBlocked } = useRenamePlan(files, folderDate)

  async function handleSelectFolder(): Promise<void> {
    const selected = await window.api.selectFolder()
    if (!selected) return
    setFolder(selected)
    const result = await window.api.listFiles()
    setFiles(result.files)
    setFolderDate(result.folderDate)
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
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">Batch Renamer</h1>
      <FolderPicker folder={folder} onSelect={handleSelectFolder} />
      <FileListTable files={files} />
      <PatternBar pattern={pattern} onSelect={setPattern} blocked={patternBlocked} />
      <PreviewTable items={plan.items} duplicateNames={plan.duplicateNames} />
      <ApplyButton
        disabled={
          !folder || patternBlocked || plan.hasDuplicates || !plan.items.some((i) => i.changed)
        }
        onApply={handleApply}
      />
    </div>
  )
}
