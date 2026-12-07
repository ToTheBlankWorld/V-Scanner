import {
  Activity,
  Cpu,
  FileText,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  Wifi,
} from 'lucide-react'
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
  const engineReady = backendStatus?.state === 'ready'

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
        title={
          <>
            Your device, audited <span className="text-primary">honestly</span>.
          </>
        }
        subtitle="Permissions, SDK age, cleartext endpoints and credential patterns over ADB. Redacted by construction, never phoned home, and explicit about what it could not verify."
        chips={
          <>
            <Badge variant="default" className="gap-1.5">
              <span
                className={
                  'size-1.5 rounded-full ' +
                  (engineReady ? 'bg-primary' : backendStatus?.state === 'error' ? 'bg-critical' : 'bg-warning')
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
