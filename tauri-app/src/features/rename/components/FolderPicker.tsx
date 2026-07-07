interface FolderPickerProps {
  folder: string | null
  onSelect: () => void
  onRefresh: () => void
  onClear: () => void
}

export function FolderPicker({
  folder,
  onSelect,
  onRefresh,
  onClear
}: FolderPickerProps): React.JSX.Element {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onSelect}
        className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
      >
        Select Folder
      </button>
      {folder && (
        <>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={onClear}
            className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
          >
            Clear
          </button>
        </>
      )}
      <span className="truncate text-sm text-gray-600">{folder ?? 'No folder selected'}</span>
    </div>
  )
}
