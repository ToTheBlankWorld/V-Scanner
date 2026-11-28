import { docs } from '../data'
import { Icon, SectionHead } from './ui'

export function Docs() {
  return (
    <section className="section section-tint" id="docs">
      <div className="container">
        <SectionHead
          index="08"
          eyebrow="Read the record"
          title="Six documents carry the whole story."
          sub="The project documents itself more carefully than it markets itself. These are the files worth opening before you trust or install anything."
        />

        <div className="docs-grid">
          {docs.map((doc) => (
            <article className="doc plate" key={doc.path}>
              <p className="doc-path mono">{doc.path}</p>
              <h3 className="doc-title">{doc.title}</h3>
              <p className="doc-copy">{doc.copy}</p>
            </article>
          ))}
        </div>

        <article className="source-band plate">
          <div className="source-band-copy">
            <p className="eyebrow">Source</p>
            <h3 className="doc-title">The repository is the only distribution channel.</h3>
            <p className="doc-copy">
              Until a signed build is published, the honest place to start is the code and the release
              record it ships with.
            </p>
          </div>
          <a className="btn btn-ghost doc-link" href="https://github.com/ToTheBlankWorld/V-Scanner" target="_blank" rel="noreferrer noopener">
            ToTheBlankWorld/V-Scanner
            <Icon name="arrow" size={16} />
          </a>
        </article>
      </div>
    </section>
  )
}
