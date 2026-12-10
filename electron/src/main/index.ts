/**
 * Electron main process: one hardened window, the engine sidecar and IPC.
 *
 * Security posture: context isolation on, sandbox on, node integration off,
 * preload the only bridge. Navigation away from the app and all new windows
 * are blocked (a local-only tool must never become a browser).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { app, BrowserWindow, shell } from 'electron'

import { EngineBackend } from './backend'
import { captureScreens } from './capture'
import { registerIpc } from './ipc'

const backend = new EngineBackend()
let mainWindow: BrowserWindow | null = null

// Window geometry persistence (userData/window-state.json): reopen where
// the user left the app. Corrupt/missing state falls back to defaults.
const WINDOW_STATE_PATH = join(app.getPath('userData'), 'window-state.json')

type SavedWindowState = {
  x?: number
  y?: number
  width?: number
  height?: number
  maximized?: boolean
}

function loadWindowState(): SavedWindowState {
  try {
    return JSON.parse(readFileSync(WINDOW_STATE_PATH, 'utf-8')) as SavedWindowState
  } catch {
    return {}
  }
}

function saveWindowState(win: BrowserWindow): void {
  try {
    const bounds = win.isMaximized() ? win.getNormalBounds() : win.getBounds()
    writeFileSync(
      WINDOW_STATE_PATH,
      JSON.stringify({ ...bounds, maximized: win.isMaximized() }),
    )
  } catch {
    // Persistence is best-effort; a failed save never blocks the window.
  }
}

function createWindow(): BrowserWindow {
  // Brand icon for the window/taskbar in dev (packaged builds get the
  // exe icon from electron-builder; the .ico is not shipped in asar).
  const iconPath = join(__dirname, '../../build/icon.ico')
  const saved = loadWindowState()
  const window = new BrowserWindow({
    ...(existsSync(iconPath) ? { icon: iconPath } : {}),
    ...(typeof saved.x === 'number' && typeof saved.y === 'number'
      ? { x: saved.x, y: saved.y }
      : {}),
    width: Math.max(1080, saved.width ?? 1440),
    height: Math.max(720, saved.height ?? 900),
    minWidth: 1080,
    minHeight: 720,
    show: false,
    // Frameless: the renderer draws a Windows-style titlebar (drag region
    // plus minimize / maximize / close over IPC in ipc.ts).
    frame: false,
    backgroundColor: '#171512',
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

  window.once('ready-to-show', () => {
    window.show()
    if (saved.maximized) window.maximize()
  })

  let saveTimer: ReturnType<typeof setTimeout> | undefined
  const persist = (): void => {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => saveWindowState(window), 300)
  }
  window.on('resize', persist)
  window.on('move', persist)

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
