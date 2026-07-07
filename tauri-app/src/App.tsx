import { useEffect } from 'react'
import { RenameView } from './features/rename/RenameView'

function App(): React.JSX.Element {
  // Electron's default behavior for a drop outside our drop zone is to
  // navigate to/open the dropped file; prevent that at the window level so
  // only RenameView's own onDrop handler ever acts on a drop.
  useEffect(() => {
    const preventDefault = (event: DragEvent): void => event.preventDefault()
    window.addEventListener('dragover', preventDefault)
    window.addEventListener('drop', preventDefault)
    return () => {
      window.removeEventListener('dragover', preventDefault)
      window.removeEventListener('drop', preventDefault)
    }
  }, [])

  return <RenameView />
}

export default App
