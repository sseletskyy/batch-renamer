interface FolderPickerProps {
  folder: string | null
  onSelect: () => void
}

export function FolderPicker({ folder, onSelect }: FolderPickerProps): React.JSX.Element {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onSelect}
        className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
      >
        Select Folder
      </button>
      <span className="truncate text-sm text-gray-600">{folder ?? 'No folder selected'}</span>
    </div>
  )
}
