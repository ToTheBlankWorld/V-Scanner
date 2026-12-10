import dashboardShot from '../assets/screens/dashboard.jpg'
import androidDashboardShot from '../assets/screens/android-dashboard.png'
import androidGuardianShot from '../assets/screens/android-guardian.png'
import androidScannerShot from '../assets/screens/android-scanner.png'
import devicesShot from '../assets/screens/devices.jpg'
import doctorShot from '../assets/screens/doctor.jpg'
import mirroringShot from '../assets/screens/mirroring.jpg'
import reportsShot from '../assets/screens/reports.jpg'
import scanShot from '../assets/screens/scan.jpg'
import { SectionHead } from './ui'

const gallery = [
  {
    id: 'devices',
    title: 'Device workspace',
    caption: 'Attached devices, getprop-safe facts and the installed-app inventory.',
    image: devicesShot,
    alt: 'Device workspace showing the emulator, its Android profile and root tri-state, and the app inventory table.',
  },
  {
    id: 'scan',
    title: 'Scan & findings',
    caption: 'Live job progress and the typed findings explorer with evidence.',
    image: scanShot,
    alt: 'Scan screen with a completed full-device scan, summary counters and a findings table with severity badges.',
  },
  {
    id: 'reports',
    title: 'Reports & history',
    caption: 'Export the finished bundle; history keeps counters only.',
    image: reportsShot,
    alt: 'Reports screen with export controls and a scan-history table of kind, device, app and finding counts.',
  },
  {
    id: 'mirroring',
    title: 'Mirroring',
    caption: 'A validated scrcpy mirror: launch, list and stop.',
    image: mirroringShot,
    alt: 'Mirroring screen showing the validated scrcpy tool and the mirror process table.',
  },
  {
    id: 'doctor',
    title: 'Doctor',
    caption: 'Read-only environment facts; it never installs anything.',
    image: doctorShot,
    alt: 'Doctor screen showing the interpreter and runtime package status.',
  },
]

export function Screens() {
  return (
    <section className="section" id="screens">
      <div className="container">
        <SectionHead
          index="01"
          eyebrow="The product"
          title="Every screen is real."
          sub="Captured from the running Electron app and the Android companion against a live Android emulator — not mockups and not marketing renders."
        />

        <figure className="shot shot-hero plate">
          <div className="shot-frame">
            <img
              src={dashboardShot}
              alt="V-Scanner dashboard: a hero band with engine, device and ADB status chips, four stat cards and recent scan history."
            />
          </div>
          <figcaption>
            <strong>Dashboard.</strong> Engine status comes from the JSON-RPC sidecar; device and
            ADB state are read, never assumed.
          </figcaption>
        </figure>

        <div className="shot-grid">
          {gallery.map((screen) => (
            <figure className="shot" key={screen.id}>
              <div className="shot-frame">
                <img src={screen.image} alt={screen.alt} loading="lazy" />
              </div>
              <figcaption>
                <strong>{screen.title}.</strong> {screen.caption}
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="shot-phone-row">
          <figure className="shot shot-phone">
            <div className="shot-frame">
              <img
                src={androidDashboardShot}
                alt="Android companion dashboard with animated security score ring, quick stats and sensor usage."
                loading="lazy"
              />
            </div>
            <figcaption>
              <strong>Android dashboard.</strong> Animated score ring, count-up stats and
              sensor-usage bars in the same graphite-and-brass identity.
            </figcaption>
          </figure>
          <figure className="shot shot-phone">
            <div className="shot-frame">
              <img
                src={androidGuardianShot}
                alt="Privacy Guardian screen with the active pulsing shield orb and brass sensor toggles."
                loading="lazy"
              />
            </div>
            <figcaption>
              <strong>Privacy Guardian.</strong> Pulsing status orb when active; also one tap
              away from the Quick Settings tile and home widget.
            </figcaption>
          </figure>
          <figure className="shot shot-phone">
            <div className="shot-frame">
              <img
                src={androidScannerShot}
                alt="Android scanner results list with risk scores and permission counts per app."
                loading="lazy"
              />
            </div>
            <figcaption>
              <strong>On-device scanner.</strong> Real scan results with risk scores and
              dangerous-permission counts per app.
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}
