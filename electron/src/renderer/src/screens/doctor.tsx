import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'

import { ErrorNote, SectionCard, StateBadge } from '@renderer/components/common'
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
import type { DoctorReport } from '@renderer/lib/types'

export function DoctorScreen() {
  const [report, setReport] = useState<DoctorReport | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function run() {
    setBusy(true)
    setError(null)
    try {
      setReport(await invoke<DoctorReport>('doctor.report'))
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    void run()
  }, [])

  return (
    <div className="space-y-4">
      <SectionCard
        title="Environment report"
        description="Read-only: the Doctor reports facts and never installs anything."
        actions={
          <Button variant="outline" size="sm" onClick={() => void run()} disabled={busy}>
            <RefreshCw className="size-3.5" /> {busy ? 'Checking…' : 'Re-run'}
          </Button>
        }
      >
        <ErrorNote message={error} />
        {report ? (
          <div className="space-y-4">
            <div className="rounded-md border bg-muted/40 px-3 py-2">
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                Interpreter
              </div>
              <div className="mono mt-0.5 text-xs">{report.python_version}</div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-medium">Runtime packages</div>
              <div className="grid gap-1.5 sm:grid-cols-3">
                {report.packages.map((pkg) => (
                  <div
                    key={pkg.name}
                    className="flex items-center justify-between rounded-md border px-3 py-2 text-xs"
                  >
                    <span className="mono">{pkg.name}</span>
                    {pkg.installed ? (
                      <span className="flex items-center gap-1 text-primary">
                        <CheckCircle2 className="size-3.5" /> present
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-destructive">
                        <XCircle className="size-3.5" /> missing
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-medium">Tools</div>
              {report.tools.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">
                  No tool status was requested by this report.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tool</TableHead>
                      <TableHead>State</TableHead>
                      <TableHead>Path</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report.tools.map((tool) => (
                      <TableRow key={tool.tool}>
                        <TableCell className="mono text-xs">{tool.tool}</TableCell>
                        <TableCell><StateBadge state={tool.state} /></TableCell>
                        <TableCell className="mono text-xs text-muted-foreground">
                          {tool.path ?? 'not provisioned'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>

            {report.notes.length > 0 ? (
              <ul className="space-y-1 text-[11px] text-muted-foreground">
                {report.notes.map((note) => (
                  <li key={note}>· {note}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : !error ? (
          <div className="text-xs text-muted-foreground">Collecting environment facts…</div>
        ) : null}
      </SectionCard>
    </div>
  )
}
