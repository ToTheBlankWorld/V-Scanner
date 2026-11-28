import { gates } from '../data'
import { SectionHead } from './ui'

const stateLabel: Record<string, { text: string; glyph: string }> = {
  pass: { text: 'passed', glyph: '●' },
  caution: { text: 'recorded', glyph: '▲' },
  open: { text: 'open', glyph: '◆' },
}

export function Release() {
  return (
    <section className="section" id="release">
      <div className="container">
        <SectionHead
          index="07"
          eyebrow="Release dossier"
          title="Green gates, open questions."
          sub="The engineering record is green. Publishing is a separate decision, and the repository's own reports say it has not been made. This page repeats that instead of inventing a download button."
        />

        <div className="release-grid">
          <div className="gate-table plate">
            <div className="gate-head">
              <span>Gate</span>
              <span>Result</span>
              <span>Reading</span>
              <span>State</span>
            </div>
            {gates.map((gate) => {
              const state = stateLabel[gate.state]
              return (
                <div className="gate-row" key={gate.label}>
                  <span className="gate-label">{gate.label}</span>
                  <span className="gate-value">{gate.value}</span>
                  <span className="gate-note">{gate.note}</span>
                  <span className={`gate-state gate-state-${gate.state}`}>
                    <span aria-hidden="true">{state.glyph}</span> {state.text}
                  </span>
                </div>
              )
            })}
          </div>

          <aside className="verdict plate">
            <div className="verdict-stamp" aria-hidden="true">
              NOT
              <br />
              PUBLISHED
            </div>
            <p className="eyebrow">Verdict in the record</p>
            <h3 className="verdict-title">Not ready for publication — and the file says why.</h3>
            <p className="verdict-copy">
              Every engineering gate passed. The unmet conditions are authorisation and acceptance: a
              licence decision, an independent review of the user-facing documents, a Windows 10 pass, a
              clean-VM install, and a physical-device run.
            </p>

            <div className="meter">
              <div className="meter-top">
                <span>Measured coverage</span>
                <span className="mono">74%</span>
              </div>
              <div
                className="meter-track"
                role="meter"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={74}
                aria-label="Measured test coverage: 74 percent of 13,854 statements"
              >
                <span className="meter-fill" style={{ width: '74%' }} />
              </div>
              <p className="meter-note">
                13,854 statements measured. The uncovered remainder is mostly the legacy interactive
                menu by design; the engine anchors are far higher.
              </p>
            </div>

            <p className="verdict-foot mono">no tag · no release · no upload · no signature</p>
          </aside>
        </div>

        <p className="release-note">
          <strong>One more honesty note:</strong> this page is a reading of the repository's own
          record. The dark panes are reconstructions from documented screens, the numbers are the
          numbers in the Stage 16 report, and nothing here is a promise of a shipped installer.
        </p>
      </div>
    </section>
  )
}
