import { Command as CommandIcon, RefreshCw, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { CommandPalette } from '@renderer/components/command-palette'
import { Badge } from '@renderer/components/ui/badge'
import { Button } from '@renderer/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@renderer/components/ui/select'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@renderer/components/ui/tooltip'
import { invoke, errorMessage } from '@renderer/lib/api'
import {
  SECTION_GROUPS,
  SECTIONS,
  sectionById,
  type SectionId,
} from '@renderer/lib/sections'
import { useAppStore } from '@renderer/lib/store'
import type { ConfigSnapshot, DeviceRow } from '@renderer/lib/types'

import { DashboardScreen } from '@renderer/screens/dashboard'
import { DemoScreen } from '@renderer/screens/demo'
import { DevicesScreen } from '@renderer/screens/devices'
import { DoctorScreen } from '@renderer/screens/doctor'
import { ForensicsScreen } from '@renderer/screens/forensics'
import { HelpScreen } from '@renderer/screens/help'
import { MirroringScreen } from '@renderer/screens/mirroring'
import { MonitoringScreen } from '@renderer/screens/monitoring'
import { ReportsScreen } from '@renderer/screens/reports'
import { ScanScreen } from '@renderer/screens/scan'
import { SettingsScreen } from '@renderer/screens/settings'

const SCREENS: Record<SectionId, () => React.JSX.Element> = {
  dashboard: () => <DashboardScreen />,
  devices: () => <DevicesScreen />,
  scan: () => <ScanScreen />,
  reports: () => <ReportsScreen />,
  monitoring: () => <MonitoringScreen />,
  forensics: () => <ForensicsScreen />,
  mirroring: () => <MirroringScreen />,
  demo: () => <DemoScreen />,
  doctor: () => <DoctorScreen />,
  settings: () => <SettingsScreen />,
  help: () => <HelpScreen />,
}

const STATUS_DOT: Record<string, string> = {
  ready: 'bg-primary',
  starting: 'bg-warning animate-pulse',
  error: 'bg-critical',
  stopped: 'bg-muted-foreground/50',
}

export function AppShell() {
  const [active, setActive] = useState<SectionId>('dashboard')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [deviceError, setDeviceError] = useState<string | null>(null)

  const backendStatus = useAppStore((state) => state.backendStatus)
  const devices = useAppStore((state) => state.devices)
  const selectedSerial = useAppStore((state) => state.selectedSerial)
  const setConfig = useAppStore((state) => state.setConfig)
  const setDevices = useAppStore((state) => state.setDevices)
  const selectSerial = useAppStore((state) => state.selectSerial)
  const refreshHistory = useAppStore((state) => state.refreshHistory)

  const current = sectionById(active)

  async function loadConfig() {
    try {
      setConfig(await invoke<ConfigSnapshot>('config.get'))
    } catch (error) {
      toast.error('Could not read configuration', { description: errorMessage(error) })
    }
  }

  async function loadDevices(announce = false) {
    try {
      const rows = await invoke<DeviceRow[]>('devices.list')
      setDevices(rows)
      setDeviceError(null)
      if (announce) {
        toast.success(`Found ${rows.length} device row${rows.length === 1 ? '' : 's'}`)
      }
    } catch (error) {
      setDevices([])
      setDeviceError(errorMessage(error))
      if (announce) {
        toast.error('Could not list devices', { description: errorMessage(error) })
      }
    }
  }

  useEffect(() => {
    void loadConfig()
    void loadDevices()
    void refreshHistory()
  }, [refreshHistory])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      }
      if ((event.ctrlKey || event.metaKey) && event.key === ',') {
        event.preventDefault()
        setActive('settings')
      }
      if (event.key === 'F1') {
        event.preventDefault()
        setActive('help')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="flex h-screen bg-background text-foreground">
      <aside className="flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
        <div className="flex items-center gap-2.5 px-5 pb-5 pt-5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary/30 to-primary/5 text-primary ring-1 ring-primary/25">
            <ShieldCheck className="size-4.5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight">V-Scanner</div>
            <div className="text-[11px] text-muted-foreground">Android auditing</div>
          </div>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-3 pb-4">
          {SECTION_GROUPS.map((group) => (
            <div key={group}>
              <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">
                {group}
              </div>
              <div className="space-y-0.5">
                {SECTIONS.filter((section) => section.group === group).map((section) => {
                  const isActive = section.id === active
                  return (
                    <button
                      key={section.id}
                      type="button"
                      data-section={section.id}
                      onClick={() => setActive(section.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={
                        'group relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] transition-all duration-150 ' +
                        (isActive
                          ? 'bg-gradient-to-r from-sidebar-accent to-sidebar-accent/40 text-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.03)]'
                          : 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground')
                      }
                    >
                      {isActive ? (
                        <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
                      ) : null}
                      <section.icon
                        className={
                          'size-4 transition-colors ' +
                          (isActive ? 'text-primary' : 'text-muted-foreground/80 group-hover:text-foreground')
                        }
                      />
                      <span className="truncate">{section.title}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-sidebar-border px-5 py-3 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <span
              className={
                'size-1.5 rounded-full ' +
                (STATUS_DOT[backendStatus?.state ?? 'stopped'] ?? STATUS_DOT.stopped)
              }
            />
            <span className="capitalize">engine {backendStatus?.state ?? 'unknown'}</span>
          </div>
          <div className="mt-1 truncate text-muted-foreground/70" title={backendStatus?.detail}>
            {backendStatus?.detail ?? 'waiting for the engine sidecar'}
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-4 border-b px-5">
          <div className="min-w-0">
            <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/70">
              V-Scanner / {current.group}
            </div>
            <div className="flex items-baseline gap-2">
              <h1 className="truncate text-[15px] font-semibold tracking-tight">{current.title}</h1>
              <p className="truncate text-[11px] text-muted-foreground">{current.subtitle}</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void loadDevices(true)}
                  className="gap-1.5"
                >
                  <RefreshCw className="size-3.5" />
                  Refresh
                </Button>
              </TooltipTrigger>
              <TooltipContent>Re-run adb devices</TooltipContent>
            </Tooltip>

            <Select
              value={selectedSerial ?? ''}
              onValueChange={(value) => selectSerial(value || null)}
              disabled={devices.length === 0}
            >
              <SelectTrigger className="h-8 w-64 text-xs">
                <SelectValue
                  placeholder={
                    deviceError
                      ? 'No device bridge configured'
                      : devices.length === 0
                        ? 'No devices attached'
                        : 'Select a device'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {devices.map((device) => (
                  <SelectItem key={device.serial} value={device.serial}>
                    <span className="mono text-xs">{device.serial}</span>
                    <Badge
                      variant={device.state === 'device' ? 'default' : 'muted'}
                      className="ml-2"
                    >
                      {device.state}
                    </Badge>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPaletteOpen(true)}
              className="gap-2 text-xs"
            >
              <CommandIcon className="size-3.5" />
              <kbd className="rounded border border-border/70 bg-background/40 px-1 text-[10px]">
                Ctrl K
              </kbd>
            </Button>
          </div>
        </header>

        <main className="relative min-h-0 flex-1 overflow-y-auto">
          <div className="pointer-events-none absolute inset-0 workbench-grid" />
          <div key={active} className="screen-in relative mx-auto w-full max-w-[1400px] p-5">
            {SCREENS[active]()}
          </div>
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onNavigate={setActive}
      />
    </div>
  )
}
