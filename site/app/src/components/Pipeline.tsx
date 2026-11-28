import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { steps } from '../data'
import { Icon, SectionHead } from './ui'

export function Pipeline() {
  const [active, setActive] = useState(0)
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const step = steps[active]

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = steps.length - 1
    let next: number | null = null
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = active === last ? 0 : active + 1
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = active === 0 ? last : active - 1
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = last
    if (next === null) return
    event.preventDefault()
    setActive(next)
    refs.current[next]?.focus()
  }

  return (
    <section className="section" id="pipeline">
      <div className="container">
        <SectionHead
          index="03"
          eyebrow="Scan pipeline"
          title="Four moves, each one interruptible."
          sub="Every stage is a job with progress events and cooperative cancellation. When a scan stops halfway, the interface says PARTIAL instead of presenting a tidy total."
        />

        <div className="pipeline">
          <div className="stepper" role="tablist" aria-label="Scan pipeline steps" aria-orientation="vertical" onKeyDown={onKeyDown}>
            {steps.map((item, index) => (
              <button
                key={item.id}
                ref={(node) => {
                  refs.current[index] = node
                }}
                type="button"
                role="tab"
                id={`step-tab-${item.id}`}
                aria-selected={index === active}
                aria-controls={`step-panel-${item.id}`}
                tabIndex={index === active ? 0 : -1}
                className={`step${index === active ? ' is-active' : ''}`}
                onClick={() => setActive(index)}
              >
                <span className="step-number">{item.n}</span>
                <span className="step-text">
                  <span className="step-title">{item.title}</span>
                  <span className="step-short">{item.short}</span>
                </span>
                <span className="step-chevron" aria-hidden="true">
                  <Icon name="arrow" size={16} />
                </span>
              </button>
            ))}
          </div>

          <div
            className="step-panel plate"
            role="tabpanel"
            id={`step-panel-${step.id}`}
            aria-labelledby={`step-tab-${step.id}`}
          >
            <p className="step-panel-index mono">STEP {step.n}</p>
            <h3 className="step-panel-title">{step.title}</h3>
            <p className="step-panel-copy">{step.copy}</p>
            <ul className="meta-chips">
              {step.meta.map((meta) => (
                <li className="meta-chip mono" key={meta}>
                  {meta}
                </li>
              ))}
            </ul>
            <div className="step-console" aria-hidden="true">
              <span className="step-console-prompt">›</span>
              <span className="mono">
                {step.id === 's1'
                  ? 'adb devices → 1 device · 1 refused'
                  : step.id === 's2'
                    ? 'pm list packages -3 → 38 rows · page 1/1'
                    : step.id === 's3'
                      ? 'findings streamed → 27 typed rows'
                      : 'export → html · json · text (byte-identical)'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
