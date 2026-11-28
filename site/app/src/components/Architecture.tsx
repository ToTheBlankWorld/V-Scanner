import { SectionHead } from './ui'

const services = ['adb client', 'scanning', 'reports', 'forensics', 'tool provisioning', 'jobs & events', 'config', 'monitoring']
const core = ['models', 'events', 'typed errors', 'permission KB', 'redaction']

export function Architecture() {
  return (
    <section className="section section-tint" id="architecture">
      <div className="container">
        <SectionHead
          index="06"
          eyebrow="Anatomy"
          title="One engine underneath, three replaceable fronts."
          sub="Dependencies point one way: interfaces call services, services call the core, and nothing calls back. That is what lets a PySide6 window, a Textual screen and a legacy menu share identical behaviour."
        />

        <div className="arch-grid">
          <div
            className="arch plate"
            role="img"
            aria-label="Three interface surfaces — desktop, terminal, CLI — above an application service layer of adb, scanning, reports, forensics, tools, jobs, config and monitoring, above a core of models, events, typed errors, permission knowledge base and redaction."
          >
            <p className="arch-tier-label">Surfaces</p>
            <div className="arch-row arch-row-surfaces">
              <div className="arch-box arch-box-surface">
                <strong>Desktop</strong>
                <span>PySide6 · Qt Widgets</span>
              </div>
              <div className="arch-box arch-box-surface">
                <strong>Terminal</strong>
                <span>Textual · Rich</span>
              </div>
              <div className="arch-box arch-box-surface">
                <strong>Menu CLI</strong>
                <span>legacy, rewired</span>
              </div>
            </div>

            <p className="arch-link">
              <span aria-hidden="true">↓</span> typed service calls, progress events
            </p>

            <p className="arch-tier-label">Services</p>
            <div className="arch-row arch-row-wrap">
              {services.map((item) => (
                <span className="arch-pill" key={item}>
                  {item}
                </span>
              ))}
            </div>

            <p className="arch-link">
              <span aria-hidden="true">↓</span> dataclasses, no toolkit imports
            </p>

            <p className="arch-tier-label">Core</p>
            <div className="arch-row arch-row-wrap">
              {core.map((item) => (
                <span className="arch-pill arch-pill-core" key={item}>
                  {item}
                </span>
              ))}
            </div>
          </div>

          <ul className="arch-notes">
            <li>
              <span className="note-num mono">01</span>
              <div>
                <strong>No interface talks to ADB.</strong>
                <p>A UI may not spawn a process or cast an analysis dict. Services own every command and every timeout.</p>
              </div>
            </li>
            <li>
              <span className="note-num mono">02</span>
              <div>
                <strong>Errors are typed, not printed.</strong>
                <p>AdbNotAvailable, DeviceNotConnected, ADBCommandError carry the reason and the command that failed.</p>
              </div>
            </li>
            <li>
              <span className="note-num mono">03</span>
              <div>
                <strong>Long work is a job.</strong>
                <p>Scan, export, provisioning, forensics and polling emit progress, log and finding events, and cancel cooperatively.</p>
              </div>
            </li>
            <li>
              <span className="note-num mono">04</span>
              <div>
                <strong>Tests fake the transport.</strong>
                <p>Recorded dumpsys output and a fake ADB client let the whole suite run with no device and no network.</p>
              </div>
            </li>
            <li>
              <span className="note-num mono">05</span>
              <div>
                <strong>Redaction sits at the seam.</strong>
                <p>Values are stripped before they cross into a finding, an event or a report — not in the view that renders them.</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </section>
  )
}
