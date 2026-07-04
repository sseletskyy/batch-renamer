import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PreviewTable } from './PreviewTable'

describe('PreviewTable', () => {
  it('renders old and new names', () => {
    render(
      <PreviewTable
        items={[{ index: 0, oldName: 'a.txt', newName: 'b.txt', changed: true }]}
        duplicateNames={[]}
      />
    )
    expect(screen.getByText('a.txt')).toBeInTheDocument()
    expect(screen.getByText('b.txt')).toBeInTheDocument()
  })

  it('shows a duplicate warning banner when names collide', () => {
    render(
      <PreviewTable
        items={[
          { index: 0, oldName: 'a.txt', newName: 'c.txt', changed: true },
          { index: 1, oldName: 'b.txt', newName: 'c.txt', changed: true }
        ]}
        duplicateNames={['c.txt']}
      />
    )
    expect(screen.getByRole('alert')).toHaveTextContent(/duplicate/i)
  })
})
