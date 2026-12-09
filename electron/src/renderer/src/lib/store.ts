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

  setTheme: (theme: UiTheme) => void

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

  setTheme: (theme) => {
    try {
      window.localStorage.setItem('vscanner-theme', theme)
    } catch {
      // Persistence is best-effort; the in-session theme still applies.
    }
    set({ theme })
  },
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
      patch.lastBundle = result as ScanBundle
      patch.lastScanStatus = outcome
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
