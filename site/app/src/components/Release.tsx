import { gates, releaseAssets, releaseTag, releaseUrl } from '../data'
import { Icon, SectionHead } from './ui'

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
          index="08"
          eyebrow="Release dossier"
          title="Green gates, published alpha."
          sub="The engineering record is green. The owner has published an unsigned alpha for testing; the stable-release conditions remain open. This page links to the real release and repeats what is still unverified."
        />

        <div className="download-panel plate">
          <div className="download-copy">
            <p className="eyebrow">Download · {releaseTag}</p>
            <h3 className="download-title">Windows alpha + redesigned Android APK</h3>
            <p className="download-lede">
              The release page carries the unsigned Windows installer, the redesigned Privacy Guardian
              Android companion (signed release build), and a checksum file. The Windows build is alpha software: verify the
              hash, expect SmartScreen, and read the caveats before installing.
            </p>
            <ul className="download-assets">
              {releaseAssets.map((asset) => (
                <li className="download-asset" key={asset.name}>
                  <span className="download-asset-name mono">{asset.name}</span>
                  <span className="download-asset-label">{asset.label}</span>
                  <span className="download-asset-detail">{asset.detail}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="download-actions">
            <a
              className="btn btn-primary"
              href={releaseUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              Open the release page
              <Icon name="arrow" size={16} />
            </a>
            <p className="download-note mono">marked pre-release · unsigned · MIT licensed</p>
          </div>
        </div>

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
              ALPHA
              <br />
              PUBLISHED
            </div>
            <p className="eyebrow">Verdict in the record</p>
            <h3 className="verdict-title">Published as alpha. Still not ready for stable.</h3>
            <p className="verdict-copy">
              The owner authorized an unsigned alpha pre-release. MIT and an independent review pass
              are now in place; the remaining conditions are a Windows 10 pass, a clean-VM install,
              a physical-device run (an emulator pass was completed) and code signing.
            </p>

            <div className="meter">
              <div className="meter-top">
                <span>Measured coverage</span>
                <span className="mono">67%</span>
              </div>
              <div
                className="meter-track"
                role="meter"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={67}
                aria-label="Measured test coverage: 67 percent of 9,890 statements"
              >
                <span className="meter-fill" style={{ width: '67%' }} />
              </div>
              <p className="meter-note">
                9,890 statements measured. The uncovered remainder is mostly the legacy interactive
                menu by design; the engine anchors are far higher.
              </p>
            </div>

            <p className="verdict-foot mono">v3.0.0a5 · pre-release · unsigned · MIT</p>
          </aside>
        </div>

        <p className="release-note">
          <strong>One more honesty note:</strong> the Windows installer and the Android APK are real
          release assets. The dark panes are reconstructions from documented screens, the gate
          numbers are the a5 verification run of 2026-12-10, and the Android APK is emulator-tested
          (a physical-device pass is still open).
          Publishing an alpha does not close the stable-release gaps.
        </p>
      </div>
    </section>
  )
}
