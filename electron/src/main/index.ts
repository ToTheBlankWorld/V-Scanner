/**
 * Electron main process: one hardened window, the engine sidecar and IPC.
 *
 * Security posture: context isolation on, sandbox on, node integration off,
 * preload the only bridge. Navigation away from the app and all new windows
 * are blocked (a local-only tool must never become a browser).
 */
import { join } from 'node:path'

import { app, BrowserWindow, shell } from 'electron'

import { EngineBackend } from './backend'
import { captureScreens } from './capture'
import { registerIpc } from './ipc'

const backend = new EngineBackend()
let mainWindow: BrowserWindow | null = null

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 720,
    show: false,
    backgroundColor: '#0a0c0f',
    title: 'V-Scanner',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  })

  window.once('ready-to-show', () => window.show())

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url)
    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (event, url) => {
    const devUrl = process.env.ELECTRON_RENDERER_URL
    if (devUrl && url.startsWith(devUrl)) return
    event.preventDefault()
  })

  if (process.env.VSCANNER_CAPTURE_DIR) {
    // dev-only screenshot harness (never active in a packaged build)
    window.webContents.once('did-finish-load', () => {
      void captureScreens(window)
    })
  }

  if (process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }
  return window
}

app.whenReady().then(() => {
  registerIpc(backend, () => mainWindow)
  mainWindow = createWindow()
  backend.ensureStarted()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  backend.dispose()
})
