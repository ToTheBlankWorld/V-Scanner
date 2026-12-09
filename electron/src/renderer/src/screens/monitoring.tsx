import {
  Activity,
  Camera,
  MapPin,
  Mic,
  Play,
  RefreshCw,
  Square,
} from 'lucide-react'
import { useState } from 'react'

import {
  EmptyState,
  ErrorNote,
  SectionCard,
  StateBadge,
} from '@renderer/components/common'
import { Button } from '@renderer/components/ui/button'
import { Progress } from '@renderer/components/ui/progress'
import { Slider } from '@renderer/components/ui/slider'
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
import type { HardwareSnapshot, SensorReading } from '@renderer/lib/types'

const CAPABILITIES = [
  { key: 'camera', label: 'Camera', icon: Camera },
  { key: 'microphone', label: 'Microphone', icon: Mic },
  { key: 'location', label: 'Location', icon: MapPin },
] as const

function observationVariant(state: string): 'default' | 'muted' | 'destructive' {
  if (state === 'observed_active') return 'destructive'
  if (state === 'not_observed') return 'muted'
  return 'default'
}

export function MonitoringScreen() {
  const selectedSerial = useAppStore((state) => state.selectedSerial)
  const sensors = useAppStore((state) => state.sensors)
  const hardware = useAppStore((state) => state.hardware)
  const activeJob = useAppStore((state) => state.activeJob)
  const logs = useAppStore((state) => state.logs)
  const setSensors = useAppStore((state) => state.setSensors)
  const setHardware = useAppStore((state) => state.setHardware)

  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [intervalS, setIntervalS] = useState(2)

  const sessionActive = activeJob?.kind === 'monitoring_session'
  const ready = Boolean(selectedSerial)

  async function run(what: string, action: () => Promise<void>) {
    setBusy(what)
    setError(null)
    try {
      await action()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(null)
    }
  }

  function readSensors() {
    void run('sensors', async () => {
      const rows = await invoke<SensorReading[]>('monitor.sensors_once', {
        serial: selectedSerial,
      })
      setSensors(rows)
    })
  }

  function pollHardware() {
    void run('hardware', async () => {
      const snapshot = await invoke<HardwareSnapshot>('monitor.hardware_once', {
        serial: selectedSerial,
      })
      setHardware(snapshot)
    })
  }

  function startSession() {
    void run('start', async () => {
      await invoke('monitor.start', { serial: selectedSerial, interval_s: intervalS })
    })
  }

  function stopSession() {
    void run('stop', async () => {
      await invoke('monitor.stop', { serial: selectedSerial })
    })
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title="Observation controls"
        description="Each action is one explicit host-side probe. Nothing watches continuously."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={readSensors} disabled={!ready || busy !== null}>
              <RefreshCw className="size-3.5" /> Sensors once
            </Button>
            <Button variant="outline" size="sm" onClick={pollHardware} disabled={!ready || busy !== null}>
              <Activity className="size-3.5" /> Hardware poll
            </Button>
            {sessionActive ? (
              <Button variant="destructive" size="sm" onClick={stopSession} disabled={busy !== null}>
                <Square className="size-3.5" /> Stop session
              </Button>
            ) : (
              <Button size="sm" onClick={startSession} disabled={!ready || busy !== null}>
                <Play className="size-3.5" /> Start session
              </Button>
            )}
          </div>
        }
      >
        {!ready ? (
          <p className="text-xs text-muted-foreground">
            Select an authorized device first (header selector).
          </p>
        ) : (
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className="mono">{selectedSerial}</span>
            {sessionActive ? (
              <span className="text-primary">· live session polling every {intervalS} s</span>
            ) : (
              <span>· idle</span>
            )}
          </div>
        )}
        <div className="mt-4 flex max-w-sm items-center gap-3">
          <span className="shrink-0 text-[11px] text-muted-foreground">Poll interval</span>
          <Slider
            min={1}
            max={10}
            step={0.5}
            value={[intervalS]}
            onValueChange={([value]) => setIntervalS(value)}
            disabled={!ready || sessionActive || busy !== null}
            aria-label="Poll interval in seconds"
          />
          <span className="mono tnum w-10 shrink-0 text-right text-[11px] text-muted-foreground">
            {intervalS} s
          </span>
        </div>
        {sessionActive ? <Progress className="mt-2" /> : null}
        <div className="mt-3">
          <ErrorNote message={error} />
        </div>
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-3">
        {CAPABILITIES.map((capability) => {
          const state = hardware?.[capability.key] ?? 'unknown'
          const evidence = (hardware?.evidence ?? []).filter(
            ([cap]) => cap === capability.key,
          )
          return (
            <SectionCard
              key={capability.key}
              title={capability.label}
              description="One poll · state comes from this capability's own output"
            >
              <div className="flex items-center justify-between">
                <capability.icon className="size-5 text-muted-foreground" />
                <StateBadge state={state} />
              </div>
              <div className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                {state === 'observed_active'
                  ? 'A documented activity marker matched in the device output.'
                  : state === 'not_observed'
                    ? 'The probe ran and matched nothing. This is not proof of inactivity.'
                    : 'The probe failed or its output was unparseable.'}
              </div>
              {evidence.length > 0 ? (
                <pre className="mono mt-2 max-h-24 overflow-auto whitespace-pre-wrap break-all rounded border bg-muted/40 p-2 text-[10px]">
                  {evidence.map(([, line]) => line).join('\n')}
                </pre>
              ) : null}
            </SectionCard>
          )
        })}
      </div>

      <SectionCard
        title="Sensor values"
        description="Only values the device actually reported; unavailable rows say why."
        bodyClassName="px-0 pb-0"
      >
        {sensors.length === 0 ? (
          <div className="px-5 pb-5">
            <EmptyState
              icon={Activity}
              title="No sensor read yet"
              description="Press Sensors once. A device that answers nothing produces one honest UNAVAILABLE row, never invented sensors."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sensor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Values</TableHead>
                <TableHead>Reason</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sensors.map((row, index) => (
                <TableRow key={`${row.name}-${index}`}>
                  <TableCell className="text-xs">{row.name}</TableCell>
                  <TableCell>
                    <span
                      className={
                        'inline-flex rounded-full border px-2 py-0.5 text-[10px] uppercase ' +
                        (row.status === 'available'
                          ? 'border-primary/40 bg-primary/10 text-primary'
                          : 'border-border bg-muted text-muted-foreground')
                      }
                    >
                      {row.status}
                    </span>
                  </TableCell>
                  <TableCell className="mono text-[10px] text-muted-foreground">
                    {row.values.join(' · ') || '—'}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {row.reason ?? '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </SectionCard>

      {logs.length > 0 ? (
        <SectionCard title="Session log" description="Engine log lane, redacted at the boundary">
          <pre className="mono max-h-52 overflow-auto whitespace-pre-wrap text-[10px] leading-relaxed text-muted-foreground">
            {logs.slice(-80).map((line) => `[${line.at}] ${line.level}: ${line.message}`).join('\n')}
          </pre>
        </SectionCard>
      ) : null}
    </div>
  )
}
