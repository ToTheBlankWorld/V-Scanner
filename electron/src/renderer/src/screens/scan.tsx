import {
  Bug,
  ChevronDown,
  Play,
  ScanLine,
  Search,
  Square,
} from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  EmptyState,
  ErrorNote,
  SectionCard,
  SeverityBadge,
  StateBadge,
} from '@renderer/components/common'
import { Combobox } from '@renderer/components/combobox'
import { Button } from '@renderer/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@renderer/components/ui/collapsible'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@renderer/components/ui/input-group'
import { Progress } from '@renderer/components/ui/progress'
import { Switch } from '@renderer/components/ui/switch'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@renderer/components/ui/toggle-group'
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
import type { Finding } from '@renderer/lib/types'
import { severityRank } from '@renderer/lib/utils'

const SEVERITIES = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO']

export function ScanScreen() {
  const devices = useAppStore((state) => state.devices)
  const selectedSerial = useAppStore((state) => state.selectedSerial)
  const findings = useAppStore((state) => state.findings)
  const progress = useAppStore((state) => state.progress)
  const activeJob = useAppStore((state) => state.activeJob)
  const terminal = useAppStore((state) => state.terminal)
  const lastBundle = useAppStore((state) => state.lastBundle)
  const lastScanStatus = useAppStore((state) => state.lastScanStatus)
  const lastScanDiff = useAppStore((state) => state.lastScanDiff)
  const inventory = useAppStore((state) => state.inventory)

  const [includeSystem, setIncludeSystem] = useState(false)
  const [deep, setDeep] = useState(false)
  const [packageName, setPackageName] = useState('')
  const [severityFilter, setSeverityFilter] = useState('ALL')
  const search = useAppStore((state) => state.scanSearch)
  const setSearch = useAppStore((state) => state.setScanSearch)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const scanActive =
    activeJob?.kind === 'full_device_scan' || activeJob?.kind === 'single_app_scan'
  const deviceReady = devices.some(
    (row) => row.serial === selectedSerial && row.state === 'device',
  )
  const selected = findings.find((finding) => finding.id === selectedId) ?? null

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return findings
      .filter((finding) => severityFilter === 'ALL' || finding.severity === severityFilter)
      .filter(
        (finding) =>
          !needle ||
          finding.title.toLowerCase().includes(needle) ||
          (finding.app?.package_name ?? '').toLowerCase().includes(needle) ||
          finding.detail.toLowerCase().includes(needle),
      )
      .sort((a, b) => severityRank(a.severity) - severityRank(b.severity))
  }, [findings, severityFilter, search])

  const scanTerminal =
    terminal?.kind === 'full_device_scan' || terminal?.kind === 'single_app_scan'
      ? terminal
      : null

  async function startScan() {
    if (!selectedSerial) return
    setError(null)
    setSelectedId(null)
    try {
      await invoke('scan.start', {
        serial: selectedSerial,
        include_system: includeSystem,
        deep,
        package: packageName.trim() || null,
      })
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  async function cancelScan() {
    if (!selectedSerial) return
    try {
      await invoke('scan.cancel', { serial: selectedSerial })
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title="Scan target"
        description="Everything here is explicit: nothing scans until you press Start."
        actions={
          scanActive ? (
            <Button variant="destructive" size="sm" onClick={() => void cancelScan()}>
              <Square className="size-3.5" /> Cancel scan
            </Button>
          ) : (
            <Button size="sm" onClick={() => void startScan()} disabled={!deviceReady}>
              <Play className="size-3.5" /> Start scan
            </Button>
          )
        }
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-1.5">
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Device
            </div>
            <div className="mono truncate rounded-md border px-3 py-2 text-xs">
              {selectedSerial ?? 'none selected'}
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Package (blank = full device)
            </div>
            <Combobox
              options={inventory.map((app) => ({
                value: app.package_name,
                label: app.label,
                hint: app.package_name,
              }))}
              value={packageName}
              onValueChange={setPackageName}
              placeholder="com.example.app"
              searchPlaceholder="Search packages…"
              emptyText="No loaded inventory matches — Enter uses the typed name."
              disabled={scanActive}
              className="mono h-9 text-xs"
            />
          </div>
          <label className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
            <span className="text-xs">Include system apps</span>
            <Switch
              checked={includeSystem}
              onCheckedChange={setIncludeSystem}
              disabled={scanActive}
            />
          </label>
          <label className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
            <span className="text-xs">Deep scan (APK strings)</span>
            <Switch checked={deep} onCheckedChange={setDeep} disabled={scanActive} />
          </label>
        </div>

        {scanActive ? (
          <div className="mt-4 space-y-1.5">
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>{progress?.context || 'Scanning…'}</span>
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

        <div className="mt-3">
          <ErrorNote message={error} />
        </div>

        {scanTerminal ? (
          <div
            className={
              'mt-3 rounded-md border px-3 py-2 text-xs ' +
              (scanTerminal.outcome === 'succeeded'
                ? 'border-primary/40 bg-primary/10 text-primary'
                : scanTerminal.outcome === 'cancelled'
                  ? 'border-warning/40 bg-warning/10 text-warning'
                  : 'border-destructive/40 bg-destructive/10 text-destructive')
            }
          >
            <div className="flex items-center gap-2 font-medium">
              <StateBadge state={String(scanTerminal.outcome)} />
              {scanTerminal.outcome === 'succeeded'
                ? 'Scan finished.'
                : scanTerminal.outcome === 'cancelled'
                  ? 'Scan cancelled at a checkpoint.'
                  : 'Scan failed.'}
            </div>
            {scanTerminal.error ? (
              <div className="mt-1">
                {String((scanTerminal.error as { message?: string }).message ?? '')}
              </div>
            ) : null}
          </div>
        ) : null}
      </SectionCard>

      {lastScanDiff ? (
        <div className="rounded-xl border border-primary/30 bg-primary/[0.07] px-4 py-3 text-xs">
          <span className="font-medium text-primary">
            Since previous scan on {lastScanDiff.serial}:
          </span>{' '}
          <span className="tnum">
            +{lastScanDiff.added} new · {lastScanDiff.resolved} resolved ·{' '}
            {lastScanDiff.unchanged} unchanged
          </span>
        </div>
      ) : null}

      {lastBundle ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ['Apps scanned', lastBundle.summary.total_apps],
            ['Findings', lastBundle.summary.findings_total],
            ['High risk apps', lastBundle.summary.high_risk],
            ['Skipped apps', lastBundle.summary.skipped_apps.length],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl border bg-card px-4 py-3">
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                {label}
              </div>
              <div className="mt-1 text-2xl font-semibold leading-none">{value}</div>
            </div>
          ))}
        </div>
      ) : lastScanStatus ? (
        <div className="rounded-xl border bg-card px-4 py-3 text-xs text-muted-foreground">
          Last scan ended <span className="font-medium text-foreground">{lastScanStatus}</span>
          {' '}without a completed bundle to export.
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <SectionCard
          title="Findings"
          description="Streamed live from the engine, one typed event per finding."
          actions={
            <div className="flex items-center gap-2">
              <ToggleGroup
                type="single"
                value={severityFilter}
                onValueChange={(value) => {
                  if (value) setSeverityFilter(value)
                }}
                aria-label="Filter by severity"
              >
                {SEVERITIES.map((severity) => (
                  <ToggleGroupItem
                    key={severity}
                    value={severity}
                    title={severity === 'ALL' ? 'All severities' : severity}
                    className="px-2 text-[10px]"
                  >
                    {severity === 'ALL'
                      ? 'All'
                      : severity === 'CRITICAL'
                        ? 'Crit'
                        : severity === 'MEDIUM'
                          ? 'Med'
                          : severity}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <InputGroup className="h-8 w-40">
                <InputGroupAddon align="inline-start">
                  <Search />
                </InputGroupAddon>
                <InputGroupInput
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Filter…"
                  className="text-xs"
                />
              </InputGroup>
            </div>
          }
          bodyClassName="px-0 pb-0"
        >
          {findings.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState
                icon={ScanLine}
                title="No findings yet"
                description="Start a scan (or open Demo data) to stream typed findings here. Each row keeps its evidence and severity."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Severity</TableHead>
                  <TableHead>Finding</TableHead>
                  <TableHead>Package</TableHead>
                  <TableHead>Category</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((finding) => (
                  <TableRow
                    key={finding.id}
                    onClick={() => setSelectedId(finding.id)}
                    className={
                      'cursor-pointer ' +
                      (finding.id === selectedId ? 'bg-muted/70' : '')
                    }
                  >
                    <TableCell><SeverityBadge severity={finding.severity} /></TableCell>
                    <TableCell className="max-w-[280px] truncate text-xs">
                      {finding.title}
                    </TableCell>
                    <TableCell className="mono text-xs text-muted-foreground">
                      {finding.app?.package_name ?? 'device'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {finding.kind}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {filtered.length !== findings.length ? (
            <div className="border-t px-5 py-2 text-[11px] text-muted-foreground">
              Showing {filtered.length} of {findings.length} findings.
            </div>
          ) : null}
        </SectionCard>

        <SectionCard
          title="Finding detail"
          description="Evidence keeps its source and redacted excerpt."
        >
          {selected ? <FindingDetail finding={selected} /> : (
            <div className="flex flex-col items-center gap-2 py-8 text-center text-xs text-muted-foreground">
              <Bug className="size-6" />
              Select a finding to inspect its evidence.
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  )
}

function FindingDetail({ finding }: { finding: Finding }) {
  return (
    <div className="space-y-3">
      <div>
        <div className="flex items-center gap-2">
          <SeverityBadge severity={finding.severity} />
          <span className="text-[11px] text-muted-foreground">{finding.kind}</span>
        </div>
        <div className="mt-1.5 text-sm font-medium">{finding.title}</div>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{finding.detail}</p>
      </div>
      <div className="flex flex-wrap gap-1">
        <span className="mono rounded border bg-muted px-1.5 py-0.5 text-[10px]">
          {finding.app?.package_name ?? 'device-scope'}
        </span>
        {finding.tags.map((tag) => (
          <span key={tag} className="rounded border bg-muted px-1.5 py-0.5 text-[10px]">
            {tag}
          </span>
        ))}
      </div>
      <div>
        <div className="mb-1 text-[11px] uppercase tracking-wide text-muted-foreground">
          Evidence
        </div>
        <div className="space-y-1.5">
          {finding.evidence.map((evidence, index) => (
            <Collapsible
              key={index}
              className="rounded-md border bg-muted/30 px-2.5 py-2"
            >
              <CollapsibleTrigger asChild>
                <button
                  type="button"
                  className="group flex w-full items-center justify-between gap-2 text-left"
                >
                  <span className="text-[11px]">{evidence.description}</span>
                  <ChevronDown className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="mono mt-1 text-[10px] text-muted-foreground">
                  {evidence.kind} · {evidence.source}
                </div>
                {evidence.raw_excerpt ? (
                  <pre className="mono mt-1 whitespace-pre-wrap break-all text-[10px] text-muted-foreground">
                    {evidence.raw_excerpt}
                  </pre>
                ) : null}
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      </div>
      {finding.remediation.length > 0 ? (
        <div>
          <div className="mb-1 text-[11px] uppercase tracking-wide text-muted-foreground">
            Remediation
          </div>
          <ul className="space-y-1 text-xs">
            {finding.remediation.map((item, index) => (
              <li key={index} className="text-muted-foreground">
                · {item.recommendation}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
