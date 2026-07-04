import { useState } from 'react'

interface RuleFormProps {
  onChange: (find: string, replace: string) => void
}

export function RuleForm({ onChange }: RuleFormProps): React.JSX.Element {
  const [find, setFind] = useState('')
  const [replace, setReplace] = useState('')

  function update(nextFind: string, nextReplace: string): void {
    setFind(nextFind)
    setReplace(nextReplace)
    onChange(nextFind, nextReplace)
  }

  return (
    <fieldset className="flex gap-3 rounded border p-3">
      <legend className="px-1 text-sm font-medium">Find and Replace</legend>
      <input
        aria-label="Find"
        placeholder="Find"
        value={find}
        onChange={(e) => update(e.target.value, replace)}
        className="flex-1 rounded border px-2 py-1"
      />
      <input
        aria-label="Replace"
        placeholder="Replace with"
        value={replace}
        onChange={(e) => update(find, e.target.value)}
        className="flex-1 rounded border px-2 py-1"
      />
    </fieldset>
  )
}
