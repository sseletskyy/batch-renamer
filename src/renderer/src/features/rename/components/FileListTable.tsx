import type { FileEntry } from '@shared/ipc'

export function FileListTable({ files }: { files: FileEntry[] }): React.JSX.Element {
  if (files.length === 0) return <p className="text-sm text-gray-500">No files in this folder.</p>
  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr>
          <th className="border-b py-1">Name</th>
          <th className="border-b py-1">Size</th>
        </tr>
      </thead>
      <tbody>
        {files.map((file) => (
          <tr key={file.name}>
            <td className="py-1">{file.name}</td>
            <td className="py-1">{file.isDirectory ? '—' : `${file.size} B`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
