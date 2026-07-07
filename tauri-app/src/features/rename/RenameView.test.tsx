import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RenameView } from './RenameView'
import { api } from '../../lib/api'

let dropCallback: ((paths: string[]) => void) | undefined

vi.mock('../../lib/dragDrop', () => ({
  onFolderDrop: (callback: (paths: string[]) => void) => {
    dropCallback = callback
    return () => {
      dropCallback = undefined
    }
  }
}))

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

  it('rejects a drop of zero or multiple items without loading a folder', async () => {
    render(<RenameView />)

    dropCallback?.([])
    expect(await screen.findByRole('alert')).toHaveTextContent(/only a single folder/i)
    expect(api.listFiles).not.toHaveBeenCalled()

    dropCallback?.(['/Users/x/a', '/Users/x/b'])
    expect(await screen.findByRole('alert')).toHaveTextContent(/only a single folder/i)
    expect(api.listFiles).not.toHaveBeenCalled()
  })

  it('loads the dropped folder when exactly one item is dropped', async () => {
    vi.mocked(api.selectFolderFromPath).mockResolvedValue({ folder: '/Users/x/Scans' })

    render(<RenameView />)
    dropCallback?.(['/Users/x/Scans'])

    expect(await screen.findByText('Scans', { exact: false })).toBeTruthy()
    expect(api.selectFolderFromPath).toHaveBeenCalledWith('/Users/x/Scans')
    expect(api.listFiles).toHaveBeenCalled()
  })
})
