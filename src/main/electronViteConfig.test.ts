import { readFileSync } from 'fs'
import { resolve } from 'path'
import { describe, expect, it } from 'vitest'

// Regression for: "Select Folder" button and drag-and-drop both silently did
// nothing. Root cause: src/main/index.ts sets `sandbox: true`, which loads
// the preload script through a restricted loader that cannot `require()`
// node_modules at runtime - so electron-vite's default dependency
// externalization left `@electron-toolkit/preload` unresolved and the whole
// preload script threw, so `window.api` / `window.electron` never existed.
//
// (Read as text rather than imported: importing `electron-vite` pulls in
// esbuild, which breaks under this project's jsdom test environment.)
describe('preload build config', () => {
  it('bundles third-party deps instead of externalizing them (required for sandbox: true)', () => {
    const source = readFileSync(resolve(__dirname, '../../electron.vite.config.ts'), 'utf-8')
    const preloadBlock = source.slice(source.indexOf('preload:'), source.indexOf('renderer:'))
    expect(preloadBlock).toMatch(/externalizeDeps:\s*false/)
  })
})
