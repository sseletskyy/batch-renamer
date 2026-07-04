import type { Pattern } from '../lib/patterns'

const PATTERNS: Pattern[] = ['SORT', 'ORIGINAL', 'SMALL']

interface PatternBarProps {
  pattern: Pattern | null
  onSelect: (pattern: Pattern) => void
  blocked: boolean
}

export function PatternBar({ pattern, onSelect, blocked }: PatternBarProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2" role="group" aria-label="Rename pattern">
        {PATTERNS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={pattern === p}
            onClick={() => onSelect(p)}
            className={`flex-1 rounded border px-3 py-2 text-sm ${
              pattern === p ? 'border-blue-600 bg-blue-50 font-medium' : ''
            }`}
          >
            {p}
          </button>
        ))}
      </div>
      {blocked && (
        <p role="alert" className="rounded bg-amber-100 px-3 py-2 text-sm text-amber-800">
          {pattern} needs a date-bearing ancestor folder (named YYYY-MM-DD or YYYY_MM_DD) — none was
          found.
        </p>
      )}
    </div>
  )
}
