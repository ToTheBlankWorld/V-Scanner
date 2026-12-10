/** Shapes crossing the bridge, kept honest about optional device facts. */

export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO'

export type Evidence = {
  kind: string
  description: string
  source: string
  extracted_at?: string
  raw_excerpt?: string | null
}

export type Remediation = {
  recommendation: string
  category?: string
  effort?: string | null
}

export type AppInfo = {
  package_name: string
  label: string
  label_source: string
  version_name?: string | null
  version_code?: number | null
  target_sdk?: number | null
  min_sdk?: number | null
  apk_path?: string | null
  is_system: boolean
  requested_permissions: string[]
}

export type Finding = {
  id: string
  kind: string
  severity: Severity
  title: string
  detail: string
  evidence: Evidence[]
  remediation: Remediation[]
  app?: AppInfo | null
  device_serial?: string | null
  detected_by?: string
  run_id?: string
  tags: string[]
}

export type AppScanResult = {
  app: AppInfo | null
  findings: Finding[]
  scan_skipped_reason: string | null
}

export type ScanSummary = {
  run: Record<string, unknown>
  total_apps: number
  high_risk: number
  medium_risk: number
  low_risk: number
  info_count: number
  findings_total: number
  per_category_counts: Record<string, number>
  skipped_apps: string[]
  generation_ms: number
  demo: boolean
}

export type ScanBundle = {
  summary: ScanSummary
  apps: AppScanResult[]
}

export type DeviceRow = {
  serial: string
  transport: string
  state: string
  usb_props: Record<string, string>
}

export type DeviceProfile = {
  mfr?: string | null
  serial?: string | null
  model?: string | null
  brand?: string | null
  board?: string | null
  device?: string | null
  hardware?: string | null
  build_id?: string | null
  android?: string | null
  sdk_int?: number | null
  patch?: string | null
  kernel?: string | null
  fingerprint?: string | null
  bootloader?: string | null
  locale?: string | null
  timezone?: string | null
  ip?: string | null
  mac?: string | null
  root_status?: string
  root_evidence?: string[]
  is_emulator?: boolean
}

export type ConfigSnapshot = {
  adb_path: string | null
  schema_version: number
  has_path: boolean
}

export type HistoryEntry = {
  scan_id: string
  kind: string
  status: string
  device_serial?: string | null
  finished_at_utc: string
  total_apps: number
  findings_total: number
  severity_counts?: Record<string, number> | null
}

export type JobEvent = {
  job_id: string
  kind: string
  seq: number
  ts: number
  [key: string]: unknown
}

export type JobEventPayload = {
  category: 'started' | 'progress' | 'log' | 'finding' | 'snapshot' | 'terminal'
  event: Record<string, unknown>
}

export type BackendStatus = {
  state: 'starting' | 'ready' | 'stopped' | 'error'
  detail: string
}

export type ToolStatus = {
  tool: string
  state: string
  path?: string | null
  version?: string | null
  notes: string[]
}

export type SensorReading = {
  name: string
  status: string
  values: string[]
  unit?: string | null
  reason?: string | null
}

export type HardwareSnapshot = {
  camera: string
  microphone: string
  location: string
  evidence: [string, string][]
  failures: string[]
  serial?: string | null
  captured_at?: string | null
}

export type MirrorHandle = {
  pid: number
  serial?: string | null
  launched_at: string
  command: string[]
  exit_code?: number | null
}

export type DoctorReport = {
  python_version: string
  packages: { name: string; installed: boolean }[]
  tools: ToolStatus[]
  notes: string[]
}

export type CaseManifest = {
  case_id: string
  created_at: string
  device_serial?: string | null
  device_model?: string | null
  android?: string | null
  is_rooted: boolean
  root_status: string
  redaction_preset: string
  files: {
    source_path: string
    case_relative_path: string
    sha256: string
    byte_count: number
    kind: string
    note: string
  }[]
  extractions: [string, string][]
  note: string
}
