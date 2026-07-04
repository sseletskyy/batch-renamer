import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RenameView } from './RenameView'

describe('RenameView', () => {
  // AC-01 now accepts a drop anywhere on the app window, not just the
  // file-list area - scoping the drag handlers to a small inner div left
  // users with nothing visible to aim a Finder drag at. Pin both halves of
  // the fix: the drop target spans the whole window, and there is always a
  // visible line telling the user drag-and-drop works at all.
  it('scopes the drop handlers to the whole app window', () => {
    render(<RenameView />)
    const dropZone = screen.getByTestId('app-drop-zone')
    expect(dropZone).toHaveClass('min-h-screen')
  })

  it('always shows a hint that drag-and-drop is supported', () => {
    render(<RenameView />)
    expect(screen.getByText(/drag a folder anywhere onto this window/i)).toBeInTheDocument()
  })
})
