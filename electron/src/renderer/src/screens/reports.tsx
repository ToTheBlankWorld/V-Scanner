import { Download, FileJson, FileText, FileType2, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import {
  EmptyState,
  ErrorNote,
  SectionCard,
  StateBadge,
} from '@renderer/components/common'
import { Button } from '@renderer/components/ui/button'
import { Input } from '@renderer/components/ui/input'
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

export function ReportsScreen() {
  const lastBundle = useAppStore((state) => state.lastBundle)
  const lastScanStatus = useAppStore((state) => state.lastScanStatus)
  const history = useAppStore((state) => state.history)
  const terminal = useAppStore((state) => state.terminal)
  const refreshHistory = useAppStore((state) => state.refreshHistory)

  const [outputDir, setOutputDir] = useState('reports')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const exportTerminal = terminal?.kind === 'export' ? terminal : null
  const exported = exportTerminal?.result as
    | { ok: boolean; formats_written: Record<string, string>; error?: string | null }
    | undefined

  async function exportReports() {
    setBusy(true)
    setError(null)
    try {
      await invoke('reports.export', { output_dir: outputDir.trim() || 'reports' })
      toast.info('Export job submitted', {
        description: 'The terminal event will list every written file.',
      })
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title="Export the last completed scan"
        description="One bundle feeds HTML, JSON and text. Export is explicit and atomic."
        actions={
          <Button size="sm" onClick={() => void exportReports()} disabled={!lastBundle || busy}>
            <Download className="size-3.5" /> Export all formats
          </Button>
        }
      >
        <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
          <div className="space-y-1.5">
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Output directory
            </div>
            <Input
              value={outputDir}
              onChange={(event) => setOutputDir(event.target.value)}
              className="mono h-9 max-w-md text-xs"
            />
          </div>
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <FileText className="size-3.5" /> HTML
            <FileJson className="size-3.5" /> JSON
            <FileType2 className="size-3.5" /> text
          </div>
        </div>

        <div className="mt-3">
          <ErrorNote message={error} />
        </div>

        {!lastBundle ? (
          <p className="mt-3 text-xs text-muted-foreground">
            No completed bundle in this session
            {lastScanStatus ? ` (last scan: ${lastScanStatus})` : ''}. Run a full-device
            scan first.
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <StateBadge state={lastScanStatus ?? 'unknown'} />
            <span>{lastBundle.summary.total_apps} apps</span>
            <span>·</span>
            <span>{lastBundle.summary.findings_total} findings</span>
            <span>·</span>
            <span>generated in {Math.round(lastBundle.summary.generation_ms)} ms</span>
          </div>
        )}

        {exported ? (
          <div className="mt-3 rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-xs text-primary">
            <div className="font-medium">Export {exported.ok ? 'finished' : 'partially failed'}.</div>
            <ul className="mono mt-1 space-y-0.5 text-[10px]">
              {Object.entries(exported.formats_written ?? {}).map(([format, path]) => (
                <li key={format}>✓ {format}: {path}</li>
              ))}
            </ul>
            {exported.error ? <div className="mt-1 text-warning">{exported.error}</div> : null}
          </div>
        ) : null}
      </SectionCard>

      <SectionCard
        title="Scan history"
        description="Counters only: no findings text, no evidence, no device payload."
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
              title="Nothing recorded yet"
              description="Each finished scan appends one JSON record under the app-data history directory."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When (UTC)</TableHead>
                <TableHead>Kind</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Device</TableHead>
                <TableHead>Apps</TableHead>
                <TableHead>Findings</TableHead>
                <TableHead>Severities</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.map((entry) => {
                const counts = entry.severity_counts ?? {}
                return (
                  <TableRow key={`${entry.finished_at_utc}-${entry.scan_id}`}>
                    <TableCell className="text-xs text-muted-foreground">
                      {entry.finished_at_utc.replace('T', ' ').replace('Z', '')}
                    </TableCell>
                    <TableCell className="text-xs">{entry.kind}</TableCell>
                    <TableCell><StateBadge state={entry.status} /></TableCell>
                    <TableCell className="mono text-xs">
                      {entry.device_serial ?? 'unknown'}
                    </TableCell>
                    <TableCell className="text-xs">{entry.total_apps}</TableCell>
                    <TableCell className="text-xs">{entry.findings_total}</TableCell>
                    <TableCell className="mono text-[10px] text-muted-foreground">
                      c{counts.critical ?? 0} h{counts.high ?? 0} m{counts.medium ?? 0} l
                      {counts.low ?? 0} i{counts.info ?? 0}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </SectionCard>
    </div>
  )
}
