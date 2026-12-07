import { useState } from 'react'
import { findings } from '../data'
import { Icon, SectionHead, SeverityTag } from './ui'

export function Findings() {
  const [openId, setOpenId] = useState<string | null>(findings[0]?.id ?? null)

  return (
    <section className="section" id="findings" aria-labelledby="findings-title">
      <div className="container">
        <SectionHead
          index="02"
          eyebrow="What a scan tells you"
          title="A finding is a typed object, not a sentence."
          sub="Severity, category, evidence and a next action travel together, so the desktop window, the terminal and the HTML report can all render the same row without reinterpreting it."
        />

        <div className="ledger plate">
          <div className="ledger-head">
            <span className="ledger-head-title" id="findings-title">
              Sample findings
            </span>
            <span className="ledger-head-meta">illustrative data · not a device scan</span>
          </div>

          <ul className="finding-list">
            {findings.map((finding) => {
              const open = openId === finding.id
              return (
                <li className={`finding${open ? ' is-open' : ''}`} key={finding.id}>
                  <button
                    type="button"
                    className="finding-row"
                    aria-expanded={open}
                    aria-controls={`panel-${finding.id}`}
                    onClick={() => setOpenId(open ? null : finding.id)}
                  >
                    <SeverityTag severity={finding.severity} label={finding.tag} />
                    <span className="finding-main">
                      <span className="finding-title">{finding.title}</span>
                      <span className="finding-sub">
                        {finding.category} · <span className="mono">{finding.app}</span>
                      </span>
                    </span>
                    <span className="finding-chevron" aria-hidden="true">
                      <Icon name="chevron" size={18} />
                    </span>
                  </button>

                  <div className="finding-panel" id={`panel-${finding.id}`} hidden={!open}>
                    <div className="finding-grid">
                      <div className="finding-block">
                        <p className="meta-label">Why it surfaced</p>
                        <p>{finding.why}</p>
                      </div>
                      <div className="finding-block">
                        <p className="meta-label">Evidence kept</p>
                        <p className="mono evidence">{finding.evidence}</p>
                      </div>
                      <div className="finding-block">
                        <p className="meta-label">What to do next</p>
                        <p>{finding.action}</p>
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="ledger-foot">
            <span className="legend-item">
              <span className="sev-dot dot-attention" aria-hidden="true" /> pattern worth reading
            </span>
            <span className="legend-item">
              <span className="sev-dot dot-failing" aria-hidden="true" /> below a stated floor
            </span>
            <span className="legend-item">
              <span className="sev-dot dot-high" aria-hidden="true" /> deep-scan match
            </span>
            <span className="legend-item">
              <span className="sev-dot dot-unverified" aria-hidden="true" /> check did not run
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
