import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { FileEntry } from '@shared/ipc'
import { PreviewTable } from './PreviewTable'

const file = (name: string, size = 100): FileEntry => ({
  name,
  isDirectory: false,
  size,
  extension: `.${name.split('.').pop()}`
})

describe('PreviewTable', () => {
  it('renders the previewed new name, extension, and size', () => {
    render(
      <PreviewTable
        items={[{ index: 0, oldName: 'a.txt', newName: 'b.txt', changed: true }]}
        duplicateNames={[]}
        files={[file('a.txt', 100)]}
      />
    )
    expect(screen.getByText('b.txt')).toBeInTheDocument()
    expect(screen.getByText('.txt')).toBeInTheDocument()
    expect(screen.getByText('100 B')).toBeInTheDocument()
  })

  it('shows a duplicate warning banner naming the colliding files', () => {
    render(
      <PreviewTable
        items={[
          { index: 0, oldName: 'a.txt', newName: 'c.txt', changed: true },
          { index: 1, oldName: 'b.txt', newName: 'c.txt', changed: true }
        ]}
        duplicateNames={['c.txt']}
        files={[file('a.txt'), file('b.txt')]}
      />
    )
    expect(screen.getByRole('alert')).toHaveTextContent(/duplicate/i)
    expect(screen.getByRole('alert')).toHaveTextContent('c.txt')
  })
})
