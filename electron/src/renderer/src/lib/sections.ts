import {
  Activity,
  Blocks,
  FileText,
  FlaskConical,
  HardDrive,
  HelpCircle,
  LayoutDashboard,
  MonitorPlay,
  ScanLine,
  Settings,
  Smartphone,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react'

export type SectionId =
  | 'dashboard'
  | 'devices'
  | 'scan'
  | 'reports'
  | 'monitoring'
  | 'forensics'
  | 'mirroring'
  | 'demo'
  | 'doctor'
  | 'settings'
  | 'help'

export type Section = {
  id: SectionId
  title: string
  subtitle: string
  icon: LucideIcon
  group: 'Work' | 'Device' | 'System'
}

export const SECTIONS: Section[] = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    subtitle: 'Engine readiness, device state and recent activity',
    icon: LayoutDashboard,
    group: 'Work',
  },
  {
    id: 'devices',
    title: 'Devices',
    subtitle: 'Discovery, device truth and installed-app inventory',
    icon: Smartphone,
    group: 'Work',
  },
  {
    id: 'scan',
    title: 'Scan & findings',
    subtitle: 'Permission, SDK and deep-scan analysis with a findings explorer',
    icon: ScanLine,
    group: 'Work',
  },
  {
    id: 'reports',
    title: 'Reports & history',
    subtitle: 'Export the finished bundle and read the counters-only history',
    icon: FileText,
    group: 'Work',
  },
  {
    id: 'monitoring',
    title: 'Monitoring',
    subtitle: 'Honest sensor readings and camera / mic / location polls',
    icon: Activity,
    group: 'Device',
  },
  {
    id: 'forensics',
    title: 'Forensics',
    subtitle: 'Case-first, byte-exact evidence extraction with hashes',
    icon: HardDrive,
    group: 'Device',
  },
  {
    id: 'mirroring',
    title: 'Mirroring',
    subtitle: 'Validated scrcpy mirror lifecycle',
    icon: MonitorPlay,
    group: 'Device',
  },
  {
    id: 'demo',
    title: 'Demo data',
    subtitle: 'Deterministic fixture findings with no device involved',
    icon: FlaskConical,
    group: 'Device',
  },
  {
    id: 'doctor',
    title: 'Doctor',
    subtitle: 'Read-only environment and dependency report',
    icon: Stethoscope,
    group: 'System',
  },
  {
    id: 'settings',
    title: 'Settings',
    subtitle: 'ADB executable path and saved configuration',
    icon: Settings,
    group: 'System',
  },
  {
    id: 'help',
    title: 'Help & keys',
    subtitle: 'Shortcuts, boundaries and version information',
    icon: HelpCircle,
    group: 'System',
  },
]

export const SECTION_GROUPS: Section['group'][] = ['Work', 'Device', 'System']

export function sectionById(id: SectionId): Section {
  const found = SECTIONS.find((section) => section.id === id)
  if (!found) throw new Error(`unknown section: ${id}`)
  return found
}

export const BRAND_ICON = Blocks
