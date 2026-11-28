import { Icon } from './ui'

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <span className="brand-seal brand-seal-ink" aria-hidden="true">
            <Icon name="shield" size={18} />
          </span>
          <div>
            <p className="footer-name">V-Scanner 3.0</p>
            <p className="footer-line">Android security auditing for Windows. Local-only by construction.</p>
            <p className="footer-line footer-mono mono">3.0.0a0 · 2026-11 · alpha pre-release</p>
          </div>
        </div>

        <div className="footer-col">
          <p className="footer-head">Where data lives</p>
          <ul className="footer-list">
            <li className="mono">%LOCALAPPDATA%\vscanner</li>
            <li>config, reports, history, forensics cases, provisioned tools</li>
            <li>retained on uninstall — delete it yourself if you want it gone</li>
          </ul>
        </div>

        <div className="footer-col">
          <p className="footer-head">Read before you run</p>
          <ul className="footer-list">
            <li>The Windows build is unsigned; verify the hash, don't dismiss the warning.</li>
            <li>No licence is granted yet — that decision is still open.</li>
            <li>The Android APK is the legacy companion, not the 3.0 engine.</li>
            <li>Forensic case files are evidence, not redacted findings.</li>
          </ul>
        </div>
      </div>

      <div className="container footer-base">
        <p>No account. No telemetry. No cloud.</p>
        <p>
          Interface panes on this page are reconstructions of documented screens, not product
          screenshots.
        </p>
      </div>
    </footer>
  )
}
