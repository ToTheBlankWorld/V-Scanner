import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { keymap, surfaces } from '../data'
import { Icon, SectionHead } from './ui'

function DesktopPane() {
  return (
    <div className="app app-clean" aria-hidden="true">
      <div className="app-bar">
        <div className="app-brand">
          <span className="app-badge">
            <Icon name="shield" size={11} />
          </span>
          <span>V-Scanner 3.0 — Devices</span>
        </div>
        <span className="app-pill">1 connected · 1 refused</span>
      </div>
      <div className="pane-body">
        <div className="pane-block">
          <div className="pane-row pane-row-strong">
            <span className="pane-device">
              <Icon name="phone" size={14} />
              Pixel 8
            </span>
            <span className="pane-state pane-state-ok">● connected</span>
          </div>
          <div className="pane-row pane-row-quiet">
            <span className="pane-device">
              <Icon name="phone" size={14} />
              emulator-5554
            </span>
            <span className="pane-state pane-state-warn">▲ unauthorized — refused as target</span>
          </div>
        </div>

        <div className="pane-block">
          <div className="pane-row pane-row-head">
            <span>Applications</span>
            <span className="pane-search">search packages…</span>
          </div>
          <div className="pane-table">
            <div className="pane-tr pane-tr-head">
              <span>Package</span>
              <span>Perms</span>
              <span>Target</span>
              <span />
            </div>
            <div className="pane-tr">
              <span className="mono">com.shop.client</span>
              <span>14</span>
              <span>33</span>
              <span className="pane-link">scan</span>
            </div>
            <div className="pane-tr">
              <span className="mono">com.legacy.notes</span>
              <span>6</span>
              <span className="pane-warn-text">23</span>
              <span className="pane-link">scan</span>
            </div>
            <div className="pane-tr">
              <span className="mono">com.social.feed</span>
              <span>21</span>
              <span>34</span>
              <span className="pane-link">scan</span>
            </div>
            <div className="pane-tr">
              <span className="mono">com.vendor.sdk</span>
              <span>4</span>
              <span>31</span>
              <span className="pane-link">scan</span>
            </div>
          </div>
          <p className="pane-foot">100 rows per page · labels badged “derived” when heuristic</p>
        </div>
      </div>
    </div>
  )
}

function TerminalPane() {
  return (
    <div className="tty" aria-hidden="true">
      <div className="tty-head">
        <span className="tty-dot" />
        <span>vscanner-tui — Windows Terminal</span>
      </div>
      <div className="tty-body">
        <p className="tty-line">
          <span className="tty-dim">V-Scanner 3.0</span>
          <span className="tty-gold"> · Android security auditing — local, offline, evidence-based</span>
        </p>
        <p className="tty-line">&nbsp;</p>
        <p className="tty-line">
          <span className="tty-prompt">›</span> <span className="tty-key">d</span>{' '}
          <span className="tty-dim">devices</span>
        </p>
        <p className="tty-line tty-indent">
          <span className="tty-ok">●</span> Pixel 8 · 4C2A…f1 · <span className="tty-dim">device · authorized</span>
        </p>
        <p className="tty-line tty-indent">
          <span className="tty-warn">▲</span> emulator-5554 · <span className="tty-dim">unauthorized — listed, refused as target</span>
        </p>
        <p className="tty-line">&nbsp;</p>
        <p className="tty-line">
          <span className="tty-prompt">›</span> <span className="tty-key">a</span>{' '}
          <span className="tty-dim">full-device scan</span> <span className="tty-dim">system: off · deep: on</span>
        </p>
        <p className="tty-line tty-indent">
          <span className="tty-bar" />
          <span className="tty-pct">148/212</span>
        </p>
        <p className="tty-line tty-indent">
          <span className="tty-amber">▲ ATTENTION</span> camera + mic + location · <span className="tty-dim">com.social.feed</span>
        </p>
        <p className="tty-line tty-indent">
          <span className="tty-red">✖ FAILING</span> targetSdk 23 · <span className="tty-dim">com.legacy.notes</span>
        </p>
        <p className="tty-line tty-indent">
          <span className="tty-info">◆ UNVERIFIED</span> string table unavailable ·{' '}
          <span className="tty-dim">check did not run</span>
        </p>
        <p className="tty-line">&nbsp;</p>
        <p className="tty-line">
          <span className="tty-teal">c</span> <span className="tty-dim">cancel</span> ·{' '}
          <span className="tty-teal">h</span> <span className="tty-dim">reports</span> ·{' '}
          <span className="tty-teal">?</span> <span className="tty-dim">keymap</span>
        </p>
      </div>
      <div className="tty-keys">
        {keymap.map((item) => (
          <span className="tty-chip" key={item.key}>
            <span className="tty-chip-key">{item.key}</span>
            {item.label}
          </span>
        ))}
      </div>
    </div>
  )
}

function CliPane() {
  return (
    <div className="cli" aria-hidden="true">
      <div className="cli-chrome">
        <span className="cli-chrome-dot" />
        <span>Command Prompt — python cli/main.py</span>
      </div>
      <pre className="cli-body">{`  V-SCANNER · menu-driven CLI
  device  Pixel 8  (4C2A…f1)  connected
  ─────────────────────────────────────────────
   1   List Applications
   2   Analyze Single App
   3   Full Device Scan
   4   Admin Operations
   5   Sensor Monitoring
   6   Full Device Info
   7   Demo Mode
   8   Change Device
   9   Reconfigure ADB
  10   Screen Share
   11   Digital Forensics
   12   Doctor
   13   Exit
  ─────────────────────────────────────────────
  select ›  3

  scan: 148 / 212 packages
  report: reports/2026-10-22_scan.html
`}</pre>
      <p className="cli-note">Menu preview — excerpt of the documented option set.</p>
    </div>
  )
}

export function Surfaces() {
  const [active, setActive] = useState(0)
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = surfaces.length - 1
    let next: number | null = null
    if (event.key === 'ArrowRight') next = active === last ? 0 : active + 1
    if (event.key === 'ArrowLeft') next = active === 0 ? last : active - 1
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = last
    if (next === null) return
    event.preventDefault()
    setActive(next)
    tabsRef.current[next]?.focus()
  }

  const surface = surfaces[active]

  return (
    <section className="section section-tint" id="surfaces">
      <div className="container">
        <SectionHead
          index="03"
          eyebrow="One engine, three surfaces"
          title="Pick the surface that fits the machine you’re on."
          sub="The desktop window, the terminal workspace and the legacy menu all call the same services and produce the same report bytes. Nothing reaches ADB through a view."
        />

        <div className="binder plate">
          <div className="tablist" role="tablist" aria-label="Product surfaces" onKeyDown={onKeyDown}>
            {surfaces.map((item, index) => (
              <button
                key={item.id}
                ref={(node) => {
                  tabsRef.current[index] = node
                }}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={index === active}
                aria-controls={`tabpanel-${item.id}`}
                tabIndex={index === active ? 0 : -1}
                className={`tab${index === active ? ' is-active' : ''}`}
                onClick={() => setActive(index)}
              >
                <span className="tab-icon">
                  <Icon name={item.id === 'desktop' ? 'monitor' : item.id === 'terminal' ? 'terminal' : 'menus'} size={16} />
                </span>
                <span className="tab-label">{item.label}</span>
                <span className="tab-kicker">{item.kicker}</span>
              </button>
            ))}
          </div>

          <div
            role="tabpanel"
            id={`tabpanel-${surface.id}`}
            aria-labelledby={`tab-${surface.id}`}
            className="binder-panel"
          >
            <div className="binder-frame">
              {surface.frame === 'desktop' ? <DesktopPane /> : null}
              {surface.frame === 'tty' ? <TerminalPane /> : null}
              {surface.frame === 'cli' ? <CliPane /> : null}
              <p className="frame-caption">
                {surface.frame === 'desktop'
                  ? 'Interface preview — device workspace, reconstructed'
                  : surface.frame === 'tty'
                    ? 'Interface preview — terminal workspace with the documented keymap'
                    : 'Menu preview — classic flow, same services underneath'}
              </p>
            </div>

            <div className="binder-copy">
              <p className="eyebrow">{surface.kicker}</p>
              <h3 className="binder-title">{surface.title}</h3>
              <p className="binder-lead">{surface.copy}</p>
              <ul className="bullet-list">
                {surface.points.map((point) => (
                  <li key={point}>
                    <span className="bullet-mark" aria-hidden="true">
                      <Icon name="check" size={12} />
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <p className="launch-line">
                <span className="meta-label">Start it</span>
                <code className="code-chip">{surface.launch}</code>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
