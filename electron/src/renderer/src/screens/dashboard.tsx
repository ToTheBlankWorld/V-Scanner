import {
  Activity,
  FileText,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Stethoscope,
} from 'lucide-react'
import { toast } from 'sonner'

import {
  EmptyState,
  KeyValue,
  SectionCard,
  StateBadge,
} from '@renderer/components/common'
import { Button } from '@renderer/components/ui/button'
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
import type { DeviceRow } from '@renderer/lib/types'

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
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SectionCard title="Engine" description="Python sidecar over JSON-RPC">
          <div className="flex items-center gap-2">
            <span
              className={
                'size-2 rounded-full ' +
                (backendStatus?.state === 'ready'
                  ? 'bg-primary'
                  : backendStatus?.state === 'error'
                    ? 'bg-critical'
                    : 'bg-warning')
              }
            />
            <span className="text-sm font-medium capitalize">
              {backendStatus?.state ?? 'unknown'}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
            {backendStatus?.detail ?? 'No status received yet.'}
          </p>
        </SectionCard>

        <SectionCard title="ADB bridge" description="Saved executable path">
          <div className="mono truncate text-xs">
            {config?.adb_path ?? 'not configured'}
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground">
            {config?.has_path
              ? 'Saved configuration is present.'
              : 'Open Settings to point at adb.exe.'}
          </div>
        </SectionCard>

        <SectionCard title="Devices" description="Only 'device' rows are actionable">
          <div className="flex items-end gap-2">
            <span className="text-2xl font-semibold leading-none">{actionable.length}</span>
            <span className="pb-0.5 text-[11px] text-muted-foreground">
              of {devices.length} attached
            </span>
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground">
            {selectedSerial ? `Selected: ${selectedSerial}` : 'Nothing selected yet.'}
          </div>
        </SectionCard>

        <SectionCard title="Last scan" description="This session only">
          <div className="flex items-center gap-2">
            <StateBadge state={lastScanStatus ?? 'none'} />
            {lastBundle ? (
              <span className="text-[11px] text-muted-foreground">
                {lastBundle.summary.findings_total} findings · {lastBundle.summary.total_apps} apps
              </span>
            ) : null}
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground">
            {lastBundle
              ? 'A finished bundle is available on Reports.'
              : 'No completed scan bundle in this session.'}
          </div>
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
                {history.slice(0, 8).map((entry) => (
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
          )}
        </SectionCard>

        <div className="space-y-4">
          <SectionCard
            title="Quick actions"
            description="Nothing runs on its own."
          >
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" size="sm" onClick={() => void refreshDevices()}>
                <RefreshCw className="size-3.5" /> Devices
              </Button>
              <Button variant="secondary" size="sm" onClick={() => void refreshHistory()}>
                <Activity className="size-3.5" /> History
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="Session" description="What the app knows right now">
            <KeyValue label="Selected" value={selectedDeviceLabel(selectedSerial, devices)} />
            <KeyValue label="Config" value={config?.has_path ? 'saved' : 'first run'} />
            <KeyValue label="Engine" value={backendStatus?.state ?? 'unknown'} />
            <KeyValue label="History" value={`${history.length} record(s)`} />
          </SectionCard>

          <SectionCard title="Boundaries" description="By design, not by omission">
            <ul className="space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">
              <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" /> No telemetry, account or cloud calls.</li>
              <li className="flex gap-2"><Smartphone className="mt-0.5 size-3.5 shrink-0 text-primary" /> Device work needs USB debugging and an authorized device.</li>
              <li className="flex gap-2"><Stethoscope className="mt-0.5 size-3.5 shrink-0 text-primary" /> Doctor reports environment facts only; it never installs anything.</li>
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  )
}

function selectedDeviceLabel(serial: string | null, devices: DeviceRow[]): string {
  if (!serial) return 'none'
  const row = devices.find((device) => device.serial === serial)
  return row ? `${serial} (${row.state})` : serial
}
