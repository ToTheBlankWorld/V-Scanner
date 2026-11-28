import type { CSSProperties, ReactNode } from 'react'

const paths: Record<string, ReactNode> = {
  shield: (
    <>
      <path d="M12 3.2 19 6v5.6c0 4.2-2.9 7.5-7 9.2-4.1-1.7-7-5-7-9.2V6l7-2.8Z" />
      <path d="m9.2 12 2 2 3.7-4" />
    </>
  ),
  monitor: (
    <>
      <rect x="3" y="4.5" width="18" height="12" rx="1.8" />
      <path d="M9 20h6M12 16.5V20" />
    </>
  ),
  terminal: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="1.8" />
      <path d="m7.2 9.4 2.6 2.6-2.6 2.6M12.8 14.8h4" />
    </>
  ),
  menus: (
    <>
      <path d="M4 7h16M4 12h16M4 17h10" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4.4 21 19.6H3L12 4.4Z" />
      <path d="M12 10v4.2M12 17.1v.1" />
    </>
  ),
  lock: (
    <>
      <rect x="4.8" y="10.4" width="14.4" height="9.2" rx="2" />
      <path d="M8.4 10.4V8a3.6 3.6 0 0 1 7.2 0v2.4M12 14v2.2" />
    </>
  ),
  file: (
    <>
      <path d="M6 3.4h8l4 4v13.2H6V3.4Z" />
      <path d="M14 3.4v4.2h4M9 12h6M9 16h6" />
    </>
  ),
  chip: (
    <>
      <rect x="7" y="7" width="10" height="10" rx="2" />
      <path d="M10 3.6V7M14 3.6V7M10 17v3.4M14 17v3.4M3.6 10H7M3.6 14H7M17 10h3.4M17 14h3.4" />
    </>
  ),
  case: (
    <>
      <rect x="3.4" y="7.6" width="17.2" height="11.6" rx="2" />
      <path d="M9 7.6V5.8a1.6 1.6 0 0 1 1.6-1.6h2.8A1.6 1.6 0 0 1 15 5.8v1.8M3.4 12.6h17.2" />
    </>
  ),
  cast: (
    <>
      <rect x="3.4" y="5" width="17.2" height="11.4" rx="1.8" />
      <path d="M8 20h8M12 16.4V20M8.6 12.6a4.6 4.6 0 0 1 6.8 0M6.2 9.8a8.2 8.2 0 0 1 11.6 0" />
    </>
  ),
  radar: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <circle cx="12" cy="12" r="3.8" />
      <path d="M12 12 17.4 7.4M12 3.6v1.8" />
    </>
  ),
  tool: (
    <>
      <path d="M14.6 6.4a3.6 3.6 0 0 1-4.8 4.8L5.2 15.8a2 2 0 1 0 2.8 2.8l4.6-4.6a3.6 3.6 0 0 0 4.8-4.8l-2.3 2.3-2.4-2.4 1.9-2.7Z" />
    </>
  ),
  arrow: (
    <>
      <path d="M4.5 12h15M13.6 6.2 19.4 12l-5.8 5.8" />
    </>
  ),
  chevron: (
    <>
      <path d="m6.5 9.2 5.5 5.4 5.5-5.4" />
    </>
  ),
  check: (
    <>
      <path d="m4.8 12.4 4.6 4.6L19.2 7" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </>
  ),
  close: (
    <>
      <path d="m6 6 12 12M18 6 6 18" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="2.8" width="10" height="18.4" rx="2.2" />
      <path d="M10.6 5.6h2.8M12 18.4v.1" />
    </>
  ),
}

export type IconName = keyof typeof paths

export function Icon({ name, size }: { name: IconName; size?: number }) {
  return (
    <svg
      className="od-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={size ? ({ '--od-icon-size': `${size}px` } as CSSProperties) : undefined}
    >
      {paths[name]}
    </svg>
  )
}

export function SectionHead({
  index,
  eyebrow,
  title,
  sub,
}: {
  index: string
  eyebrow: string
  title: string
  sub?: string
}) {
  return (
    <header className="sec-head">
      <span className="sec-index" aria-hidden="true">
        {index}
      </span>
      <div className="sec-head-text">
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        {sub ? <p className="sec-sub">{sub}</p> : null}
      </div>
    </header>
  )
}

export function SeverityTag({ severity, label }: { severity: string; label: string }) {
  const glyph = severity === 'unverified' ? '◆' : severity === 'failing' ? '✖' : severity === 'attention' ? '▲' : '●'
  return (
    <span className={`sev sev-${severity}`}>
      <span className="sev-glyph" aria-hidden="true">
        {glyph}
      </span>
      <span className="sev-label">{label}</span>
    </span>
  )
}
