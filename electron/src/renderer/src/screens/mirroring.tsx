import { MonitorPlay, Play, RefreshCw, Square } from 'lucide-react'
import { useEffect, useState } from 'react'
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
import { Progress } from '@renderer/components/ui/progress'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@renderer/components/ui/table'
import { Switch } from '@renderer/components/ui/switch'
import { invoke, errorMessage } from '@renderer/lib/api'
import { useAppStore } from '@renderer/lib/store'
import type { MirrorHandle, ToolStatus } from '@renderer/lib/types'

export function MirroringScreen() {
  const selectedSerial = useAppStore((state) => state.selectedSerial)
  const activeJob = useAppStore((state) => state.activeJob)
  const progress = useAppStore((state) => state.progress)
  const terminal = useAppStore((state) => state.terminal)

  const [status, setStatus] = useState<ToolStatus | null>(null)
  const [handles, setHandles] = useState<MirrorHandle[]>([])
  const [resolution, setResolution] = useState('1024')
  const [maxFps, setMaxFps] = useState('30')
  const [turnScreenOff, setTurnScreenOff] = useState(false)
  const [confirmScreenOff, setConfirmScreenOff] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const validated = status?.state === 'validated'
  const provisioning = activeJob?.kind === 'tool_provisioning'

  async function refreshStatus() {
    setBusy('status')
    setError(null)
    try {
      setStatus(await invoke<ToolStatus>('mirror.status'))
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(null)
    }
  }

  async function refreshHandles() {
    if (!selectedSerial) return
    try {
      setHandles(await invoke<MirrorHandle[]>('mirror.list', { serial: selectedSerial }))
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  useEffect(() => {
    void refreshStatus()
  }, [])

  useEffect(() => {
    if (terminal?.kind === 'tool_provisioning') void refreshStatus()
  }, [terminal])

  useEffect(() => {
    setHandles([])
    void refreshHandles()
  }, [selectedSerial])

  async function provisionScrcpy() {
    setBusy('provision')
    setError(null)
    try {
      await invoke('tools.provision', { tool: 'scrcpy' })
      toast.info('scrcpy provisioning started', {
        description: 'Download, checksum, extraction and validation run as an engine job.',
      })
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(null)
    }
  }

  async function launch() {
    if (!selectedSerial) return
    setBusy('launch')
    setError(null)
    try {
      const handle = await invoke<MirrorHandle>('mirror.launch', {
        serial: selectedSerial,
        options: {
          resolution: Number(resolution) || null,
          max_fps: Number(maxFps) || null,
          turn_screen_off: turnScreenOff,
          confirm_screen_off: confirmScreenOff,
        },
      })
      toast.success(`Mirror launched (pid ${handle.pid})`)
      await refreshHandles()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(null)
    }
  }

  async function stop(pid?: number) {
    if (!selectedSerial) return
    setBusy(`stop-${pid ?? 'all'}`)
    setError(null)
    try {
      const stopped = await invoke<{ stopped: number[] }>('mirror.stop', {
        serial: selectedSerial,
        pid: pid ?? null,
      })
      toast.info(
        stopped.stopped.length > 0
          ? `Stopped mirror process(es): ${stopped.stopped.join(', ')}`
          : 'Nothing was running to stop',
      )
      await refreshHandles()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
      <div className="space-y-4">
        <SectionCard
          title="scrcpy tool"
          description="Validated tools only; an unvalidated binary is refused."
          actions={
            <Button variant="ghost" size="icon" onClick={() => void refreshStatus()}>
              <RefreshCw className="size-3.5" />
            </Button>
          }
        >
          <KeyValue label="State" value={<StateBadge state={status?.state ?? 'unknown'} />} />
          <KeyValue label="Path" value={status?.path ?? 'not provisioned'} />
          {status?.notes.map((note) => (
            <div key={note} className="mt-1 text-[11px] text-muted-foreground">
              · {note}
            </div>
          ))}
          {provisioning ? (
            <div className="mt-2 space-y-1.5">
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>{progress?.context || 'Provisioning scrcpy…'}</span>
                <span>
                  {progress
                    ? `${progress.current}${progress.total ? ` / ${progress.total}` : ''} ${progress.unit}`
                    : 'starting'}
                </span>
              </div>
              <Progress
                value={
                  progress?.total
                    ? Math.round((progress.current / progress.total) * 100)
                    : undefined
                }
              />
            </div>
          ) : null}
          {!validated && !provisioning ? (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-md border border-warning/40 bg-warning/5 px-3 py-2">
              <span className="text-[11px] text-warning">
                {status?.state === 'not_found'
                  ? 'scrcpy is not installed in the tools directory.'
                  : 'scrcpy is present but failed its launch probe.'}
              </span>
              <Button
                size="sm"
                onClick={() =>
                  void (status?.state === 'not_found' ? provisionScrcpy() : refreshStatus())
                }
                disabled={busy !== null}
              >
                {status?.state === 'not_found' ? 'Provision scrcpy' : 'Re-validate'}
              </Button>
            </div>
          ) : null}
        </SectionCard>

        <SectionCard
          title="Mirror options"
          description="argv-only spawn; the screen-off change is device-mutating."
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="text-[11px] text-muted-foreground">Max resolution</span>
              <Input
                value={resolution}
                onChange={(event) => setResolution(event.target.value)}
                className="mono h-8 text-xs"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11px] text-muted-foreground">Max FPS</span>
              <Input
                value={maxFps}
                onChange={(event) => setMaxFps(event.target.value)}
                className="mono h-8 text-xs"
              />
            </label>
          </div>
          <label className="mt-3 flex items-center justify-between gap-3 rounded-md border px-3 py-2">
            <span className="text-xs">Turn device screen off</span>
            <Switch
              checked={turnScreenOff}
              onCheckedChange={(checked) => {
                setTurnScreenOff(checked)
                if (!checked) setConfirmScreenOff(false)
              }}
            />
          </label>
          {turnScreenOff ? (
            <label className="mt-2 flex items-center justify-between gap-3 rounded-md border border-warning/40 bg-warning/5 px-3 py-2">
              <span className="text-xs text-warning">
                I understand the screen is turned off
              </span>
              <Switch checked={confirmScreenOff} onCheckedChange={setConfirmScreenOff} />
            </label>
          ) : null}
          <Button
            className="mt-3 w-full"
            onClick={() => void launch()}
            disabled={!selectedSerial || !validated || busy !== null || (turnScreenOff && !confirmScreenOff)}
          >
            <Play className="size-3.5" /> Launch mirror
          </Button>
          <div className="mt-2">
            <ErrorNote message={error} />
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Mirror processes"
        description="Handles this application launched; other instances are invisible and never claimed."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void refreshHandles()} disabled={!selectedSerial}>
              <RefreshCw className="size-3.5" /> Refresh
            </Button>
            <Button variant="destructive" size="sm" onClick={() => void stop()} disabled={!selectedSerial}>
              <Square className="size-3.5" /> Stop all
            </Button>
          </div>
        }
        bodyClassName="px-0 pb-0"
      >
        {handles.length === 0 ? (
          <div className="px-5 pb-5">
            <EmptyState
              icon={MonitorPlay}
              title="No mirror handles"
              description={
                selectedSerial
                  ? 'Launch a mirror, then refresh. Exited processes keep their honest exit code visible.'
                  : 'Select a device first.'
              }
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PID</TableHead>
                <TableHead>Launched</TableHead>
                <TableHead>Running</TableHead>
                <TableHead>Exit code</TableHead>
                <TableHead>Command</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {handles.map((handle) => (
                <TableRow key={handle.pid}>
                  <TableCell className="mono text-xs">{handle.pid}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {handle.launched_at.replace('T', ' ').slice(0, 19)}
                  </TableCell>
                  <TableCell className="text-xs">
                    {handle.exit_code === null || handle.exit_code === undefined ? 'yes' : 'no'}
                  </TableCell>
                  <TableCell className="mono text-xs">
                    {handle.exit_code ?? '—'}
                  </TableCell>
                  <TableCell className="mono max-w-[260px] truncate text-[10px] text-muted-foreground">
                    {handle.command.join(' ')}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void stop(handle.pid)}
                      disabled={handle.exit_code !== null && handle.exit_code !== undefined}
                    >
                      Stop
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </SectionCard>
    </div>
  )
}
