import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RenameView } from './RenameView'

function fireDrop(dropZone: HTMLElement, files: File[]): void {
  const dataTransfer = { files } as unknown as DataTransfer
  dropZone.dispatchEvent(
    Object.assign(new Event('drop', { bubbles: true, cancelable: true }), { dataTransfer })
  )
}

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
    const dropZone = screen.getByTestId('app-drop-zone')

    fireDrop(dropZone, [])
    expect(await screen.findByRole('alert')).toHaveTextContent(/only a single folder/i)
    expect(window.api.listFiles).not.toHaveBeenCalled()

    fireDrop(dropZone, [new File([], 'a'), new File([], 'b')])
    expect(await screen.findByRole('alert')).toHaveTextContent(/only a single folder/i)
    expect(window.api.listFiles).not.toHaveBeenCalled()
  })

  it('loads the dropped folder when exactly one item is dropped', async () => {
    window.electron = {
      webUtils: { getPathForFile: vi.fn().mockReturnValue('/Users/x/Scans') }
    } as unknown as typeof window.electron
    window.api.selectFolderFromPath = vi
      .fn()
      .mockResolvedValue({ folder: '/Users/x/Scans' } satisfies Awaited<
        ReturnType<typeof window.api.selectFolderFromPath>
      >)

    render(<RenameView />)
    const dropZone = screen.getByTestId('app-drop-zone')
    fireDrop(dropZone, [new File([], 'Scans')])

    expect(await screen.findByText('Scans', { exact: false })).toBeTruthy()
    expect(window.api.selectFolderFromPath).toHaveBeenCalledWith('/Users/x/Scans')
    expect(window.api.listFiles).toHaveBeenCalled()
  })
})
