import { Command } from 'cmdk'
import { FlaskConical, RefreshCw, Stethoscope } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { invoke, errorMessage } from '@renderer/lib/api'
import { SECTIONS, type SectionId } from '@renderer/lib/sections'
import { useAppStore } from '@renderer/lib/store'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onNavigate: (id: SectionId) => void
}

export function CommandPalette({ open, onOpenChange, onNavigate }: Props) {
  const [query, setQuery] = useState('')
  const setDevices = useAppStore((state) => state.setDevices)
  const selectedSerial = useAppStore((state) => state.selectedSerial)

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
      className="fixed left-1/2 top-[18%] z-50 w-full max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-2xl"
      overlayClassName="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px]"
    >
      <div className="flex items-center gap-2 border-b px-4">
        <Command.Input
          autoFocus
          placeholder="Jump to a section or run an action…"
          className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">esc</kbd>
      </div>
      <Command.List className="max-h-80 overflow-y-auto p-2">
        <Command.Empty className="px-3 py-6 text-center text-xs text-muted-foreground">
          No matching section or action.
        </Command.Empty>
        <Command.Group heading="Navigate" className="px-1 py-1 text-[11px] uppercase tracking-wider text-muted-foreground">
          {SECTIONS.map((section) => (
            <Command.Item
              key={section.id}
              value={`${section.title} ${section.subtitle}`}
              onSelect={() => run(() => onNavigate(section.id))}
              className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
            >
              <section.icon className="size-4 text-muted-foreground" />
              <span>{section.title}</span>
              <span className="ml-auto truncate text-[11px] text-muted-foreground">
                {section.subtitle}
              </span>
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="Actions" className="px-1 py-1 text-[11px] uppercase tracking-wider text-muted-foreground">
          <Command.Item
            value="refresh devices adb"
            onSelect={() => run(() => void refreshDevices())}
            className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
          >
            <RefreshCw className="size-4 text-muted-foreground" />
            Refresh device list
          </Command.Item>
          <Command.Item
            value="open demo data fixture"
            onSelect={() => run(() => onNavigate('demo'))}
            className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
          >
            <FlaskConical className="size-4 text-muted-foreground" />
            Open demo data
            {selectedSerial ? <span className="ml-auto text-[11px] text-muted-foreground">{selectedSerial}</span> : null}
          </Command.Item>
          <Command.Item
            value="doctor environment report"
            onSelect={() => run(() => onNavigate('doctor'))}
            className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
          >
            <Stethoscope className="size-4 text-muted-foreground" />
            Run Doctor report
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  )
}
