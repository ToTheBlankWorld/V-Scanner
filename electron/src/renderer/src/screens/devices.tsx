import {
  ListTree,
  RefreshCw,
  Smartphone,
  Square,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

import {
  EmptyState,
  ErrorNote,
  KeyValue,
  SectionCard,
  StateBadge,
} from '@renderer/components/common'
import { Button } from '@renderer/components/ui/button'
import { Input } from '@renderer/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@renderer/components/ui/input-group'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@renderer/components/ui/pagination'
import { Search } from 'lucide-react'
import { Progress } from '@renderer/components/ui/progress'
import { Switch } from '@renderer/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@renderer/components/ui/table'
import { invoke, errorMessage } from '@renderer/lib/api'
import { useAppStore } from '@renderer/lib/store'
import type { DeviceProfile } from '@renderer/lib/types'

const PAGE_SIZE = 50

export function DevicesScreen() {
  const devices = useAppStore((state) => state.devices)
  const selectedSerial = useAppStore((state) => state.selectedSerial)
  const selectSerial = useAppStore((state) => state.selectSerial)
  const inventory = useAppStore((state) => state.inventory)
  const setInventory = useAppStore((state) => state.setInventory)
  const activeJob = useAppStore((state) => state.activeJob)
  const progress = useAppStore((state) => state.progress)
  const terminal = useAppStore((state) => state.terminal)

  const [profile, setProfile] = useState<DeviceProfile | null>(null)
  const [includeSystem, setIncludeSystem] = useState(false)
  const search = useAppStore((state) => state.deviceSearch)
  const setSearch = useAppStore((state) => state.setDeviceSearch)
  const [page, setPage] = useState(0)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const listingActive = activeJob?.kind === 'app_listing'
  const selectedDevice = devices.find((row) => row.serial === selectedSerial)
  const actionable = selectedDevice?.state === 'device'

  useEffect(() => {
    setProfile(null)
    setError(null)
    if (!selectedSerial) return
    let cancelled = false
    setBusy('profile')
    invoke<DeviceProfile>('device.full_profile', { serial: selectedSerial })
      .then((result) => {
        if (!cancelled) setProfile(result)
      })
      .catch((caught) => {
        if (!cancelled) setError(errorMessage(caught))
      })
      .finally(() => {
        if (!cancelled) setBusy(null)
      })
    return () => {
      cancelled = true
    }
  }, [selectedSerial])

  useEffect(() => {
    if (terminal?.kind === 'app_listing') setPage(0)
  }, [terminal])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    if (!needle) return inventory
    return inventory.filter(
      (row) =>
        row.package_name.toLowerCase().includes(needle) ||
        row.label.toLowerCase().includes(needle),
    )
  }, [inventory, search])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount - 1)
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)

  const listingError =
    terminal?.kind === 'app_listing' && terminal.outcome === 'failed'
      ? String((terminal.error as { message?: string } | null)?.message ?? 'listing failed')
      : null

  async function startListing() {
    if (!selectedSerial) return
    setError(null)
    try {
      await invoke('apps.list.start', {
        serial: selectedSerial,
        include_system: includeSystem,
      })
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  async function cancelListing() {
    if (!selectedSerial) return
    try {
      await invoke('apps.list.cancel', { serial: selectedSerial })
      toast.info('Cancellation requested', {
        description: 'The listing stops at its next checkpoint.',
      })
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  function refreshDevices() {
    void invoke('devices.list')
      .then((rows) => useAppStore.getState().setDevices(rows as never))
      .catch((caught) => toast.error('Could not refresh devices', { description: errorMessage(caught) }))
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
      <div className="space-y-4">
        <SectionCard
          title="Attached devices"
          description="Only rows in state 'device' are usable."
          actions={
            <Button variant="ghost" size="icon" onClick={refreshDevices}>
              <RefreshCw className="size-3.5" />
            </Button>
          }
          bodyClassName="space-y-1.5"
        >
          {devices.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No devices reported. Connect a device with USB debugging on, and
              confirm the authorization prompt.
            </p>
          ) : (
            devices.map((device) => (
              <button
                key={device.serial}
                type="button"
                onClick={() => {
                  selectSerial(device.serial)
                  setInventory([])
                }}
                className={
                  'flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left transition-colors ' +
                  (device.serial === selectedSerial
                    ? 'border-primary/50 bg-primary/10'
                    : 'border-border/60 hover:bg-muted/60')
                }
              >
                <Smartphone className="size-4 text-muted-foreground" />
                <span className="mono min-w-0 flex-1 truncate text-xs">{device.serial}</span>
                <StateBadge state={device.state} />
              </button>
            ))
          )}
        </SectionCard>

        <SectionCard
          title="Device truth"
          description="getprop-safe facts; absent values stay unknown."
        >
          <ErrorNote message={error} />
          {!selectedSerial ? (
            <p className="text-xs text-muted-foreground">Select a device to inspect it.</p>
          ) : busy === 'profile' && !profile ? (
            <p className="text-xs text-muted-foreground">Reading device properties…</p>
          ) : profile ? (
            <div>
              <KeyValue label="Model" value={profile.is_emulator ? `${profile.model ?? 'unknown'} · emulator` : (profile.model ?? 'unknown')} />
              <KeyValue label="Manufacturer" value={profile.mfr ?? 'unknown'} />
              <KeyValue label="Android" value={profile.android ?? 'unknown'} />
              <KeyValue label="SDK" value={profile.sdk_int ?? 'unknown'} />
              <KeyValue label="Security patch" value={profile.patch ?? 'unknown'} />
              <KeyValue label="Build" value={profile.build_id ?? 'unknown'} />
              <KeyValue label="Kernel" value={profile.kernel ?? 'unknown'} />
              <KeyValue label="IP" value={profile.ip ?? 'unknown'} />
              <KeyValue label="MAC" value={profile.mac ?? 'unknown'} />
              <KeyValue label="Locale" value={profile.locale ?? 'unknown'} />
              <div className="mt-2 rounded-md border bg-muted/40 px-3 py-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Root status
                  </span>
                  <StateBadge state={profile.root_status ?? 'unknown'} />
                </div>
                {(profile.root_evidence ?? []).length > 0 ? (
                  <ul className="mono mt-1.5 space-y-0.5 text-[10px] leading-relaxed text-muted-foreground">
                    {(profile.root_evidence ?? []).map((line) => (
                      <li key={line}>· {line}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No profile could be read.</p>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Installed apps"
        description="One listing command; per-app detail is an explicit action."
        actions={
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <Switch
                checked={includeSystem}
                onCheckedChange={setIncludeSystem}
                disabled={listingActive}
              />
              System apps
            </label>
            {listingActive ? (
              <Button variant="destructive" size="sm" onClick={() => void cancelListing()}>
                <Square className="size-3.5" /> Cancel
              </Button>
            ) : (
              <Button size="sm" onClick={() => void startListing()} disabled={!actionable}>
                <ListTree className="size-3.5" /> List apps
              </Button>
            )}
          </div>
        }
      >
        {listingActive ? (
          <div className="mb-3 space-y-1.5">
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>{progress?.context || 'Listing packages…'}</span>
              <span>
                {progress
                  ? `${progress.current}${progress.total ? ` / ${progress.total}` : ''} ${progress.unit}`
                  : 'starting'}
              </span>
            </div>
            <Progress
              value={
                progress?.total ? Math.round((progress.current / progress.total) * 100) : undefined
              }
            />
          </div>
        ) : null}

        <ErrorNote message={listingError} />

        <div className="mb-3 flex items-center gap-2">
          <InputGroup className="h-8 max-w-xs">
            <InputGroupAddon align="inline-start">
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(0)
              }}
              placeholder="Filter by package or label…"
              className="text-xs"
            />
          </InputGroup>
          <span className="text-[11px] text-muted-foreground">
            {filtered.length} app{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        {inventory.length === 0 ? (
          <EmptyState
            icon={ListTree}
            title="No inventory loaded"
            description="Pick an authorized device and press List apps. The package names come straight from pm list packages."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Package</TableHead>
                  <TableHead>Label</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Target SDK</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.map((row) => (
                  <TableRow key={row.package_name}>
                    <TableCell className="mono text-xs">{row.package_name}</TableCell>
                    <TableCell className="text-xs">
                      {row.label}
                      {row.label_source !== 'exact' ? (
                        <span className="ml-1.5 text-[10px] text-muted-foreground">
                          ({row.label_source})
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-xs">
                      {row.is_system ? 'system' : 'third-party'}
                    </TableCell>
                    <TableCell className="text-xs">{row.target_sdk ?? 'unknown'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>
                Page {currentPage + 1} of {pageCount}
              </span>
              <Pagination className="mx-0 w-auto justify-end">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(event) => {
                        event.preventDefault()
                        setPage(currentPage - 1)
                      }}
                      className={
                        currentPage === 0 ? 'pointer-events-none opacity-40' : undefined
                      }
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(event) => {
                        event.preventDefault()
                        setPage(currentPage + 1)
                      }}
                      className={
                        currentPage >= pageCount - 1
                          ? 'pointer-events-none opacity-40'
                          : undefined
                      }
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          </>
        )}
      </SectionCard>
    </div>
  )
}
