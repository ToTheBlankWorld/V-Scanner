import { Command } from 'cmdk'
import {
  ArrowRight,
  Bug,
  FlaskConical,
  Moon,
  Package,
  RefreshCw,
  Search,
  Smartphone,
  Stethoscope,
  Sun,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { invoke, errorMessage } from '@renderer/lib/api'
import { Kbd } from '@renderer/components/ui/kbd'
import { SECTIONS, type SectionId } from '@renderer/lib/sections'
import { useAppStore } from '@renderer/lib/store'
import { cn } from '@renderer/lib/utils'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onNavigate: (id: SectionId) => void
}

const ITEM =
  'group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors aria-selected:bg-accent aria-selected:text-accent-foreground'
const ICON_TILE =
  'flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground ring-1 ring-border transition-colors group-aria-selected:bg-primary/15 group-aria-selected:text-primary group-aria-selected:ring-primary/25'

export function CommandPalette({ open, onOpenChange, onNavigate }: Props) {
  const [query, setQuery] = useState('')
  const setDevices = useAppStore((state) => state.setDevices)
  const selectedSerial = useAppStore((state) => state.selectedSerial)
  const selectSerial = useAppStore((state) => state.selectSerial)
  const inventory = useAppStore((state) => state.inventory)
  const findings = useAppStore((state) => state.findings)
  const devices = useAppStore((state) => state.devices)
  const theme = useAppStore((state) => state.theme)
  const setTheme = useAppStore((state) => state.setTheme)
  const setDeviceSearch = useAppStore((state) => state.setDeviceSearch)
  const setScanSearch = useAppStore((state) => state.setScanSearch)

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  function run(action: () => void) {
    onOpenChange(false)
    action()
  }

  async function refreshDevices() {
    try {
      const rows = await invoke<never[]>('devices.list')
      setDevices(rows)
      toast.success(`Device list refreshed (${rows.length} row${rows.length === 1 ? '' : 's'})`)
    } catch (error) {
      toast.error('Could not list devices', { description: errorMessage(error) })
    }
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Command palette"
      value={query}
      onValueChange={setQuery}
      className="palette-pop fixed left-1/2 top-[14%] z-50 w-full max-w-2xl -translate-x-1/2 overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-[var(--shadow-pop)] ring-1 ring-foreground/[0.06]"
      overlayClassName="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm"
    >
      <div className="flex items-center gap-3 border-b px-4">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <Command.Input
          autoFocus
          placeholder="Jump to a section or run an action…"
          className="h-14 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/70"
        />
        <Kbd>esc</Kbd>
      </div>
      <Command.List className="max-h-[22rem] overflow-y-auto p-2">
        <Command.Empty className="px-3 py-8 text-center text-sm text-muted-foreground">
          No matching section or action.
        </Command.Empty>
        <Command.Group
          heading="Navigate"
          className="px-1 py-1.5 text-[11px] font-medium text-muted-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1.5"
        >
          {SECTIONS.map((section) => (
            <Command.Item
              key={section.id}
              value={`${section.title} ${section.subtitle}`}
              onSelect={() => run(() => onNavigate(section.id))}
              className={ITEM}
            >
              <span className={ICON_TILE}>
                <section.icon className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{section.title}</span>
                <span className="block truncate text-[11px] text-muted-foreground">
                  {section.subtitle}
                </span>
              </span>
              <ArrowRight
                className="ml-auto size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-aria-selected:opacity-100"
                aria-hidden
              />
            </Command.Item>
          ))}
        </Command.Group>
        {devices.length > 0 ? (
          <Command.Group
            heading="Devices"
            className="px-1 py-1.5 text-[11px] font-medium text-muted-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1.5"
          >
            {devices.slice(0, 6).map((device) => (
              <Command.Item
                key={device.serial}
                value={`device ${device.serial} ${device.state}`}
                onSelect={() =>
                  run(() => {
                    selectSerial(device.serial)
                    onNavigate('devices')
                  })
                }
                className={ITEM}
              >
                <span className={ICON_TILE}>
                  <Smartphone className="size-4" />
                </span>
                <span className="mono min-w-0 truncate text-xs">{device.serial}</span>
                <span className="ml-auto text-[11px] capitalize text-muted-foreground">
                  {device.state}
                </span>
              </Command.Item>
            ))}
          </Command.Group>
        ) : null}
        {inventory.length > 0 ? (
          <Command.Group
            heading="Apps"
            className="px-1 py-1.5 text-[11px] font-medium text-muted-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1.5"
          >
            {inventory.slice(0, 8).map((app) => (
              <Command.Item
                key={app.package_name}
                value={`app ${app.label} ${app.package_name}`}
                onSelect={() =>
                  run(() => {
                    setDeviceSearch(app.package_name)
                    onNavigate('devices')
                  })
                }
                className={ITEM}
              >
                <span className={ICON_TILE}>
                  <Package className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-medium">{app.label}</span>
                  <span className="mono block truncate text-[10px] text-muted-foreground">
                    {app.package_name}
                  </span>
                </span>
              </Command.Item>
            ))}
          </Command.Group>
        ) : null}
        {findings.length > 0 ? (
          <Command.Group
            heading="Findings"
            className="px-1 py-1.5 text-[11px] font-medium text-muted-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1.5"
          >
            {findings.slice(0, 8).map((finding) => (
              <Command.Item
                key={finding.id}
                value={`finding ${finding.title} ${finding.app?.package_name ?? ''} ${finding.severity}`}
                onSelect={() =>
                  run(() => {
                    setScanSearch(finding.title)
                    onNavigate('scan')
                  })
                }
                className={ITEM}
              >
                <span className={ICON_TILE}>
                  <Bug className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium">{finding.title}</span>
                  <span className="mono block truncate text-[10px] text-muted-foreground">
                    {finding.app?.package_name ?? 'device-scope'}
                  </span>
                </span>
                <span className="ml-auto shrink-0 text-[10px] font-semibold text-muted-foreground">
                  {finding.severity}
                </span>
              </Command.Item>
            ))}
          </Command.Group>
        ) : null}
        <Command.Group
          heading="Actions"
          className="px-1 py-1.5 text-[11px] font-medium text-muted-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1.5"
        >
          <Command.Item
            value="toggle theme light dark appearance"
            onSelect={() => run(() => setTheme(theme === 'dark' ? 'light' : 'dark'))}
            className={ITEM}
          >
            <span className={ICON_TILE}>
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </span>
            <span className="font-medium">
              Toggle {theme === 'dark' ? 'light' : 'dark'} theme
            </span>
          </Command.Item>
          <Command.Item
            value="refresh devices adb"
            onSelect={() => run(() => void refreshDevices())}
            className={ITEM}
          >
            <span className={ICON_TILE}>
              <RefreshCw className="size-4" />
            </span>
            <span className="font-medium">Refresh device list</span>
            <span className="ml-auto text-[11px] text-muted-foreground">adb devices</span>
          </Command.Item>
          <Command.Item
            value="open demo data fixture"
            onSelect={() => run(() => onNavigate('demo'))}
            className={ITEM}
          >
            <span className={ICON_TILE}>
              <FlaskConical className="size-4" />
            </span>
            <span className="font-medium">Open demo data</span>
            {selectedSerial ? (
              <span className="mono ml-auto truncate text-[11px] text-muted-foreground">
                {selectedSerial}
              </span>
            ) : null}
          </Command.Item>
          <Command.Item
            value="doctor environment report"
            onSelect={() => run(() => onNavigate('doctor'))}
            className={ITEM}
          >
            <span className={ICON_TILE}>
              <Stethoscope className="size-4" />
            </span>
            <span className="font-medium">Run Doctor report</span>
            <span className="ml-auto text-[11px] text-muted-foreground">read-only</span>
          </Command.Item>
        </Command.Group>
      </Command.List>
      <div className="flex items-center gap-4 border-t px-4 py-2.5 text-[11px] text-muted-foreground">
        <span className={cn('flex items-center gap-1.5')}>
          <Kbd>↑↓</Kbd> navigate
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>↵</Kbd> open
        </span>
        <span className="ml-auto">Local only — palette never leaves the app</span>
      </div>
    </Command.Dialog>
  )
}
