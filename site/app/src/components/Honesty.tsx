import { rules } from '../data'
import { SectionHead } from './ui'

export function Honesty() {
  return (
    <section className="section section-ink" id="honesty">
      <div className="container">
        <div className="ink-head">
          <SectionHead
            index="05"
            eyebrow="Field rules"
            title="The interesting feature is what it refuses to claim."
            sub="Most scanners answer every question. V-Scanner keeps three states instead of two — known, unknown and not verified — and writes them into the report where you can act on them."
          />
        </div>

        <ol className="rule-list">
          {rules.map((rule) => (
            <li className="rule" key={rule.id}>
              <span className="rule-number mono">{rule.n}</span>
              <div className="rule-body">
                <h3 className="rule-title">{rule.title}</h3>
                <p className="rule-copy">{rule.copy}</p>
                <p className="rule-example mono">
                  <span className="rule-example-label">report line</span>
                  {rule.example}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <p className="ink-foot">
          This is why the release record can say “not ready” without contradicting a green test suite:
          the tool applies the same standard to itself.
        </p>
      </div>
    </section>
  )
}
