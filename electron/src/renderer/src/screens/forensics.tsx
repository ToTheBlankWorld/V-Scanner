import {
  FileSearch,
  FolderPlus,
  HardDrive,
  KeyRound,
  Loader2,
  Play,
  ShieldAlert,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import {
  EmptyState,
  ErrorNote,
  KeyValue,
  SectionCard,
  StateBadge,
} from '@renderer/components/common'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@renderer/components/ui/alert-dialog'
import { Button } from '@renderer/components/ui/button'
import { Checkbox } from '@renderer/components/ui/checkbox'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@renderer/components/ui/field'
import { Input } from '@renderer/components/ui/input'
import { Label } from '@renderer/components/ui/label'
import { Progress } from '@renderer/components/ui/progress'
import { Textarea } from '@renderer/components/ui/textarea'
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
import type { CaseManifest } from '@renderer/lib/types'
import { formatBytes } from '@renderer/lib/utils'

const SOURCES = ['databases', 'shared_prefs', 'files'] as const

export function ForensicsScreen() {
  const selectedSerial = useAppStore((state) => state.selectedSerial)
  const activeJob = useAppStore((state) => state.activeJob)
  const progress = useAppStore((state) => state.progress)
  const terminal = useAppStore((state) => state.terminal)

  const [manifest, setManifest] = useState<CaseManifest | null>(null)
  const [caseName, setCaseName] = useState('')
  const [caseNote, setCaseNote] = useState('')
  const [loadId, setLoadId] = useState('')
  const [packageName, setPackageName] = useState('')
  const [sources, setSources] = useState<Record<string, boolean>>({
    databases: true,
    shared_prefs: true,
    files: true,
  })
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')

  const forensicsActive = activeJob?.kind === 'forensics_op'
  const ready = Boolean(selectedSerial)

  // Fold a finished forensics job's manifest back into the screen; the
  // terminal event is immutable and arrives through the shared job stream.
  useEffect(() => {
    if (terminal?.kind !== 'forensics_op') return
    const result = terminal.result as Record<string, unknown> | null
    if (!result || typeof result !== 'object') return
    const candidate = (result.manifest ?? result) as CaseManifest
    if (candidate && typeof candidate === 'object' && 'case_id' in candidate) {
      setManifest(candidate)
    }
  }, [terminal])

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

  function createCase() {
    void run('create', async () => {
      const created = await invoke<CaseManifest>('forensics.case_create', {
        serial: selectedSerial,
        case_name: caseName.trim(),
        note: caseNote.trim(),
      })
      setManifest(created)
      setCaseName('')
      setCaseNote('')
      toast.success(`Case ${created.case_id} created`, {
        description: `Root status: ${created.root_status}`,
      })
    })
  }

  function loadCase() {
    void run('load', async () => {
      const loaded = await invoke<CaseManifest>('forensics.load_case', {
        case_id: loadId.trim(),
      })
      setManifest(loaded)
      toast.success(`Case ${loaded.case_id} loaded`)
    })
  }

  function startOp(op: string, kwargs: Record<string, unknown> = {}) {
    if (!manifest) {
      setError('Create or load a case first.')
      return
    }
    void run(op, async () => {
      await invoke('forensics.op', {
        serial: selectedSerial,
        op,
        kwargs: { case_id: manifest.case_id, ...kwargs },
      })
      toast.info(`Forensics op submitted: ${op}`)
    })
  }

  function extractAppData() {
    const chosen = SOURCES.filter((source) => sources[source])
    if (!packageName.trim()) {
      setError('Type the package to extract from.')
      return
    }
    if (chosen.length === 0) {
      setError('Choose at least one source directory.')
      return
    }
    startOp('extract_app_data', {
      package: packageName.trim(),
      sources: [...chosen],
    })
  }

  function wifiCleartext() {
    setConfirmOpen(false)
    startOp('wifi_cleartext', {
      confirmation: {
        reference: 'wifi_cleartext_psk',
        confirmed_at: new Date().toISOString(),
      },
    })
    setConfirmText('')
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Create a case" description="Case directory + manifest under the app-data root.">
          <div className="space-y-3">
          <FieldGroup className="gap-3">
            <Field>
              <FieldLabel htmlFor="case-name">Case name</FieldLabel>
              <Input
                id="case-name"
                value={caseName}
                onChange={(event) => setCaseName(event.target.value)}
                placeholder="e.g. pixel-audit-01"
                className="h-8 text-xs"
              />
              <FieldDescription>
                Letters, digits, dot, hyphen, underscore.
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="case-note">Note (optional)</FieldLabel>
              <Textarea
                id="case-note"
                value={caseNote}
                onChange={(event) => setCaseNote(event.target.value)}
                placeholder="Why this device, what to look for…"
                rows={2}
                className="text-xs"
              />
            </Field>
          </FieldGroup>
            <Button
              size="sm"
              onClick={createCase}
              disabled={busy !== null || !ready}
              className="w-full"
            >
              <FolderPlus className="size-3.5" /> Create case
            </Button>
          </div>
        </SectionCard>

        <SectionCard title="Load an existing case" description="Reopen by case id from the case store.">
          <div className="flex gap-2">
            <Input
              value={loadId}
              onChange={(event) => setLoadId(event.target.value)}
              placeholder="case id"
              className="mono h-8 text-xs"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={loadCase}
              disabled={busy !== null || !loadId.trim()}
            >
              <FileSearch className="size-3.5" /> Load
            </Button>
          </div>
        </SectionCard>
      </div>

      <ErrorNote message={error} />

      <SectionCard
        title="Active case"
        description="Every extraction appends honest status words to the manifest."
      >
        {!manifest ? (
          <EmptyState
            icon={HardDrive}
            title="No case open"
            description="Create or load a case to start collecting evidence. Nothing is extracted without a case."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <KeyValue label="Case" value={manifest.case_id} />
              <KeyValue label="Created" value={manifest.created_at.slice(0, 19).replace('T', ' ')} />
              <KeyValue label="Device" value={manifest.device_serial ?? 'unknown'} />
              <KeyValue label="Model" value={manifest.device_model ?? 'unknown'} />
              <KeyValue label="Android" value={manifest.android ?? 'unknown'} />
            </div>
            <div>
              <KeyValue
                label="Root status"
                value={<StateBadge state={manifest.root_status} />}
              />
              <KeyValue label="is_rooted (legacy)" value={String(manifest.is_rooted)} />
              <KeyValue label="Redaction" value={manifest.redaction_preset} />
              <KeyValue label="Files" value={manifest.files.length} />
              <KeyValue label="Extractions" value={manifest.extractions.length} />
            </div>
          </div>
        )}
      </SectionCard>

      <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
        <SectionCard
          title="Collect"
          description="Ops run as cancellable engine jobs with typed progress."
        >
          <div className="space-y-2">
            <Input
              value={packageName}
              onChange={(event) => setPackageName(event.target.value)}
              placeholder="package to extract, e.g. com.example.app"
              className="mono h-8 text-xs"
            />
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
              {SOURCES.map((source) => (
                <div key={source} className="flex items-center gap-1.5">
                  <Checkbox
                    id={`source-${source}`}
                    checked={sources[source]}
                    onCheckedChange={(checked) =>
                      setSources((current) => ({ ...current, [source]: checked === true }))
                    }
                  />
                  <Label htmlFor={`source-${source}`} className="cursor-pointer text-[11px]">
                    {source}
                  </Label>
                </div>
              ))}
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={extractAppData}
              disabled={forensicsActive || !manifest}
            >
              <Play className="size-3.5" /> Extract app data
            </Button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={() => startOp('system_logs')} disabled={forensicsActive || !manifest}>
              System logs
            </Button>
            <Button variant="outline" size="sm" onClick={() => startOp('installed_packages')} disabled={forensicsActive || !manifest}>
              Packages
            </Button>
            <Button variant="outline" size="sm" onClick={() => startOp('running_processes')} disabled={forensicsActive || !manifest}>
              Processes
            </Button>
            <Button variant="outline" size="sm" onClick={() => startOp('wifi_redacted')} disabled={forensicsActive || !manifest}>
              WiFi (redacted)
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="col-span-2 border-warning/40 text-warning"
              onClick={() => setConfirmOpen(true)}
              disabled={forensicsActive || !manifest}
            >
              <KeyRound className="size-3.5" /> WiFi cleartext (confirmed)
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="col-span-2"
              onClick={() => startOp('report')}
              disabled={forensicsActive || !manifest}
            >
              Generate case report
            </Button>
          </div>

          {forensicsActive ? (
            <div className="mt-3 space-y-1.5">
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>{progress?.context || 'Running forensics op…'}</span>
                <span>
                  {progress
                    ? `${progress.current}${progress.total ? ` / ${progress.total}` : ''} ${progress.unit}`
                    : 'starting'}
                </span>
              </div>
              <Progress
                value={progress?.total ? Math.round((progress.current / progress.total) * 100) : undefined}
              />
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Loader2 className="size-3 animate-spin" /> The job continues in the engine; this screen
                updates on its terminal event.
              </div>
            </div>
          ) : null}
        </SectionCard>

        <SectionCard
          title="Collected files"
          description="Byte-exact records with sha256 and byte counts."
          bodyClassName="px-0 pb-0"
        >
          {!manifest || manifest.files.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState
                icon={HardDrive}
                title="No files recorded"
                description="Extracted databases, preferences and files appear here with their hashes."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Case path</TableHead>
                  <TableHead>Kind</TableHead>
                  <TableHead>Bytes</TableHead>
                  <TableHead>SHA-256</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {manifest.files.map((file) => (
                  <TableRow key={`${file.case_relative_path}-${file.sha256}`}>
                    <TableCell className="mono max-w-[280px] truncate text-xs" title={file.case_relative_path}>
                      {file.case_relative_path}
                    </TableCell>
                    <TableCell className="text-xs">{file.kind}</TableCell>
                    <TableCell className="text-xs">{formatBytes(file.byte_count)}</TableCell>
                    <TableCell className="mono max-w-[180px] truncate text-[10px] text-muted-foreground" title={file.sha256}>
                      {file.sha256}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </SectionCard>
      </div>

      {manifest && manifest.extractions.length > 0 ? (
        <SectionCard title="Extraction log" description="Operation → honest status word">
          <div className="max-h-64 overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Operation</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {manifest.extractions.map(([operation, state], index) => (
                  <TableRow key={`${operation}-${index}`}>
                    <TableCell className="mono text-xs">{operation}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{state}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </SectionCard>
      ) : null}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-warning">
              <ShieldAlert className="size-4" /> Extract WiFi secrets in cleartext?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This writes a second file containing unredacted WiFi PSKs. The manifest records the
              explicit-unredacted preset. Type <span className="mono font-semibold">EXTRACT CLEARTEXT</span> to
              confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            value={confirmText}
            onChange={(event) => setConfirmText(event.target.value)}
            placeholder="EXTRACT CLEARTEXT"
            className="mono h-8 text-xs"
          />
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setConfirmOpen(false)}
              className="h-8 rounded-lg px-3 text-xs"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={confirmText !== 'EXTRACT CLEARTEXT'}
              onClick={wifiCleartext}
              className="h-8 rounded-lg bg-gradient-to-b from-destructive to-destructive/80 px-3 text-xs text-destructive-foreground hover:bg-destructive/90"
            >
              Extract cleartext
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
