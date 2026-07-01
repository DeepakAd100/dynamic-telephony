import { useEffect } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import { useStore } from './store/useStore'
import Topbar from './components/Topbar'
import Sidebar from './components/Sidebar'
import FlowCanvas from './components/FlowCanvas'
import Inspector from './components/Inspector'

export default function App() {
  const init = useStore((s) => s.init)
  const loading = useStore((s) => s.loading)
  const toast = useStore((s) => s.toast)
  const clearToast = useStore((s) => s.clearToast)

  useEffect(() => {
    init()
  }, [init])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(clearToast, 3200)
    return () => clearTimeout(t)
  }, [toast, clearToast])

  return (
    <div className="app">
      <Topbar />
      <Sidebar />
      <div className="canvas">
        {loading ? (
          <div className="empty">
            <span className="spin">⟳</span>&nbsp; Loading providers…
          </div>
        ) : (
          <ReactFlowProvider>
            <FlowCanvas />
          </ReactFlowProvider>
        )}
      </div>
      <Inspector />
      {toast && <div className={`toast ${toast.kind}`}>{toast.message}</div>}
    </div>
  )
}
