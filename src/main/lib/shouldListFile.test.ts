import { describe, expect, it } from 'vitest'
import { shouldListFile } from './shouldListFile'

describe('shouldListFile', () => {
  it.each(['photo.tiff', 'photo.tif', 'photo.jpg', 'photo.jpeg', 'PHOTO.JPG'])(
    'accepts image file %s',
    (name) => {
      expect(shouldListFile(name, false)).toBe(true)
    }
  )

  it('rejects a non-image extension', () => {
    expect(shouldListFile('notes.png', false)).toBe(false)
  })

  it('rejects a dotfile regardless of extension', () => {
    expect(shouldListFile('.DS_Store', false)).toBe(false)
    expect(shouldListFile('.hidden.jpg', false)).toBe(false)
  })

  it('rejects a directory regardless of name/extension', () => {
    expect(shouldListFile('photos.jpg', true)).toBe(false)
  })
})
