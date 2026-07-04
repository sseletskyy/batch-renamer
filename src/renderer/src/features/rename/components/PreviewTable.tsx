import type { RenamePlanItem } from '../lib/renameRules'

interface PreviewTableProps {
  items: RenamePlanItem[]
  duplicateNames: string[]
}

export function PreviewTable({ items, duplicateNames }: PreviewTableProps): React.JSX.Element {
  const duplicateSet = new Set(duplicateNames.map((n) => n.toLowerCase()))
  return (
    <div className="flex flex-col gap-2">
      {duplicateSet.size > 0 && (
        <p role="alert" className="rounded bg-red-100 px-3 py-2 text-sm text-red-800">
          Duplicate target names detected — resolve before applying.
        </p>
      )}
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            <th className="border-b py-1">Old name</th>
            <th className="border-b py-1">New name</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const isDuplicate = duplicateSet.has(item.newName.toLowerCase())
            return (
              <tr key={item.oldName} className={isDuplicate ? 'bg-red-50' : undefined}>
                <td className="py-1">{item.oldName}</td>
                <td
                  className={`py-1 ${item.changed ? 'font-medium text-blue-700' : 'text-gray-400'}`}
                >
                  {item.newName}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
