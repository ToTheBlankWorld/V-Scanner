import type { BackendStatus, JobEventPayload } from '../main/backend'
import type { InvokeResponse } from '../main/ipc'

export type VscannerApi = {
  invoke: (method: string, params?: Record<string, unknown>) => Promise<InvokeResponse>
  onJobEvent: (callback: (payload: JobEventPayload) => void) => () => void
  onBackendStatus: (callback: (status: BackendStatus) => void) => () => void
  backendStatus: () => Promise<BackendStatus>
  appInfo: () => Promise<Record<string, string>>
  windowControls: {
    minimize: () => Promise<void>
    toggleMaximize: () => Promise<boolean>
    close: () => Promise<void>
    isMaximized: () => Promise<boolean>
    onMaximizedChange: (callback: (maximized: boolean) => void) => () => void
  }
}

declare global {
  interface Window {
    vscanner: VscannerApi
  }
}
