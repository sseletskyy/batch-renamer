interface ApplyButtonProps {
  disabled: boolean
  onApply: () => void
}

export function ApplyButton({ disabled, onApply }: ApplyButtonProps): React.JSX.Element {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onApply}
      className="self-start rounded bg-green-600 px-4 py-2 text-white disabled:cursor-not-allowed disabled:bg-gray-300"
    >
      Apply Rename
    </button>
  )
}
