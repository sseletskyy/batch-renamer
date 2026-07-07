import { getCurrentWebview } from '@tauri-apps/api/webview'

// Tauri's webview intercepts native HTML5 drag-and-drop and routes real
// filesystem paths through its own event system instead - there is no
// browser DataTransfer/File.path equivalent to read here (same restriction
// browsers themselves impose, which is why Electron needed webUtils).
export function onFolderDrop(callback: (paths: string[]) => void): () => void {
  let unlisten: (() => void) | undefined
  let cancelled = false

  getCurrentWebview()
    .onDragDropEvent((event) => {
      if (event.payload.type === 'drop') callback(event.payload.paths)
    })
    .then((fn) => {
      if (cancelled) fn()
      else unlisten = fn
    })

  return () => {
    cancelled = true
    unlisten?.()
  }
}
