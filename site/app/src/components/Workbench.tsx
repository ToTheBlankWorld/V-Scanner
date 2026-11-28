import { workbench } from '../data'
import { Icon, SectionHead } from './ui'

export function Workbench() {
  return (
    <section className="section" id="workbench">
      <div className="container">
        <SectionHead
          index="05"
          eyebrow="On the bench"
          title="Device work that stays on the desk."
          sub="Provisioning, mirroring, monitoring, forensics and administration run from the host over ADB. There is no agent installed on the phone, and no root assumed."
        />

        <div className="bench-grid">
          {workbench.map((item) => (
            <article className="bench-card plate" key={item.id}>
              <span className="bench-icon" aria-hidden="true">
                <Icon name={item.icon} size={20} />
              </span>
              <h3 className="bench-title">{item.title}</h3>
              <p className="bench-copy">{item.copy}</p>
              <p className="bench-note mono">{item.note}</p>
            </article>
          ))}
        </div>

        <div className="bench-strip plate">
          <div className="bench-strip-item">
            <p className="meta-label">Downloads</p>
            <p>ADB and scrcpy arrive only when you ask — platform-tools from Google, scrcpy from the upstream releases.</p>
          </div>
          <div className="bench-strip-item">
            <p className="meta-label">Privilege</p>
            <p>Root is reported as a tri-state, never assumed. Actions that need more than ADB are refused, not worked around.</p>
          </div>
          <div className="bench-strip-item">
            <p className="meta-label">Evidence</p>
            <p>Case files are byte-exact and therefore not redacted. Findings are redacted; cases are evidence and must be handled as such.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
