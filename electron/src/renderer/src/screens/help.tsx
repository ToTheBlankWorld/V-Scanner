import { Keyboard, ShieldCheck, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'

import { SectionCard } from '@renderer/components/common'

const SHORTCUTS: [string, string][] = [
  ['Ctrl + K', 'Open the command palette'],
  ['Ctrl + ,', 'Jump to Settings'],
  ['F1', 'Open this help screen'],
  ['Esc', 'Close the palette or an open dialog'],
  ['Tab / arrows', 'Move through controls'],
]

const BOUNDARIES: [string, string][] = [
  ['Local only', 'No telemetry, no account, no cloud calls. The only network access is an explicit tool download.'],
  ['Unverified is not clean', 'A check that did not run is reported as UNVERIFIED with a reason.'],
  ['Unknown is a value', 'Missing device properties render as unknown; nothing plausible is invented.'],
  ['Secrets are redacted', 'Credential matches keep their location, never their value.'],
  ['Absence is not innocence', 'A probe reports NOT_OBSERVED; monitoring says it polled, not that it watches continuously.'],
  ['Destructive actions are gated', 'Uninstall, force-stop and cleartext WiFi exports require an explicit confirmation token.'],
]

export function HelpScreen() {
  const [appInfo, setAppInfo] = useState<Record<string, string>>({})

  useEffect(() => {
    void window.vscanner.appInfo().then(setAppInfo).catch(() => setAppInfo({}))
  }, [])

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <SectionCard title="Keyboard shortcuts" description="The whole app is reachable without a mouse">
        <div className="divide-y divide-border/60">
          {SHORTCUTS.map(([keys, what]) => (
            <div key={keys} className="flex items-center justify-between gap-3 py-2">
              <span className="mono rounded border bg-muted px-1.5 py-0.5 text-[11px]">{keys}</span>
              <span className="text-xs text-muted-foreground">{what}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
          <Keyboard className="size-3.5" /> Shortcuts are global and never depend on
          which screen is open.
        </div>
      </SectionCard>

      <SectionCard title="What this app will and will not claim" description="Honesty rules enforced by the engine">
        <div className="space-y-2.5">
          {BOUNDARIES.map(([title, text]) => (
            <div key={title} className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <div className="text-xs font-medium">{title}</div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Surfaces" description="One engine, three ways in">
        <ul className="space-y-2 text-xs text-muted-foreground">
          <li><span className="font-medium text-foreground">Electron desktop</span> — this app; talks to the engine through a JSON-RPC sidecar.</li>
          <li><span className="font-medium text-foreground">Terminal UI</span> — Textual app (<span className="mono">vscanner-tui</span>), keyboard-first.</li>
          <li><span className="font-medium text-foreground">Menu CLI</span> — legacy-compatible flow (<span className="mono">python cli/main.py</span>).</li>
        </ul>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
          <WifiOff className="size-3.5" /> All three work offline against a USB-attached device.
        </div>
      </SectionCard>

      <SectionCard title="About" description="Build information">
        <div className="grid grid-cols-2 gap-x-6">
          {Object.entries(appInfo).map(([key, value]) => (
            <div key={key} className="flex justify-between border-b border-border/50 py-1.5 text-xs">
              <span className="capitalize text-muted-foreground">{key}</span>
              <span className="mono">{value}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          V-Scanner is MIT licensed. Documentation and the alpha release record live
          in the repository under <span className="mono">docs/vscanner-3/</span>.
        </p>
      </SectionCard>
    </div>
  )
}
