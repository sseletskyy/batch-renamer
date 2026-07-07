import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PatternBar } from './PatternBar'

describe('PatternBar', () => {
  it('renders all three patterns and marks the selected one', () => {
    render(<PatternBar pattern="SORT" onSelect={() => {}} blocked={false} />)
    expect(screen.getByRole('button', { name: 'SORT' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'ORIGINAL' })).toHaveAttribute(
      'aria-pressed',
      'false'
    )
    expect(screen.getByRole('button', { name: 'SMALL' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('calls onSelect with the picked pattern', async () => {
    const onSelect = vi.fn()
    render(<PatternBar pattern={null} onSelect={onSelect} blocked={false} />)
    await userEvent.click(screen.getByRole('button', { name: 'ORIGINAL' }))
    expect(onSelect).toHaveBeenCalledWith('ORIGINAL')
  })

  it('shows a blocking message naming both accepted date formats when blocked', () => {
    render(<PatternBar pattern="ORIGINAL" onSelect={() => {}} blocked={true} />)
    expect(screen.getByRole('alert')).toHaveTextContent(/YYYY-MM-DD/)
    expect(screen.getByRole('alert')).toHaveTextContent(/YYYY_MM_DD/)
  })

  it('shows no blocking message when not blocked', () => {
    render(<PatternBar pattern="SORT" onSelect={() => {}} blocked={false} />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
