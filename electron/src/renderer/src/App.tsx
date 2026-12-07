import { useEffect } from 'react'

import { AppShell } from '@renderer/components/app-shell'
import { Toaster } from '@renderer/components/ui/sonner'
import { TooltipProvider } from '@renderer/components/ui/tooltip'
import { useAppStore } from '@renderer/lib/store'

export default function App() {
  const applyJobEvent = useAppStore((state) => state.applyJobEvent)
  const setBackendStatus = useAppStore((state) => state.setBackendStatus)

  useEffect(() => {
    const offJob = window.vscanner.onJobEvent(applyJobEvent)
    const offStatus = window.vscanner.onBackendStatus(setBackendStatus)
    void window.vscanner
      .backendStatus()
      .then(setBackendStatus)
      .catch(() => setBackendStatus({ state: 'stopped', detail: 'status unavailable' }))
    return () => {
      offJob()
      offStatus()
    }
  }, [applyJobEvent, setBackendStatus])

  return (
    <TooltipProvider>
      <AppShell />
      <Toaster />
    </TooltipProvider>
  )
}
