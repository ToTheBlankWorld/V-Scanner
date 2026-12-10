export const releaseTag = 'v3.0.0a5'
export const releaseUrl = `https://github.com/ToTheBlankWorld/V-Scanner/releases/tag/${releaseTag}`
export const releaseAssets = [
  {
    name: 'V-Scanner-3.0.0-alpha.0-Setup.exe',
    label: 'Windows installer',
    detail: 'Electron desktop · shadcn UI · per-user · unsigned',
  },
  {
    name: 'V-Scanner-Android-1.0.0.apk',
    label: 'Android companion',
    detail: 'Redesigned Privacy Guardian · signed release · emulator-verified',
  },
  {
    name: 'SHA256SUMS.txt',
    label: 'Checksums',
    detail: 'Verify every download before running it',
  },
] as const

export type Severity = 'attention' | 'failing' | 'high' | 'medium' | 'unverified'

export interface Finding {
  id: string
  severity: Severity
  tag: string
  title: string
  app: string
  category: string
  why: string
  evidence: string
  action: string
}

export const findings: Finding[] = [
  {
    id: 'f1',
    severity: 'attention',
    tag: 'ATTENTION',
    title: 'Camera, microphone and location granted together',
    app: 'com.social.feed',
    category: 'Permission pattern',
    why: 'Permission rules carry weights — critical 25, high 15, medium 8, low 3, info 1, capped at 100. One sensor permission is context. Three granted to the same app is a pattern worth reading.',
    evidence: 'CAMERA · RECORD_AUDIO · ACCESS_FINE_LOCATION',
    action: 'Check whether the visible feature set needs all three. If not, revoke one and re-scan to see the score move.',
  },
  {
    id: 'f2',
    severity: 'failing',
    tag: 'FAILING',
    title: 'targetSdk 23 sits below the Android 8.0 floor',
    app: 'com.legacy.notes',
    category: 'SDK age',
    why: 'Each package target is compared against a dated security table (current through API 37). A target this old no longer receives platform mitigations that newer builds assume.',
    evidence: 'targetSdk 23 · minSdk 21 · API table through 37',
    action: 'Update the app, or record the risk as accepted and say why. The finding will not disappear on its own.',
  },
  {
    id: 'f3',
    severity: 'medium',
    tag: 'MEDIUM',
    title: 'Cleartext http:// endpoint in bundled strings',
    app: 'com.shop.client',
    category: 'Deep scan · URL',
    why: 'Deep scan pulls strings host-side and runs the documented URL bundle. Loopback and local addresses are excluded, duplicates collapse, and the evidence keeps the matched line.',
    evidence: 'http://api.example-shop.test/v1/orders',
    action: 'Move the endpoint to HTTPS. A cleartext host is readable by anything on the path.',
  },
  {
    id: 'f4',
    severity: 'high',
    tag: 'HIGH',
    title: 'Hardcoded credential pattern — value redacted',
    app: 'com.shop.client',
    category: 'Deep scan · secret',
    why: 'Credential regexes produce a finding with the matched value redacted by construction. The report records that a match exists and where it sits, never what it was.',
    evidence: 'match: [redacted] · string offset 41,208',
    action: 'Rotate the credential first, then remove it from the build. Assume anything shipped is already known.',
  },
  {
    id: 'f5',
    severity: 'unverified',
    tag: 'UNVERIFIED',
    title: 'String table unavailable — check did not run',
    app: 'com.vendor.sdk',
    category: 'Honest condition',
    why: 'When the byte-safe extraction path or on-device tooling is unavailable, the scan reports UNVERIFIED with a reason. It never turns an unexecuted check into “clean”.',
    evidence: 'reason: string extraction unavailable',
    action: 'Re-run once the toolchain is provisioned, or read this row as an open question — not a pass.',
  },
]

export interface Surface {
  id: 'desktop' | 'terminal' | 'cli'
  label: string
  kicker: string
  title: string
  copy: string
  points: string[]
  launch: string
  frame: 'desktop' | 'tty' | 'cli'
}

export const surfaces: Surface[] = [
  {
    id: 'desktop',
    label: 'Desktop',
    kicker: 'Windows · Electron',
    title: 'A window built for the whole job',
    copy: 'Device pane, dashboard, scan workspace, findings explorer, reports, monitoring, forensics, mirroring, Doctor and settings — in a graphite-and-brass theme with light/dark modes, Inter type and shadcn components throughout. Status is always a label plus a glyph, never colour alone.',
    points: [
      'Every long action runs as a cancellable job with progress events on the GUI thread.',
      'Findings filter by severity toggle, category and text; evidence expands in place; malformed rows cannot crash the view.',
      'Scan diffs against the previous in-session scan, ADB auto-detect, zoom and motion preferences — all persisted locally.',
      'Packaged as a per-user NSIS installer: no admin rights, no Python runtime required.',
    ],
    launch: 'V-Scanner.exe',
    frame: 'desktop',
  },
  {
    id: 'terminal',
    label: 'Terminal',
    kicker: 'Textual TUI',
    title: 'Keyboard-first, same engine',
    copy: 'A graphite-and-brass terminal workspace with a paper light theme (Ctrl+T), an animated pixel banner, a documented keymap and honest banners when a device is offline or unauthorised. Useful over SSH-to-local shells and on machines where a GUI is not the point.',
    points: [
      'Device workspace, permission-filtered findings explorer, report export and history — plus a dashboard readiness and findings-trend sparkline.',
      'Monitoring with a 1–10s poll-interval selector, forensics, mirroring, demo and administration live on the same keys.',
      'Cancellation is cooperative and says PARTIAL when a scan stops mid-flight.',
    ],
    launch: 'vscanner-tui',
    frame: 'tty',
  },
  {
    id: 'cli',
    label: 'Menu CLI',
    kicker: 'Legacy-compatible',
    title: 'The old menu still works',
    copy: 'The original menu-driven tool and its hidden Click commands keep working, rewired onto the same application services. Same inventory, same analysis, same report bytes as the other two surfaces.',
    points: [
      'Interactive menu for the classic flow — now with a Doctor entry — plus scriptable commands for list, analyze, scan, demo, doctor and tools.',
      'Machine-readable --json output on scan/list/analyze and --fail-on severity exit codes for CI.',
      'Legacy output shapes are regression-locked so a migration never changes a byte by accident.',
    ],
    launch: 'python cli/main.py',
    frame: 'cli',
  },
]

export interface Step {
  id: string
  n: string
  title: string
  short: string
  copy: string
  meta: string[]
}

export const steps: Step[] = [
  {
    id: 's1',
    n: '01',
    title: 'Discover the device',
    short: 'ADB, typed states',
    copy: 'Only rows in state device become targets. Offline, unauthorised and recovery rows are listed and refused as targets; a single device is preselected, several require an explicit choice.',
    meta: ['AdbNotAvailable', 'DeviceNotConnected', 'ADBCommandError'],
  },
  {
    id: 's2',
    n: '02',
    title: 'Inventory the packages',
    short: 'Search, badge, paginate',
    copy: 'Third-party or system scope, search, and 100 rows per page. Labels resolved on the host where reachable; where they are not, the row carries a derived (heuristic) badge instead of pretending.',
    meta: ['derived labels are never claimed exact', 'cancellable inventory job'],
  },
  {
    id: 's3',
    n: '03',
    title: 'Analyse, with limits stated',
    short: 'Permissions, SDK, strings',
    copy: 'Weighted permission rules, the dated SDK table, and host-side string extraction for cleartext URLs and credential patterns. Every check that cannot run becomes UNVERIFIED with its reason attached.',
    meta: ['redaction happens before rendering', 'secrets never travel'],
  },
  {
    id: 's4',
    n: '04',
    title: 'Generate and keep the report',
    short: 'HTML · JSON · text',
    copy: 'All three formats come from one scan bundle and are verified byte-identical across the UIs. Export is an explicit job; history stores counters, not copies of your data.',
    meta: ['single-app scans are honestly not exportable', 'history is opt-out and local'],
  },
]

export interface Rule {
  id: string
  n: string
  title: string
  copy: string
  example: string
}

export const rules: Rule[] = [
  {
    id: 'r1',
    n: 'R1',
    title: 'Unknown is a value.',
    copy: 'Missing device properties render as unknown. No plausible-looking string is invented to fill a row, and “not determined” is its own answer for root state.',
    example: 'chrome · unknown',
  },
  {
    id: 'r2',
    n: 'R2',
    title: 'Unverified is not clean.',
    copy: 'If a deep-scan path cannot be confirmed, the finding says UNVERIFIED and names the reason. A check that did not run is never reported as a pass.',
    example: 'UNVERIFIED — string extraction unavailable',
  },
  {
    id: 'r3',
    n: 'R3',
    title: 'Secrets are redacted on the way out.',
    copy: 'Credential patterns keep the location of a match, never the value. Forensics Wi-Fi passwords are redacted by default, behind an explicit opt-in that is its own prompt.',
    example: 'match: [redacted]',
  },
  {
    id: 'r4',
    n: 'R4',
    title: 'Absence is not innocence.',
    copy: 'A sensor probe reports NOT_OBSERVED. Monitoring states that it polled at a moment; it never claims to watch continuously, because there is no daemon on the phone.',
    example: 'NOT_OBSERVED — probe returned no active listener',
  },
  {
    id: 'r5',
    n: 'R5',
    title: 'Failure speaks.',
    copy: 'Cancelled and failed operations say so. A forensics case stopped mid-collection keeps its manifest and marks which artifacts never landed.',
    example: 'cancelled · 3 of 11 artifacts recorded',
  },
]

export interface WorkItem {
  id: string
  icon: 'case' | 'cast' | 'radar' | 'lock' | 'tool'
  title: string
  copy: string
  note: string
}

export const workbench: WorkItem[] = [
  {
    id: 'case',
    icon: 'case',
    title: 'Forensics cases',
    copy: 'Byte-exact extraction of databases, preferences, logs and packages into a case directory, with a SHA-256 manifest of every artifact.',
    note: 'Wi-Fi passwords redacted by default · opt-in is explicit',
  },
  {
    id: 'cast',
    icon: 'cast',
    title: 'Screen mirroring',
    copy: 'scrcpy is used only after you provision and validate it in-app. Spawned with an argv list, never a shell string, and tracked so the mirror can actually be stopped.',
    note: 'turn-screen-off is not offered',
  },
  {
    id: 'radar',
    icon: 'radar',
    title: 'Monitoring polls',
    copy: 'Explicit reads of camera, microphone and location state from the host. Three consecutive probe failures end the session honestly instead of inventing a table.',
    note: 'host-side polling · no on-device service',
  },
  {
    id: 'lock',
    icon: 'lock',
    title: 'Guarded admin actions',
    copy: 'Launch, force-stop and uninstall require retyping the exact package behind a short-lived confirmation token. Cancelling the dialog dispatches nothing at all.',
    note: 'stale or missing token → refused, verbatim',
  },
]

export interface Gate {
  label: string
  value: string
  note: string
  state: 'pass' | 'caution' | 'open'
}

export const gates: Gate[] = [
  { label: 'Test suite', value: '707 passed', note: '693 Python + 14 renderer · device-free', state: 'pass' },
  { label: 'Coverage', value: '67%', note: '9,890 statements measured', state: 'pass' },
  { label: 'Types', value: 'mypy clean', note: '106 source files', state: 'pass' },
  { label: 'Lint', value: 'ruff clean', note: 'all checks passed', state: 'pass' },
  { label: 'Windows package', value: 'built', note: 'Electron shell + Nuitka engine sidecar · per-user NSIS installer', state: 'caution' },
  { label: 'Android APK', value: 'built & signed', note: 'redesigned Privacy Guardian · release-signed · emulator-verified', state: 'pass' },
  { label: 'Device pass', value: 'emulator', note: 'Android 17 emulator (API 37) · physical device still open', state: 'caution' },
  { label: 'Code signature', value: 'none', note: 'unsigned build, SmartScreen will warn', state: 'caution' },
  { label: 'Published', value: 'alpha pre-release', note: 'v3.0.0a5 · 2026-12-10 · marked pre-release', state: 'caution' },
  { label: 'Stable release', value: 'not ready', note: 'Win10, clean VM, physical device, signing', state: 'open' },
  { label: 'License', value: 'MIT', note: 'LICENSE file added 2026-11-28', state: 'pass' },
]

export interface DocEntry {
  path: string
  title: string
  copy: string
}

export const docs: DocEntry[] = [
  {
    path: 'docs/vscanner-3/ALPHA_PUBLICATION_RECORD.md',
    title: 'Alpha publication record',
    copy: 'What was published, with hashes, signing status and the stable-release conditions that remain open.',
  },
  {
    path: 'docs/vscanner-3/WINDOWS_INSTALLATION.md',
    title: 'Windows installation',
    copy: 'Install the published alpha, verify the hash, provision ADB and scrcpy, data locations, upgrade and uninstall.',
  },
  {
    path: 'docs/vscanner-3/STAGE_16_FINAL_RELEASE_REPORT.md',
    title: 'Historical Stage 16 record',
    copy: 'Pre-publication snapshot of the candidate. For the published build, read the alpha publication record instead.',
  },
  {
    path: 'docs/vscanner-3/RELEASE_READINESS_REPORT.md',
    title: 'Readiness assessment',
    copy: 'Gate numbers, artifact provenance, findings ledger and the not-ready verdict with reasons.',
  },
  {
    path: 'docs/vscanner-3/TARGET_ARCHITECTURE.md',
    title: 'Architecture',
    copy: 'One engine, three host surfaces plus the Android companion, typed models, job events and the dependency direction.',
  },
  {
    path: 'docs/vscanner-3/FEATURE_PARITY_MATRIX.md',
    title: 'Parity matrix',
    copy: 'Every feature, on every surface, with the evidence behind each claim and its honest gaps.',
  },
  {
    path: 'docs/vscanner-3/TESTING_STRATEGY.md',
    title: 'Testing strategy',
    copy: 'Suites, faked ADB transports, golden report bytes and the quality gates used per stage.',
  },
]

export const navItems = [
  { id: 'screens', label: 'Screens' },
  { id: 'findings', label: 'Findings' },
  { id: 'surfaces', label: 'Surfaces' },
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'honesty', label: 'Rules' },
  { id: 'workbench', label: 'Workbench' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'release', label: 'Release' },
]

export const keymap = [
  { key: 'd', label: 'devices' },
  { key: 'a', label: 'full scan' },
  { key: 'n', label: 'single app' },
  { key: 'c', label: 'cancel job' },
  { key: 'h', label: 'reports' },
  { key: 'm', label: 'monitoring' },
  { key: 'i', label: 'mirroring' },
  { key: 'f', label: 'full profile' },
]
