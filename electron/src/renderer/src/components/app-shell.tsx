import {
  ChevronRight,
  Copy,
  Minus,
  Moon,
  RefreshCw,
  Search,
  Smartphone,
  Square,
  Sun,
  X,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import brandIconUrl from '../assets/vscanner-icon.png'

import { CommandPalette } from '@renderer/components/command-palette'
import { Badge } from '@renderer/components/ui/badge'
import { Button } from '@renderer/components/ui/button'
import { Kbd } from '@renderer/components/ui/kbd'
import { Spinner } from '@renderer/components/ui/spinner'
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
import { cn } from '@renderer/lib/utils'

// Lazy per-screen chunks: startup loads only the dashboard shell;
// each section's code arrives on first navigation (Suspense fallback).
const DashboardScreen = lazy(() =>
  import('@renderer/screens/dashboard').then((m) => ({ default: m.DashboardScreen })),
)
const DevicesScreen = lazy(() =>
  import('@renderer/screens/devices').then((m) => ({ default: m.DevicesScreen })),
)
const ScanScreen = lazy(() =>
  import('@renderer/screens/scan').then((m) => ({ default: m.ScanScreen })),
)
const ReportsScreen = lazy(() =>
  import('@renderer/screens/reports').then((m) => ({ default: m.ReportsScreen })),
)
const MonitoringScreen = lazy(() =>
  import('@renderer/screens/monitoring').then((m) => ({ default: m.MonitoringScreen })),
)
const ForensicsScreen = lazy(() =>
  import('@renderer/screens/forensics').then((m) => ({ default: m.ForensicsScreen })),
)
const MirroringScreen = lazy(() =>
  import('@renderer/screens/mirroring').then((m) => ({ default: m.MirroringScreen })),
)
const DemoScreen = lazy(() =>
  import('@renderer/screens/demo').then((m) => ({ default: m.DemoScreen })),
)
const DoctorScreen = lazy(() =>
  import('@renderer/screens/doctor').then((m) => ({ default: m.DoctorScreen })),
)
const SettingsScreen = lazy(() =>
  import('@renderer/screens/settings').then((m) => ({ default: m.SettingsScreen })),
)
const HelpScreen = lazy(() =>
  import('@renderer/screens/help').then((m) => ({ default: m.HelpScreen })),
)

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
  ready: 'bg-primary text-primary',
  starting: 'bg-warning text-warning animate-pulse',
  error: 'bg-critical text-critical',
  stopped: 'bg-muted-foreground/50 text-muted-foreground/50',
}

function windowControls() {
  return window.vscanner?.windowControls
}

/** Windows-style titlebar for the frameless window: a centred brand
 *  (the balanced position in a titlebar), context label on the left,
 *  real minimize / maximize / close at the right edge. The whole bar
 *  is the drag region; the centred brand itself is click-through. */
function TitleBar({ maximized }: { maximized: boolean }) {
  const controls = windowControls()
  const button =
    'no-drag flex h-11 w-12 items-center justify-center text-muted-foreground transition-colors duration-100 hover:bg-foreground/[0.07] hover:text-foreground active:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70'
  return (
    <div
      className="glass drag-region relative flex h-11 shrink-0 select-none items-center border-b border-sidebar-border"
      onDoubleClick={() => void controls?.toggleMaximize()}
    >
      <span className="ml-4 hidden text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70 lg:block">
        Android Auditing
      </span>
      <div className="pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2.5">
        <img
          src={brandIconUrl}
          alt=""
          className="size-6 rounded-[7px] shadow-[var(--shadow-card)] ring-1 ring-white/10"
        />
        <span className="text-[13px] font-semibold tracking-[0.01em]">V-Scanner</span>
        <span className="rounded-full border border-border bg-card/70 px-2 py-px text-[10px] font-medium text-muted-foreground">
          3.0 alpha
        </span>
      </div>
      <div className="relative z-10 ml-auto flex items-stretch self-stretch">
        <button
          type="button"
          aria-label="Minimize"
          className={button}
          onClick={() => void controls?.minimize()}
        >
          <Minus className="size-4" />
        </button>
        <button
          type="button"
          aria-label={maximized ? 'Restore' : 'Maximize'}
          className={button}
          onClick={() => void controls?.toggleMaximize()}
        >
          {maximized ? <Copy className="size-3.5" /> : <Square className="size-3.5" />}
        </button>
        <button
          type="button"
          aria-label="Close"
          className={cn(button, 'hover:!bg-[#e81123] hover:!text-white active:!bg-[#e81123]/80')}
          onClick={() => void controls?.close()}
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  )
}

export function AppShell() {
  const [active, setActive] = useState<SectionId>('dashboard')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [deviceError, setDeviceError] = useState<string | null>(null)
  const [maximized, setMaximized] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const navInnerRef = useRef<HTMLDivElement | null>(null)
  const navButtonRefs = useRef(new Map<SectionId, HTMLButtonElement>())
  const [navPill, setNavPill] = useState<{ top: number; height: number } | null>(null)
  const firstThemeRef = useRef(true)

  const backendStatus = useAppStore((state) => state.backendStatus)
  const devices = useAppStore((state) => state.devices)
  const selectedSerial = useAppStore((state) => state.selectedSerial)
  const theme = useAppStore((state) => state.theme)
  const setTheme = useAppStore((state) => state.setTheme)
  const zoom = useAppStore((state) => state.zoom)
  const motion = useAppStore((state) => state.motion)
  const setConfig = useAppStore((state) => state.setConfig)
  const setDevices = useAppStore((state) => state.setDevices)
  const selectSerial = useAppStore((state) => state.selectSerial)
  const refreshHistory = useAppStore((state) => state.refreshHistory)

  const current = sectionById(active)
  const selectedDevice = devices.find((row) => row.serial === selectedSerial) ?? null
  const actionableCount = devices.filter((row) => row.state === 'device').length
  const engineState = backendStatus?.state ?? 'stopped'

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.dataset.theme = theme
    // Cross-fade every surface on toggle (skipped on first paint).
    if (firstThemeRef.current) {
      firstThemeRef.current = false
      return
    }
    root.classList.add('theme-anim')
    const timer = window.setTimeout(() => root.classList.remove('theme-anim'), 450)
    return () => window.clearTimeout(timer)
  }, [theme])

  useEffect(() => {
    document.documentElement.style.zoom = String(zoom / 100)
  }, [zoom])

  useEffect(() => {
    document.documentElement.dataset.motion = motion
  }, [motion])

  /* Sliding selection pill behind the active nav item. */
  useEffect(() => {
    function measure() {
      const btn = navButtonRefs.current.get(active)
      if (!btn) return
      const next = { top: btn.offsetTop, height: btn.offsetHeight }
      setNavPill((prev) =>
        prev && prev.top === next.top && prev.height === next.height ? prev : next,
      )
    }
    const raf = window.requestAnimationFrame(measure)
    window.addEventListener('resize', measure)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', measure)
    }
  }, [active])

  /* Global click ripples on buttons/tabs. Direct DOM writes only. */
  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      const host = ((event.target as Element | null)?.closest?.(
        'button, [role="tab"]',
      ) ?? null) as HTMLElement | null
      if (!host || host.hasAttribute('disabled')) return
      const rect = host.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      host.classList.add('ripple-host')
      const ink = document.createElement('span')
      ink.className = 'ripple-ink'
      ink.setAttribute('aria-hidden', 'true')
      const diameter = Math.max(rect.width, rect.height) * 2.4
      ink.style.width = `${diameter}px`
      ink.style.height = `${diameter}px`
      ink.style.left = `${event.clientX - rect.left - diameter / 2}px`
      ink.style.top = `${event.clientY - rect.top - diameter / 2}px`
      host.appendChild(ink)
      const cleanup = (): void => {
        ink.remove()
        host.classList.remove('ripple-host')
      }
      ink.addEventListener('animationend', cleanup, { once: true })
      window.setTimeout(cleanup, 700)
    }

    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [])

  useEffect(() => {
    const controls = windowControls()
    if (!controls) return
    void controls
      .isMaximized()
      .then(setMaximized)
      .catch(() => undefined)
    return controls.onMaximizedChange(setMaximized)
  }, [])

  async function loadConfig() {
    try {
      setConfig(await invoke<ConfigSnapshot>('config.get'))
    } catch (error) {
      toast.error('Could not read configuration', { description: errorMessage(error) })
    }
  }

  async function loadDevices(announce = false) {
    setRefreshing(true)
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
    } finally {
      setRefreshing(false)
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
    <div className="flex h-screen flex-col bg-background text-foreground">
      <TitleBar maximized={maximized} />

      <div className="flex min-h-0 flex-1">
        <aside className="glass flex w-[252px] shrink-0 flex-col border-r border-sidebar-border">
          <nav className="flex-1 overflow-y-auto" aria-label="Sections">
            <div ref={navInnerRef} className="relative space-y-5 px-3 pb-3 pt-4">
              <div
                aria-hidden
                className="pointer-events-none absolute left-3 right-3 rounded-lg bg-sidebar-accent shadow-[var(--inset-hi)] transition-all duration-300 [transition-timing-function:cubic-bezier(0.34,1.3,0.64,1)]"
                style={
                  navPill
                    ? {
                        top: 0,
                        height: navPill.height,
                        transform: `translateY(${navPill.top}px)`,
                        opacity: 1,
                      }
                    : { top: 0, opacity: 0 }
                }
              />
            {SECTION_GROUPS.map((group) => (
              <div key={group}>
                <div className="px-2.5 pb-1.5 text-[11px] font-medium text-muted-foreground/80">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {SECTIONS.filter((section) => section.group === group).map((section) => {
                    const isActive = section.id === active
                    return (
                      <button
                        key={section.id}
                        ref={(el) => {
                          if (el) navButtonRefs.current.set(section.id, el)
                          else navButtonRefs.current.delete(section.id)
                        }}
                        type="button"
                        data-section={section.id}
                        onClick={() => setActive(section.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'group relative z-[1] flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left text-[13px] transition-all duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                          isActive
                            ? 'font-medium text-foreground'
                            : 'text-muted-foreground hover:bg-sidebar-accent/55 hover:text-foreground',
                        )}
                      >
                        <span
                          className={cn(
                            'flex size-6 shrink-0 items-center justify-center rounded-md transition-all duration-150',
                            isActive
                              ? 'glow-primary bg-primary/15 text-primary ring-1 ring-primary/25 dark:bg-primary/20'
                              : 'text-muted-foreground/80 group-hover:bg-foreground/[0.06] group-hover:text-foreground',
                          )}
                        >
                          <section.icon className="size-3.5" />
                        </span>
                        <span className="truncate">{section.title}</span>
                        <ChevronRight
                          aria-hidden
                          className={cn(
                            'ml-auto size-3.5 shrink-0 text-muted-foreground/60 transition-all duration-150',
                            isActive ? 'translate-x-0 opacity-100' : '-translate-x-1 opacity-0',
                          )}
                        />
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
            </div>
          </nav>

          <div className="space-y-2.5 border-t border-sidebar-border p-3">
            <button
              type="button"
              onClick={() => setActive('devices')}
              className="group relative w-full overflow-hidden rounded-xl border border-border/80 bg-card/70 p-3 text-left shadow-[var(--inset-hi)] transition-all duration-150 hover:border-ring/35 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-[0.99]"
            >
              <span className="hero-beam" aria-hidden />
              <div className="relative flex items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-info/12 text-info ring-1 ring-info/20 dark:bg-info/15">
                  <Smartphone className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="mono block truncate text-xs font-medium">
                    {selectedDevice ? selectedDevice.serial : 'No device selected'}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {deviceError
                      ? 'Device bridge unavailable'
                      : selectedDevice
                        ? `${selectedDevice.state} · ${actionableCount} ready`
                        : 'Open Devices to attach one'}
                  </span>
                </span>
                <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform duration-150 group-hover:translate-x-0.5" />
              </div>
            </button>

            <div className="flex items-center gap-2 px-1">
              <span
                className={cn(
                  'size-2 shrink-0 rounded-full',
                  STATUS_DOT[engineState] ?? STATUS_DOT.stopped,
                  engineState === 'ready' && 'live-dot bg-primary',
                )}
                aria-hidden
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-medium capitalize text-foreground">
                  Engine {engineState}
                </span>
                <span
                  className="block truncate text-[10px] text-muted-foreground/80"
                  title={backendStatus?.detail}
                >
                  {backendStatus?.detail ?? 'waiting for the engine sidecar'}
                </span>
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 shrink-0 rounded-lg"
                    aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  >
                    {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {theme === 'dark' ? 'Light theme' : 'Dark theme'}
                </TooltipContent>
              </Tooltip>
            </div>
            <p className="px-1 text-[10px] text-muted-foreground/70">
              Local only · no telemetry · no account
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="glass flex h-16 shrink-0 items-center gap-4 border-b border-border/70 px-6">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-muted-foreground">
                {current.group}
              </div>
              <div className="flex items-baseline gap-2.5">
                <h1 className="truncate text-base font-semibold tracking-tight">
                  {current.title}
                </h1>
                <p className="hidden max-w-md truncate text-xs text-muted-foreground xl:block">
                  {current.subtitle}
                </p>
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="hidden h-9 w-60 items-center gap-2 rounded-lg border border-input bg-background/60 px-3 text-xs text-muted-foreground shadow-[inset_0_1px_2px_rgb(0_0_0/0.04)] transition-all duration-150 hover:border-ring/35 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 lg:flex"
              >
                <Search className="size-3.5 shrink-0" />
                <span className="truncate">Jump to a section…</span>
                <Kbd className="ml-auto">Ctrl K</Kbd>
              </button>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void loadDevices(true)}
                    className="gap-1.5"
                    aria-label="Refresh device list"
                  >
                    {refreshing ? (
                      <Spinner className="size-3.5" />
                    ) : (
                      <RefreshCw className="size-3.5" />
                    )}
                    <span className="hidden xl:inline">Refresh</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Re-run adb devices</TooltipContent>
              </Tooltip>

              <Select
                value={selectedSerial ?? ''}
                onValueChange={(value) => selectSerial(value || null)}
                disabled={devices.length === 0}
              >
                <SelectTrigger className="h-9 w-52 text-xs xl:w-60">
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
            </div>
          </header>

          <main className="relative min-h-0 flex-1 overflow-y-auto">
            <div className="workbench-grid pointer-events-none absolute inset-0" aria-hidden />
            <div key={active} className="screen-in relative mx-auto w-full max-w-[1440px] p-6 lg:p-7">
              <Suspense
                fallback={
                  <div className="flex h-64 items-center justify-center gap-2 text-sm text-muted-foreground">
                    <Spinner className="size-4" />
                    Loading…
                  </div>
                }
              >
                {SCREENS[active]()}
              </Suspense>
            </div>
          </main>
        </div>
      </div>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onNavigate={setActive}
      />
    </div>
  )
}
