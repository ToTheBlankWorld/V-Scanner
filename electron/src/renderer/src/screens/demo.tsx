import { FlaskConical, Play } from 'lucide-react'
import { useState } from 'react'

import {
  EmptyState,
  ErrorNote,
  SectionCard,
  SeverityBadge,
} from '@renderer/components/common'
import { Button } from '@renderer/components/ui/button'
import { invoke, errorMessage } from '@renderer/lib/api'
import type { ScanBundle } from '@renderer/lib/types'

export function DemoScreen() {
  const [bundle, setBundle] = useState<ScanBundle | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function loadDemo() {
    setBusy(true)
    setError(null)
    try {
      setBundle(await invoke<ScanBundle>('demo.bundle'))
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title="Deterministic demo dataset"
        description="Built in memory by the demo service. No device, transport or network is created."
        actions={
          <Button size="sm" onClick={() => void loadDemo()} disabled={busy}>
            <Play className="size-3.5" /> {busy ? 'Building…' : 'Load demo'}
          </Button>
        }
      >
        <div className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
          Demo data is labeled, not disguised: every finding carries a <span className="mono">[DEMO]</span> title
          and INFORMATIONAL severity. It demonstrates shapes, not a security verdict.
        </div>
        <div className="mt-3">
          <ErrorNote message={error} />
        </div>
      </SectionCard>

      {!bundle ? (
        <EmptyState
          icon={FlaskConical}
          title="No demo loaded"
          description="Press Load demo to build the deterministic fixture bundle. It never contacts a device."
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              ['Apps', bundle.summary.total_apps],
              ['Findings', bundle.summary.findings_total],
              ['Demo marker', bundle.summary.demo ? 'yes' : 'no'],
              ['Device contacted', bundle.summary.run?.device ? 'yes' : 'no'],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl border bg-card px-4 py-3">
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  {label}
                </div>
                <div className="mt-1 text-xl font-semibold leading-none">{String(value)}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {bundle.apps.map((result) => (
              <SectionCard
                key={result.app?.package_name ?? 'app'}
                title={result.app?.label ?? 'unknown app'}
                description={result.app?.package_name ?? 'unknown package'}
              >
                {result.findings.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No findings in this fixture app.</p>
                ) : (
                  <ul className="space-y-2">
                    {result.findings.map((finding) => (
                      <li key={finding.id} className="rounded-md border bg-muted/30 px-3 py-2">
                        <div className="flex items-center gap-2">
                          <SeverityBadge severity={finding.severity} />
                          <span className="text-xs font-medium">{finding.title}</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                          {finding.detail}
                        </p>
                        {finding.remediation.map((item, index) => (
                          <div key={index} className="mt-1 text-[11px] text-muted-foreground">
                            → {item.recommendation}
                          </div>
                        ))}
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
