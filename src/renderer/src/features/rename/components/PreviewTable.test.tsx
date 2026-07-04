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

  it('renders name once, alongside new name, extension, and size (AC-09/AC-10, no duplicate columns)', () => {
    render(
      <PreviewTable
        items={[{ index: 0, oldName: 'a.txt', newName: 'b.txt', changed: true }]}
        duplicateNames={[]}
        files={[file('a.txt', 100)]}
      />
    )
    expect(screen.getByText('a.txt')).toBeInTheDocument()
    expect(screen.getByText('b.txt')).toBeInTheDocument()
    expect(screen.getAllByText('.txt')).toHaveLength(1)
    expect(screen.getAllByText('100 B')).toHaveLength(1)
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

  it('caps the visible list height and scrolls instead of growing past 15 rows (AC-15)', () => {
    const files20 = Array.from({ length: 20 }, (_, i) => file(`f${i}.txt`))
    const items20 = files20.map((f, i) => ({
      index: i,
      oldName: f.name,
      newName: f.name,
      changed: false
    }))
    render(<PreviewTable items={items20} duplicateNames={[]} files={files20} />)
    const scrollArea = screen.getByTestId('preview-table-scroll')
    expect(scrollArea).toHaveClass('overflow-y-auto')
    expect(scrollArea).toHaveClass('max-h-[28rem]')
  })

  it('visibly marks the colliding rows (AC-07)', () => {
    render(
      <PreviewTable
        items={[
          { index: 0, oldName: 'a.txt', newName: 'c.txt', changed: true },
          { index: 1, oldName: 'b.txt', newName: 'c.txt', changed: true },
          { index: 2, oldName: 'd.txt', newName: 'd.txt', changed: false }
        ]}
        duplicateNames={['c.txt']}
        files={[file('a.txt'), file('b.txt'), file('d.txt')]}
      />
    )
    const rows = screen.getAllByRole('row').slice(1) // drop the header row
    expect(rows[0]).toHaveClass('bg-red-50')
    expect(rows[1]).toHaveClass('bg-red-50')
    expect(rows[2]).not.toHaveClass('bg-red-50')
  })
})
