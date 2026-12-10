import { releaseUrl } from '../data'
import { Icon } from './ui'

function AppWindow() {
  const nav = [
    { icon: 'monitor', label: 'Dashboard' },
    { icon: 'phone', label: 'Devices' },
    { icon: 'radar', label: 'Scan', active: true },
    { icon: 'alert', label: 'Findings', count: '27' },
    { icon: 'file', label: 'Reports' },
    { icon: 'cast', label: 'Monitoring' },
    { icon: 'case', label: 'Forensics' },
    { icon: 'terminal', label: 'Mirroring' },
    { icon: 'shield', label: 'Doctor' },
  ] as const

  const rows = [
    { sev: 'attention', tag: 'ATTENTION', title: 'Camera + microphone + location granted together', app: 'com.social.feed' },
    { sev: 'failing', tag: 'FAILING', title: 'targetSdk 23 — below the Android 8.0 floor', app: 'com.legacy.notes' },
    { sev: 'medium', tag: 'MEDIUM', title: 'Cleartext http:// endpoint in bundled strings', app: 'com.shop.client' },
    { sev: 'high', tag: 'HIGH', title: 'Hardcoded credential pattern · value [redacted]', app: 'com.shop.client' },
    { sev: 'unverified', tag: 'UNVERIFIED', title: 'String table unavailable — check did not run', app: 'com.vendor.sdk' },
  ]

  return (
    <div className="app" aria-hidden="true">
      <div className="app-bar">
        <div className="app-brand">
          <span className="app-badge">
            <Icon name="shield" size={11} />
          </span>
          <span>V-Scanner 3.0</span>
        </div>
        <div className="app-bar-right">
          <span className="app-pill">Windows 11</span>
          <span className="app-pill app-pill-quiet">offline</span>
        </div>
      </div>

      <div className="app-body">
        <div className="app-nav">
          {nav.map((item) => (
            <span key={item.label} className={`app-nav-item${'active' in item && item.active ? ' is-active' : ''}`}>
              <Icon name={item.icon} size={13} />
              <span className="app-nav-label">{item.label}</span>
              {'count' in item ? <span className="app-nav-count">{item.count}</span> : null}
            </span>
          ))}
          <span className="app-nav-foot">
            <span className="app-nav-dot" />
            4C2A…f1 · device
          </span>
        </div>

        <div className="app-main">
          <div className="app-head">
            <div>
              <p className="app-eyebrow">Scan workspace</p>
              <p className="app-title">Full-device scan</p>
              <p className="app-sub">Pixel 8 · 212 packages · include system: off</p>
            </div>
            <span className="app-action">Cancel scan</span>
          </div>

          <div className="app-progress">
            <span className="app-progress-label">Scanning packages</span>
            <span className="app-progress-count">148 / 212</span>
            <span className="app-track">
              <span className="app-track-fill" style={{ width: '62%' }} />
            </span>
          </div>

          <div className="app-list">
            <div className="app-list-head">
              <span>Finding</span>
              <span>Application</span>
            </div>
            {rows.map((row) => (
              <div className="app-row" key={row.title}>
                <span className={`app-tag app-tag-${row.sev}`}>{row.tag}</span>
                <span className="app-row-title">{row.title}</span>
                <span className="app-row-app">{row.app}</span>
              </div>
            ))}
          </div>

          <div className="app-foot">
            <span>Report export · HTML / JSON / text</span>
            <span className="app-foot-meta">byte-identical across surfaces</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Hero() {
  return (
    <section className="hero" id="top">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow">Windows host · Android over ADB</p>
          <h1>
            Android security auditing that admits what it
            <span className="h1-accent"> doesn’t know.</span>
          </h1>
          <p className="lead">
            V-Scanner 3.0 scans a connected device from your PC — permissions, SDK age, cleartext
            endpoints, redacted secrets, forensic cases — and keeps every byte on this machine.
          </p>

          <ul className="chip-row" aria-label="Status">
            <li className="chip">3.0.0a5 · alpha pre-release</li>
            <li className="chip">Local-only · no telemetry</li>
            <li className="chip chip-quiet">Unsigned · verify the hash</li>
          </ul>

          <div className="hero-actions">
            <a
              className="btn btn-primary"
              href={releaseUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              Download the alpha
              <Icon name="arrow" size={16} />
            </a>
            <a className="btn btn-ghost" href="#release">
              Read the release dossier
            </a>
          </div>

          <p className="hero-note">
            Windows installer plus the redesigned Android companion APK. The Windows build is unsigned;
            verify the SHA-256 before running it. No account, no cloud, no background service on the
            phone from the 3.0 app.
          </p>
        </div>

        <figure className="hero-visual">
          <div className="stamp" aria-hidden="true">
            <span>ALPHA</span>
            <span>PRE-RELEASE</span>
            <span className="stamp-sub">v3.0.0a5</span>
          </div>
          <div className="instrument">
            <div className="instrument-plate">
              <span>V-SCANNER · DESKTOP</span>
              <span className="instrument-plate-meta">INTERFACE PREVIEW</span>
            </div>
            <AppWindow />
          </div>
          <figcaption className="figure-note">
            Reconstructed from the documented desktop screens — not a product screenshot.
          </figcaption>
        </figure>
      </div>

      <div className="container">
        <dl className="facts">
          <div className="fact">
            <dt>Surfaces</dt>
            <dd>
              <span className="fact-num">4</span>
              <span className="fact-cap">desktop, terminal, CLI + Android companion</span>
            </dd>
          </div>
          <div className="fact">
            <dt>Calls at rest</dt>
            <dd>
              <span className="fact-num">0</span>
              <span className="fact-cap">only tool downloads you ask for</span>
            </dd>
          </div>
          <div className="fact">
            <dt>Release-gate tests</dt>
            <dd>
              <span className="fact-num">707</span>
              <span className="fact-cap">693 Python + 14 renderer</span>
            </dd>
          </div>
          <div className="fact">
            <dt>Measured coverage</dt>
            <dd>
              <span className="fact-num">67%</span>
              <span className="fact-cap">of 9,890 statements</span>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
