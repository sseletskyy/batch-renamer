import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FolderPicker } from './FolderPicker'

describe('FolderPicker', () => {
  it('hides Refresh and Clear when no folder is selected', () => {
    render(
      <FolderPicker folder={null} onSelect={() => {}} onRefresh={() => {}} onClear={() => {}} />
    )
    expect(screen.queryByRole('button', { name: 'Refresh' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
  })

  it('shows Refresh (green) and Clear (red) between Select Folder and the path once a folder is selected', () => {
    render(
      <FolderPicker folder="/tmp/x" onSelect={() => {}} onRefresh={() => {}} onClear={() => {}} />
    )
    const buttons = screen.getAllByRole('button')
    expect(buttons.map((b) => b.textContent)).toEqual(['Select Folder', 'Refresh', 'Clear'])
    expect(screen.getByRole('button', { name: 'Refresh' })).toHaveClass('bg-green-600')
    expect(screen.getByRole('button', { name: 'Clear' })).toHaveClass('bg-red-600')
  })

  it('calls onRefresh and onClear when clicked', async () => {
    const onRefresh = vi.fn()
    const onClear = vi.fn()
    render(
      <FolderPicker folder="/tmp/x" onSelect={() => {}} onRefresh={onRefresh} onClear={onClear} />
    )
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onRefresh).toHaveBeenCalledOnce()
    expect(onClear).toHaveBeenCalledOnce()
  })
})
