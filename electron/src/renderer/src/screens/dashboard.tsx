import {
  Activity,
  Check,
  Cpu,
  FileText,
  History,
  Minus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  Wifi,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import {
  EmptyState,
  HeroBanner,
  KeyValue,
  SectionCard,
  StatCard,
  StateBadge,
} from '@renderer/components/common'
import { Badge } from '@renderer/components/ui/badge'
import { Button } from '@renderer/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@renderer/components/ui/table'
import { cn } from '@renderer/lib/utils'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@renderer/components/ui/pagination'
import { invoke, errorMessage } from '@renderer/lib/api'
import { useAppStore } from '@renderer/lib/store'
import type { DeviceRow } from '@renderer/lib/types'

/** Counts between values with an ease-out whenever the number changes
 *  (first mount counts up from zero). Reduced-motion safe. */
function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(value)
  const previous = useRef(0)

  useEffect(() => {
    const from = previous.current
    const to = value
    if (from === to) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(to)
      previous.current = to
      return
    }
    let raf = 0
    const start = performance.now()
    const duration = 650
    const tick = (now: number): void => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(from + (to - from) * eased))
      if (progress < 1) {
        raf = window.requestAnimationFrame(tick)
      } else {
        previous.current = to
      }
    }
    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [value])

  return <>{display}</>
}

export function DashboardScreen() {
  const backendStatus = useAppStore((state) => state.backendStatus)
  const config = useAppStore((state) => state.config)
  const devices = useAppStore((state) => state.devices)
  const selectedSerial = useAppStore((state) => state.selectedSerial)
  const history = useAppStore((state) => state.history)
  const lastBundle = useAppStore((state) => state.lastBundle)
  const lastScanStatus = useAppStore((state) => state.lastScanStatus)
  const setDevices = useAppStore((state) => state.setDevices)
  const refreshHistory = useAppStore((state) => state.refreshHistory)

  const actionable = devices.filter((row) => row.state === 'device')
  const engineReady = backendStatus?.state === 'ready'

  // Session readiness is derived only from live session facts — it is a
  // checklist of this app's own plumbing, never a device security score.
  const checks = [
    { icon: Cpu, label: 'Engine sidecar', state: engineReady ? 'ready' : 'not ready', ok: engineReady },
    {
      icon: Wifi,
      label: 'ADB path configured',
      state: config?.has_path ? 'configured' : 'not set',
      ok: Boolean(config?.has_path),
    },
    {
      icon: Smartphone,
      label: 'Authorized device ready',
      state: `${actionable.length} ready`,
      ok: actionable.length > 0,
    },
    {
      icon: History,
      label: 'Scan history recorded',
      state: `${history.length} record${history.length === 1 ? '' : 's'}`,
      ok: history.length > 0,
    },
  ]
  const passedChecks = checks.filter((check) => check.ok).length
  const RING_RADIUS = 34
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

  const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'] as const
  const SEVERITY_BAR: Record<string, string> = {
    CRITICAL: 'bg-critical',
    HIGH: 'bg-orange-500',
    MEDIUM: 'bg-warning',
    LOW: 'bg-info',
    INFO: 'bg-muted-foreground/60',
  }
  const severityCounts = SEVERITIES.map((severity) => ({
    severity,
    count:
      lastBundle?.apps.reduce(
        (sum, app) =>
          sum + app.findings.filter((finding) => finding.severity === severity).length,
        0,
      ) ?? 0,
  }))
  const findingsTotal = severityCounts.reduce((sum, row) => sum + row.count, 0)

  const [historyPage, setHistoryPage] = useState(0)
  const HISTORY_PAGE_SIZE = 8
  const historyPageCount = Math.max(1, Math.ceil(history.length / HISTORY_PAGE_SIZE))
  const safeHistoryPage = Math.min(historyPage, historyPageCount - 1)
  const pageRows = history.slice(
    safeHistoryPage * HISTORY_PAGE_SIZE,
    safeHistoryPage * HISTORY_PAGE_SIZE + HISTORY_PAGE_SIZE,
  )

  async function refreshDevices() {
    try {
      const rows = await invoke<DeviceRow[]>('devices.list')
      setDevices(rows)
      toast.success(`Found ${rows.length} device row${rows.length === 1 ? '' : 's'}`)
    } catch (error) {
      toast.error('Could not list devices', { description: errorMessage(error) })
    }
  }

  return (
    <div className="space-y-4">
      <HeroBanner
        eyebrow="Local-only Android auditing"
        title="Your device, audited honestly."
        subtitle="Permissions, SDK age, cleartext endpoints and credential patterns over ADB. Redacted by construction, never phoned home, and explicit about what it could not verify."
        chips={
          <>
            <Badge variant="default" className="gap-1.5">
              <span
                className={
                  'size-1.5 rounded-full ' +
                  (engineReady
                    ? 'live-dot bg-primary text-primary'
                    : backendStatus?.state === 'error'
                      ? 'bg-critical'
                      : 'bg-warning')
                }
              />
              Engine {backendStatus?.state ?? 'unknown'}
            </Badge>
            <Badge variant="outline" className="gap-1.5">
              <Smartphone className="size-3" /> {actionable.length} device
              {actionable.length === 1 ? '' : 's'} ready
            </Badge>
            <Badge
              variant={config?.has_path ? 'outline' : 'destructive'}
              className="gap-1.5"
            >
              <Wifi className="size-3" /> ADB {config?.has_path ? 'configured' : 'not configured'}
            </Badge>
          </>
        }
        actions={
          <Button size="sm" onClick={() => void refreshDevices()}>
            <RefreshCw className="size-3.5" /> Refresh devices
          </Button>
        }
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Cpu}
          label="Engine"
          value={backendStatus?.state ?? 'unknown'}
          hint={backendStatus?.detail ?? 'Python sidecar over JSON-RPC'}
          tone={engineReady ? 'primary' : backendStatus?.state === 'error' ? 'danger' : 'warning'}
        />
        <StatCard
          icon={Wifi}
          label="ADB bridge"
          value={config?.has_path ? 'configured' : 'not set'}
          hint={config?.adb_path ?? 'Open Settings to point at adb.exe'}
          tone={config?.has_path ? 'primary' : 'warning'}
        />
        <StatCard
          icon={Smartphone}
          label="Devices"
          value={`${actionable.length} ready`}
          hint={`${devices.length} attached · ${selectedSerial ?? 'none selected'}`}
          tone="info"
        />
        <StatCard
          icon={Activity}
          label="Last scan"
          value={lastScanStatus ?? 'none'}
          hint={
            lastBundle
              ? `${lastBundle.summary.findings_total} findings · ${lastBundle.summary.total_apps} apps`
              : 'No completed bundle this session'
          }
          tone={lastScanStatus === 'succeeded' ? 'primary' : lastScanStatus ? 'danger' : 'neutral'}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[400px_1fr]">
        <SectionCard
          title="Session readiness"
          description="Live plumbing checkpoints — not a device security score."
        >
          <div className="flex items-center gap-5">
            <div className="relative size-[92px] shrink-0" role="img" aria-label={`${passedChecks} of ${checks.length} readiness checks passed`}>
              <svg width="92" height="92" viewBox="0 0 92 92" className="-rotate-90">
                <defs>
                  <linearGradient id="readiness-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" />
                    <stop offset="100%" stopColor="var(--info)" />
                  </linearGradient>
                </defs>
                <circle
                  cx="46"
                  cy="46"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="var(--muted)"
                  strokeWidth="8"
                />
                <circle
                  cx="46"
                  cy="46"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="url(#readiness-grad)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={RING_CIRCUMFERENCE * (1 - passedChecks / checks.length)}
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="tnum text-lg font-semibold leading-none">
                  {passedChecks}/{checks.length}
                </span>
                <span className="mt-1 text-[10px] text-muted-foreground">checks</span>
              </div>
            </div>
            <ul className="min-w-0 flex-1 space-y-1">
              {checks.map((check) => (
                <li key={check.label} className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5">
                  <span
                    className={cn(
                      'flex size-6 shrink-0 items-center justify-center rounded-full ring-1',
                      check.ok
                        ? 'bg-primary/12 text-primary ring-primary/25 dark:bg-primary/15'
                        : 'bg-muted text-muted-foreground ring-border',
                    )}
                  >
                    {check.ok ? <Check className="size-3.5" /> : <Minus className="size-3.5" />}
                  </span>
                  <span className="truncate text-xs font-medium">{check.label}</span>
                  <span className="mono tnum ml-auto shrink-0 truncate text-[11px] text-muted-foreground">
                    {check.state}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </SectionCard>

        <SectionCard
          title="Findings by severity"
          description={
            lastBundle
              ? `Last completed scan this session · ${findingsTotal} findings across ${lastBundle.summary.total_apps} apps`
              : 'Finish a full-device scan and its severity mix appears here.'
          }
        >
          {lastBundle && findingsTotal > 0 ? (
            <div className="space-y-4">
              <div
                className="flex h-3 overflow-hidden rounded-full bg-muted shadow-[inset_0_1px_2px_rgb(0_0_0/0.08)]"
                role="img"
                aria-label={`Severity mix: ${severityCounts.map((row) => `${row.severity} ${row.count}`).join(', ')}`}
              >
                {severityCounts
                  .filter((row) => row.count > 0)
                  .map((row) => (
                    <div
                      key={row.severity}
                      className={cn('h-full transition-all duration-500', SEVERITY_BAR[row.severity])}
                      style={{ width: `${(row.count / findingsTotal) * 100}%` }}
                    />
                  ))}
              </div>
              <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                {severityCounts.map((row) => (
                  <div key={row.severity} className="flex items-center gap-2 text-xs">
                    <span className={cn('size-2 rounded-full', SEVERITY_BAR[row.severity])} aria-hidden />
                    <span className="font-medium">{row.severity}</span>
                    <span className="tnum mono ml-auto text-muted-foreground">
                      <AnimatedNumber value={row.count} />
                      <span className="text-muted-foreground/60">
                        {' '}
                        ({findingsTotal ? Math.round((row.count / findingsTotal) * 100) : 0}%)
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex h-[104px] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border/90 bg-muted/20 px-4 text-center">
              <p className="text-xs font-medium">No completed bundle this session</p>
              <p className="max-w-sm text-[11px] leading-relaxed text-muted-foreground">
                Run a full-device scan from Scan &amp; findings — counts stream from the real
                bundle, nothing is estimated.
              </p>
            </div>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <SectionCard
          title="Recent scan history"
          description="Counters only — the T-08 store never keeps findings text."
          actions={
            <Button variant="outline" size="sm" onClick={() => void refreshHistory()}>
              <RefreshCw className="size-3.5" /> Refresh
            </Button>
          }
          bodyClassName="px-0 pb-0"
        >
          {history.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState
                icon={FileText}
                title="No scans recorded yet"
                description="Finished scans append one counters-only record here. Run a scan from the Scan workspace."
              />
            </div>
          ) : (
            <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Kind</TableHead>
                  <TableHead>Device</TableHead>
                  <TableHead>Apps</TableHead>
                  <TableHead>Findings</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.map((entry) => (
                  <TableRow key={`${entry.finished_at_utc}-${entry.scan_id}`}>
                    <TableCell className="text-xs text-muted-foreground">
                      {entry.finished_at_utc.replace('T', ' ').replace('Z', '')}
                    </TableCell>
                    <TableCell className="text-xs">{entry.kind}</TableCell>
                    <TableCell className="mono text-xs">
                      {entry.device_serial ?? 'unknown'}
                    </TableCell>
                    <TableCell className="text-xs">{entry.total_apps}</TableCell>
                    <TableCell className="text-xs">{entry.findings_total}</TableCell>
                    <TableCell>
                      <StateBadge state={entry.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {history.length > HISTORY_PAGE_SIZE ? (
              <div className="border-t border-border/60 px-5 py-3">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        onClick={(event) => {
                          event.preventDefault()
                          setHistoryPage((page) => Math.max(0, page - 1))
                        }}
                        className={
                          safeHistoryPage === 0
                            ? 'pointer-events-none opacity-40'
                            : undefined
                        }
                      />
                    </PaginationItem>
                    {Array.from({ length: historyPageCount }, (_, index) => (
                      <PaginationItem key={index}>
                        <PaginationLink
                          href="#"
                          isActive={index === safeHistoryPage}
                          onClick={(event) => {
                            event.preventDefault()
                            setHistoryPage(index)
                          }}
                        >
                          {index + 1}
                        </PaginationLink>
                      </PaginationItem>
                    ))}
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(event) => {
                          event.preventDefault()
                          setHistoryPage((page) =>
                            Math.min(historyPageCount - 1, page + 1),
                          )
                        }}
                        className={
                          safeHistoryPage >= historyPageCount - 1
                            ? 'pointer-events-none opacity-40'
                            : undefined
                        }
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            ) : null}
            </>
          )}
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Session" description="What the app knows right now">
            <KeyValue
              label="Selected"
              value={
                selectedSerial
                  ? `${selectedSerial} (${devices.find((d) => d.serial === selectedSerial)?.state ?? 'unknown'})`
                  : 'none'
              }
            />
            <KeyValue label="Config" value={config?.has_path ? 'saved' : 'first run'} />
            <KeyValue label="Engine" value={backendStatus?.state ?? 'unknown'} />
            <KeyValue label="History" value={`${history.length} record(s)`} />
          </SectionCard>

          <SectionCard title="Boundaries" description="By design, not by omission">
            <ul className="space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">
              <li className="flex gap-2">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" /> No telemetry,
                account or cloud calls.
              </li>
              <li className="flex gap-2">
                <Smartphone className="mt-0.5 size-3.5 shrink-0 text-primary" /> Device work needs
                USB debugging and an authorized device.
              </li>
              <li className="flex gap-2">
                <Stethoscope className="mt-0.5 size-3.5 shrink-0 text-primary" /> Doctor reports
                environment facts only; it never installs anything.
              </li>
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  )
}
