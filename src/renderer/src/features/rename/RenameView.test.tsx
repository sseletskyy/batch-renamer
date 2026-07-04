import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RenameView } from './RenameView'

describe('RenameView', () => {
  // AC-01's happy path is a drop with "no folder loaded" - at that point
  // PreviewTable renders just one line of placeholder text, so the wrapping
  // drop-target div had no real size to catch a Finder drag onto. Pin a
  // minimum height on the drop zone so it stays a real target even empty.
  it('gives the drop zone a real minimum height before any folder is loaded', () => {
    render(<RenameView />)
    const dropZone = screen
      .getByText('No files in this folder.')
      .closest('[data-testid="drop-zone"]')
    expect(dropZone).toHaveClass('min-h-[16rem]')
  })
})
