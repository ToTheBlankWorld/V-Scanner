/**
 * IPC contract between the renderer and the engine backend.
 *
 * Every channel is registered here and nothing else is exposed: the renderer
 * gets `invoke` (one JSON-RPC method), job-event subscription, app info and
 * the fixed custom-titlebar window controls.
 * Engine errors are returned as data (`{ok:false, error}`) rather than thrown
 * across the boundary, so the renderer keeps the structured code/details.
 */
import { app, BrowserWindow, ipcMain } from 'electron'

import { EngineBackend, RpcError } from './backend'

export const CHANNELS = {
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

export type InvokeError = {
  code: number
  message: string
  data: Record<string, unknown>
}

export type InvokeResponse =
  | { ok: true; result: unknown }
  | { ok: false; error: InvokeError }

function serializeError(error: unknown): InvokeError {
  if (error instanceof RpcError) {
    return { code: error.code, message: error.message, data: error.data }
  }
  return {
    code: -32603,
    message: error instanceof Error ? error.message : 'unexpected desktop failure',
    data: {},
  }
}

export function registerIpc(backend: EngineBackend, getWindow: () => BrowserWindow | null): void {
  ipcMain.handle(
    CHANNELS.invoke,
    async (_event, method: unknown, params: unknown): Promise<InvokeResponse> => {
      if (typeof method !== 'string' || !method) {
        return { ok: false, error: { code: -32600, message: 'method must be a string', data: {} } }
      }
      const cleanParams =
        params && typeof params === 'object' && !Array.isArray(params)
          ? (params as Record<string, unknown>)
          : {}
      try {
        return { ok: true, result: await backend.invoke(method, cleanParams) }
      } catch (error) {
        return { ok: false, error: serializeError(error) }
      }
    },
  )

  ipcMain.handle(CHANNELS.backendStatus, () => backend.currentStatus())

  // Custom titlebar controls (frameless window). The target window is the
  // sender's own window, so a future multi-window shell stays correct.
  const windowFor = (event: Electron.IpcMainInvokeEvent): BrowserWindow | null =>
    BrowserWindow.fromWebContents(event.sender) ?? getWindow()

  ipcMain.handle(CHANNELS.windowMinimize, (event) => {
    windowFor(event)?.minimize()
  })
  ipcMain.handle(CHANNELS.windowToggleMaximize, (event) => {
    const win = windowFor(event)
    if (!win) return false
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
    return win.isMaximized()
  })
  ipcMain.handle(CHANNELS.windowClose, (event) => {
    windowFor(event)?.close()
  })
  ipcMain.handle(CHANNELS.windowIsMaximized, (event) => windowFor(event)?.isMaximized() ?? false)

  app.on('browser-window-created', (_event, win) => {
    const sendState = (): void => {
      if (!win.isDestroyed()) win.webContents.send(CHANNELS.windowState, win.isMaximized())
    }
    win.on('maximize', sendState)
    win.on('unmaximize', sendState)
    win.on('restore', sendState)
  })

  ipcMain.handle(CHANNELS.appInfo, () => ({
    version: app.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: process.platform,
  }))

  backend.onJobEvent((payload) => {
    getWindow()?.webContents.send(CHANNELS.jobEvent, payload)
  })
  backend.onStatus((status) => {
    getWindow()?.webContents.send(CHANNELS.backendStatus, status)
  })
}
