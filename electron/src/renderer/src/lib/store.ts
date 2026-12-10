/** Shared application state: config, devices, the live job stream. */
import { create } from 'zustand'

import { invoke } from './api'
import type {
  AppInfo,
  BackendStatus,
  ConfigSnapshot,
  DeviceRow,
  Finding,
  HardwareSnapshot,
  HistoryEntry,
  JobEvent,
  JobEventPayload,
  ScanBundle,
  SensorReading,
} from './types'

export type LogLine = { level: string; message: string; at: string }

export type UiTheme = 'dark' | 'light'

function initialTheme(): UiTheme {
  try {
    return window.localStorage.getItem('vscanner-theme') === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export type UiZoom = 100 | 125 | 150

export type UiMotion = 'system' | 'reduce' | 'full'

export type ScanDiff = {
  added: number
  resolved: number
  unchanged: number
  serial: string
}

function initialZoom(): UiZoom {
  try {
    const raw = Number(window.localStorage.getItem('vscanner-zoom'))
    return raw === 125 || raw === 150 ? raw : 100
  } catch {
    return 100
  }
}

function initialMotion(): UiMotion {
  try {
    const raw = window.localStorage.getItem('vscanner-motion')
    return raw === 'reduce' || raw === 'full' ? raw : 'system'
  } catch {
    return 'system'
  }
}

type JobProgress = {
  current: number
  total: number | null
  unit: string
  context: string
}

type AppState = {
  backendStatus: BackendStatus | null
  config: ConfigSnapshot | null
  devices: DeviceRow[]
  selectedSerial: string | null
  inventory: AppInfo[]
  findings: Finding[]
  progress: JobProgress | null
  logs: LogLine[]
  activeJob: { job_id: string; kind: string } | null
  terminal: JobEvent | null
  lastBundle: ScanBundle | null
  lastScanStatus: string | null
  history: HistoryEntry[]
  sensors: SensorReading[]
  hardware: HardwareSnapshot | null
  snapshots: unknown[]
  theme: UiTheme
  zoom: UiZoom
  motion: UiMotion
  deviceSearch: string
  scanSearch: string
  lastScanDiff: ScanDiff | null

  setTheme: (theme: UiTheme) => void
  setZoom: (zoom: UiZoom) => void
  setMotion: (motion: UiMotion) => void
  setDeviceSearch: (value: string) => void
  setScanSearch: (value: string) => void

  setBackendStatus: (status: BackendStatus) => void
  setConfig: (config: ConfigSnapshot | null) => void
  setDevices: (devices: DeviceRow[]) => void
  selectSerial: (serial: string | null) => void
  setInventory: (rows: AppInfo[]) => void
  setHistory: (rows: HistoryEntry[]) => void
  setSensors: (rows: SensorReading[]) => void
  setHardware: (snapshot: HardwareSnapshot | null) => void
  applyJobEvent: (payload: JobEventPayload) => void
  resetJobStream: () => void
  refreshHistory: () => Promise<void>
}

const MAX_LOGS = 500

function bundleSerial(bundle: ScanBundle): string | null {
  const run = bundle.summary.run as {
    request?: { config?: { device_serial?: unknown } }
  }
  const value = run?.request?.config?.device_serial
  return typeof value === 'string' && value ? value : null
}

export const useAppStore = create<AppState>((set, get) => ({
  backendStatus: null,
  config: null,
  devices: [],
  selectedSerial: null,
  inventory: [],
  findings: [],
  progress: null,
  logs: [],
  activeJob: null,
  terminal: null,
  lastBundle: null,
  lastScanStatus: null,
  history: [],
  sensors: [],
  hardware: null,
  snapshots: [],
  theme: initialTheme(),
  zoom: initialZoom(),
  motion: initialMotion(),
  deviceSearch: '',
  scanSearch: '',
  lastScanDiff: null,

  setTheme: (theme) => {
    try {
      window.localStorage.setItem('vscanner-theme', theme)
    } catch {
      // Persistence is best-effort; the in-session theme still applies.
    }
    set({ theme })
  },
  setZoom: (zoom) => {
    try {
      window.localStorage.setItem('vscanner-zoom', String(zoom))
    } catch {
      // best-effort persistence, same as theme
    }
    set({ zoom })
  },
  setMotion: (motion) => {
    try {
      window.localStorage.setItem('vscanner-motion', motion)
    } catch {
      // best-effort persistence, same as theme
    }
    set({ motion })
  },
  setDeviceSearch: (deviceSearch) => set({ deviceSearch }),
  setScanSearch: (scanSearch) => set({ scanSearch }),
  setBackendStatus: (backendStatus) => set({ backendStatus }),
  setConfig: (config) => set({ config }),
  setDevices: (devices) =>
    set((state) => {
      const stillPresent = devices.some((row) => row.serial === state.selectedSerial)
      const selected = stillPresent
        ? state.selectedSerial
        : (devices.find((row) => row.state === 'device')?.serial ?? null)
      return { devices, selectedSerial: selected }
    }),
  selectSerial: (selectedSerial) => set({ selectedSerial }),
  setInventory: (inventory) => set({ inventory }),
  setHistory: (history) => set({ history }),
  setSensors: (sensors) => set({ sensors }),
  setHardware: (hardware) => set({ hardware }),

  resetJobStream: () =>
    set({
      findings: [],
      logs: [],
      progress: null,
      terminal: null,
      activeJob: null,
    }),

  applyJobEvent: (payload) => {
    const { category } = payload
    const event = payload.event as JobEvent
    if (category === 'started') {
      set((state) => ({
        activeJob: { job_id: event.job_id, kind: event.kind },
        ...(state.activeJob?.job_id === event.job_id
          ? {}
          : { findings: [], logs: [], progress: null, terminal: null }),
      }))
      return
    }
    if (category === 'progress') {
      set({
        progress: {
          current: Number(event.current ?? 0),
          total: event.total === null || event.total === undefined ? null : Number(event.total),
          unit: String(event.unit ?? 'steps'),
          context: String(event.context ?? ''),
        },
      })
      return
    }
    if (category === 'log') {
      set((state) => ({
        logs: [
          ...state.logs.slice(-(MAX_LOGS - 1)),
          {
            level: String(event.level ?? 'info'),
            message: String(event.message ?? ''),
            at: new Date().toLocaleTimeString(),
          },
        ],
      }))
      return
    }
    if (category === 'finding') {
      const finding = event.finding as Finding | null
      if (finding) set((state) => ({ findings: [...state.findings, finding] }))
      return
    }
    if (category === 'snapshot') {
      const snapshot = event.payload as Record<string, unknown> | null
      if (!snapshot) return
      if ('camera' in snapshot || 'microphone' in snapshot) {
        set({ hardware: snapshot as unknown as HardwareSnapshot })
      } else if ('name' in snapshot && 'status' in snapshot) {
        set((state) => ({ sensors: [...state.sensors, snapshot as unknown as SensorReading] }))
      } else {
        set((state) => ({ snapshots: [...state.snapshots.slice(-99), snapshot] }))
      }
      return
    }

    // terminal
    const result = event.result as unknown
    const outcome = String(event.outcome ?? 'failed')
    const patch: Partial<AppState> = { activeJob: null, terminal: event }
    if (Array.isArray(result) && result.every(
      (row) => row && typeof row === 'object' && 'package_name' in row,
    )) {
      patch.inventory = result as AppInfo[]
    } else if (result && typeof result === 'object'
      && 'summary' in result && 'apps' in result) {
      const bundle = result as ScanBundle
      patch.lastBundle = bundle
      patch.lastScanStatus = outcome
      // In-session diff vs the previous bundle on the same device:
      // stable finding ids make added/resolved exact, never estimated.
      const prev = get().lastBundle
      const serial = bundleSerial(bundle)
      const prevSerial = prev ? bundleSerial(prev) : null
      if (prev && serial && prevSerial === serial) {
        const prevIds = new Set(prev.apps.flatMap((a) => a.findings.map((f) => f.id)))
        const curIds = new Set(bundle.apps.flatMap((a) => a.findings.map((f) => f.id)))
        patch.lastScanDiff = {
          added: [...curIds].filter((id) => !prevIds.has(id)).length,
          resolved: [...prevIds].filter((id) => !curIds.has(id)).length,
          unchanged: [...curIds].filter((id) => prevIds.has(id)).length,
          serial,
        }
      } else {
        patch.lastScanDiff = null
      }
    }
    set(patch)
    if (event.kind === 'full_device_scan' || event.kind === 'single_app_scan') {
      void get().refreshHistory()
    }
  },

  refreshHistory: async () => {
    try {
      const rows = await invoke<HistoryEntry[]>('history.recent')
      set({ history: rows })
    } catch {
      // History is best-effort; the authoritative job outcome stays visible.
    }
  },
}))
