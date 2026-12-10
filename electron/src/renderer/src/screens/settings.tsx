import { CheckCircle2, FolderOpen, Radar, Save, ShieldQuestion } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { ErrorNote, KeyValue, SectionCard } from '@renderer/components/common'
import { Button } from '@renderer/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldLabel,
} from '@renderer/components/ui/field'
import { Input } from '@renderer/components/ui/input'
import { Spinner } from '@renderer/components/ui/spinner'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@renderer/components/ui/toggle-group'
import { Separator } from '@renderer/components/ui/separator'
import { invoke, errorMessage } from '@renderer/lib/api'
import { useAppStore } from '@renderer/lib/store'
import type { ConfigSnapshot } from '@renderer/lib/types'

export function SettingsScreen() {
  const config = useAppStore((state) => state.config)
  const setConfig = useAppStore((state) => state.setConfig)
  const zoom = useAppStore((state) => state.zoom)
  const setZoom = useAppStore((state) => state.setZoom)
  const motion = useAppStore((state) => state.motion)
  const setMotion = useAppStore((state) => state.setMotion)

  const [path, setPath] = useState(config?.adb_path ?? '')
  const [valid, setValid] = useState<boolean | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [appInfo, setAppInfo] = useState<Record<string, string>>({})

  useEffect(() => {
    setPath(config?.adb_path ?? '')
  }, [config])

  useEffect(() => {
    void window.vscanner.appInfo().then(setAppInfo).catch(() => setAppInfo({}))
  }, [])

  async function validate() {
    if (!path.trim()) {
      setValid(null)
      setError('Type a path first — there is nothing to validate.')
      return
    }
    setBusy('validate')
    setError(null)
    try {
      const result = await invoke<{ valid: boolean }>('config.validate_adb', {
        path: path.trim(),
      })
      setValid(result.valid)
    } catch (caught) {
      setValid(null)
      setError(errorMessage(caught))
    } finally {
      setBusy(null)
    }
  }

  async function detect() {
    setBusy('detect')
    setError(null)
    try {
      const result = await invoke<{
        candidates: { path: string; source: string; valid: boolean }[]
      }>('config.detect_adb')
      const first = result.candidates.find((c) => c.valid) ?? result.candidates[0]
      if (!first) {
        setValid(false)
        setError(
          'No ADB found in the usual SDK locations, PATH, or app tools. ' +
            'Install Android platform-tools, then Detect again or type the path.',
        )
        return
      }
      setPath(first.path)
      setValid(first.valid)
      toast.success(first.valid ? 'ADB detected' : 'ADB candidate found (not validated)', {
        description: `${first.path} · ${first.source}`,
      })
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(null)
    }
  }

  async function save() {
    setBusy('save')
    setError(null)
    try {
      const snapshot = await invoke<ConfigSnapshot>('config.save', {
        adb_path: path.trim() || null,
      })
      setConfig(snapshot)
      toast.success('Settings saved', {
        description: snapshot.adb_path ?? 'No ADB path stored.',
      })
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
      <SectionCard
        title="ADB executable"
        description="Absolute path to adb.exe (or a platform-tools directory). Stored in the engine config file."
      >
        <div className="space-y-3">
          <Field>
            <FieldLabel htmlFor="adb-path">ADB path</FieldLabel>
            <div className="flex gap-2">
              <Input
                id="adb-path"
                value={path}
                spellCheck={false}
                placeholder={'C:\\platform-tools\\adb.exe'}
                className="mono text-xs"
                onChange={(event) => {
                  setPath(event.target.value)
                  setValid(null)
                }}
              />
              <Button
                variant="outline"
                onClick={() => void detect()}
                disabled={busy !== null}
              >
                {busy === 'detect' ? (
                  <Spinner className="size-4" />
                ) : (
                  <Radar className="size-4" />
                )}
                Detect
              </Button>
              <Button
                variant="outline"
                onClick={() => void validate()}
                disabled={busy !== null}
              >
                {busy === 'validate' ? (
                  <Spinner className="size-4" />
                ) : (
                  <ShieldQuestion className="size-4" />
                )}
                {busy === 'validate' ? 'Validating…' : 'Validate'}
              </Button>
              <Button onClick={() => void save()} disabled={busy !== null}>
                {busy === 'save' ? <Spinner className="size-4" /> : <Save className="size-4" />}
                {busy === 'save' ? 'Saving…' : 'Save'}
              </Button>
            </div>
            <FieldDescription>
              Path to adb.exe, or the platform-tools folder containing it.
            </FieldDescription>
          </Field>

          {valid === true ? (
            <div className="flex items-center gap-2 text-xs text-primary">
              <CheckCircle2 className="size-4" /> The path launches a working adb
              executable.
            </div>
          ) : null}
          {valid === false ? (
            <div className="flex items-center gap-2 text-xs text-warning">
              <ShieldQuestion className="size-4" /> The path is not a launchable adb
              executable.
            </div>
          ) : null}
          <ErrorNote message={error} />

          <Separator />
          <div className="flex items-start gap-2 rounded-md border border-border/60 bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
            <FolderOpen className="mt-0.5 size-3.5 shrink-0" />
            Validation runs one <span className="mono">adb version</span> probe on
            explicit request only. Saving writes the config atomically; nothing is
            installed or downloaded here.
          </div>
        </div>
      </SectionCard>

      <div className="space-y-4">
        <SectionCard title="Stored configuration" description="What the engine reads right now">
          <KeyValue label="ADB path" value={config?.adb_path ?? 'not set'} />
          <KeyValue label="Schema" value={config ? `v${config.schema_version}` : 'unknown'} />
          <KeyValue label="State" value={config?.has_path ? 'configured' : 'first run'} />
        </SectionCard>

        <SectionCard title="Appearance" description="Display preferences, saved locally">
          <div className="space-y-4">
            <Field>
              <FieldLabel>Interface zoom</FieldLabel>
              <ToggleGroup
                type="single"
                value={String(zoom)}
                onValueChange={(value) => {
                  if (value) setZoom(Number(value) as 100 | 125 | 150)
                }}
                aria-label="Interface zoom"
              >
                {[100, 125, 150].map((value) => (
                  <ToggleGroupItem key={value} value={String(value)}>
                    {value}%
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <FieldDescription>Scales the whole workspace text and spacing.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel>Motion</FieldLabel>
              <ToggleGroup
                type="single"
                value={motion}
                onValueChange={(value) => {
                  if (value) setMotion(value as 'system' | 'reduce' | 'full')
                }}
                aria-label="Motion preference"
              >
                <ToggleGroupItem value="system">System</ToggleGroupItem>
                <ToggleGroupItem value="reduce">Reduced</ToggleGroupItem>
                <ToggleGroupItem value="full">Full</ToggleGroupItem>
              </ToggleGroup>
              <FieldDescription>
                Full keeps every animation; Reduced stills entrances and
                pulses; System follows your OS setting.
              </FieldDescription>
            </Field>
          </div>
        </SectionCard>

        <SectionCard title="Application" description="Build facts">
          <KeyValue label="Version" value={appInfo.version ?? 'unknown'} />
          <KeyValue label="Electron" value={appInfo.electron ?? 'unknown'} />
          <KeyValue label="Chromium" value={appInfo.chrome ?? 'unknown'} />
          <KeyValue label="Node" value={appInfo.node ?? 'unknown'} />
          <KeyValue label="Platform" value={appInfo.platform ?? 'unknown'} />
        </SectionCard>
      </div>
    </div>
  )
}
