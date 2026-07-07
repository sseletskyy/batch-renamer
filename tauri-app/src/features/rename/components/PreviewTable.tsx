import type { FileEntry } from '@shared/ipc'
import type { RenamePlanItem } from '../lib/renameRules'
import { formatFileSize } from '../lib/formatFileSize'

interface PreviewTableProps {
  items: RenamePlanItem[]
  duplicateNames: string[]
  files: FileEntry[]
}

export function PreviewTable({
  items,
  duplicateNames,
  files
}: PreviewTableProps): React.JSX.Element {
  const duplicateSet = new Set(duplicateNames.map((n) => n.toLowerCase()))
  const fileByName = new Map(files.map((f) => [f.name, f]))
  if (items.length === 0) return <p className="text-sm text-gray-500">No files in this folder.</p>
  return (
    <div className="flex flex-col gap-2">
      {duplicateSet.size > 0 && (
        <p role="alert" className="rounded bg-red-100 px-3 py-2 text-sm text-red-800">
          Duplicate target names detected: {duplicateNames.join(', ')} — resolve before applying.
        </p>
      )}
      {/* ponytail: max-h-[28rem] ~= 15 rows + header at text-sm/py-1 row height (1.75rem each); retune if row styling changes */}
      <div className="max-h-[28rem] overflow-y-auto" data-testid="preview-table-scroll">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              <th className="border-b py-1">Name</th>
              <th className="border-b py-1">New name</th>
              <th className="border-b py-1">Extension</th>
              <th className="border-b py-1">Size</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const isDuplicate = duplicateSet.has(item.newName.toLowerCase())
              const file = fileByName.get(item.oldName)
              return (
                <tr key={item.oldName} className={isDuplicate ? 'bg-red-50' : undefined}>
                  <td className="py-1">{item.oldName}</td>
                  <td
                    className={`py-1 ${item.changed ? 'font-medium text-blue-700' : 'text-gray-400'}`}
                  >
                    {item.newName}
                  </td>
                  <td className="py-1">{file?.extension ?? ''}</td>
                  <td className="py-1">
                    {file ? (file.isDirectory ? '—' : formatFileSize(file.size)) : ''}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
