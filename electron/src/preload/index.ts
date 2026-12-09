/**
 * Preload: the only object the renderer receives. It exposes a minimal,
 * typed surface over a fixed set of IPC channels - no Node APIs, no
 * ipcRenderer, no filesystem.
 */
import { contextBridge, ipcRenderer } from 'electron'

import type { JobEventPayload } from '../main/backend'
import type { BackendStatus } from '../main/backend'
import type { InvokeResponse } from '../main/ipc'

const CHANNELS = {
  invoke: 'vscanner:invoke',
  jobEvent: 'vscanner:job-event',
  backendStatus: 'vscanner:backend-status',
  appInfo: 'vscanner:app-info',
  windowMinimize: 'vscanner:window-minimize',
  windowToggleMaximize: 'vscanner:window-toggle-maximize',
  windowClose: 'vscanner:window-close',
  windowIsMaximized: 'vscanner:window-is-maximized',
  windowState: 'vscanner:window-state',
} as const

const api = {
  invoke: (method: string, params?: Record<string, unknown>): Promise<InvokeResponse> =>
    ipcRenderer.invoke(CHANNELS.invoke, method, params ?? {}),

  onJobEvent: (callback: (payload: JobEventPayload) => void): (() => void) => {
    const listener = (_event: unknown, payload: JobEventPayload): void => callback(payload)
    ipcRenderer.on(CHANNELS.jobEvent, listener)
    return () => ipcRenderer.removeListener(CHANNELS.jobEvent, listener)
  },

  onBackendStatus: (callback: (status: BackendStatus) => void): (() => void) => {
    const listener = (_event: unknown, status: BackendStatus): void => callback(status)
    ipcRenderer.on(CHANNELS.backendStatus, listener)
    return () => ipcRenderer.removeListener(CHANNELS.backendStatus, listener)
  },

  backendStatus: (): Promise<BackendStatus> => ipcRenderer.invoke(CHANNELS.backendStatus),

  appInfo: (): Promise<Record<string, string>> => ipcRenderer.invoke(CHANNELS.appInfo),

  windowControls: {
    minimize: (): Promise<void> => ipcRenderer.invoke(CHANNELS.windowMinimize),
    toggleMaximize: (): Promise<boolean> =>
      ipcRenderer.invoke(CHANNELS.windowToggleMaximize),
    close: (): Promise<void> => ipcRenderer.invoke(CHANNELS.windowClose),
    isMaximized: (): Promise<boolean> => ipcRenderer.invoke(CHANNELS.windowIsMaximized),
    onMaximizedChange: (callback: (maximized: boolean) => void): (() => void) => {
      const listener = (_event: unknown, maximized: boolean): void => callback(maximized)
      ipcRenderer.on(CHANNELS.windowState, listener)
      return () => ipcRenderer.removeListener(CHANNELS.windowState, listener)
    },
  },
}

export type VscannerApi = typeof api

contextBridge.exposeInMainWorld('vscanner', api)
