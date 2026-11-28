import { useEffect, useRef, useState } from 'react'
import { navItems } from '../data'
import { Icon } from './ui'

const sectionIds = ['top', ...navItems.map((n) => n.id), 'docs']

export function Nav() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('top')
  const [lifted, setLifted] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onScroll = () => setLifted(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (!elements.length || !('IntersectionObserver' in window)) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) setActive(visible.target.id)
      },
      { rootMargin: '-42% 0px -52% 0px', threshold: [0, 0.2, 0.6] },
    )
    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        toggleRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className={`masthead${lifted ? ' is-lifted' : ''}`}>
      <div className="masthead-inner">
        <a className="brand" href="#top" aria-label="V-Scanner 3.0 — back to top">
          <span className="brand-seal" aria-hidden="true">
            <Icon name="shield" size={18} />
          </span>
          <span className="brand-copy">
            <span className="brand-name">V-Scanner</span>
            <span className="brand-sub">3.0 · local audit</span>
          </span>
        </a>

        <nav className="nav-links" aria-label="Sections">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={active === item.id ? 'is-active' : undefined}
              aria-current={active === item.id ? 'true' : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="masthead-tail">
          <span className="chip chip-status">
            <span className="status-dot" aria-hidden="true" />
            <span>3.0.0a0 · ALPHA</span>
          </span>
          <button
            type="button"
            className="nav-toggle"
            ref={toggleRef}
            aria-expanded={open}
            aria-controls="nav-panel"
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name={open ? 'close' : 'menu'} size={20} />
            <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          </button>
        </div>
      </div>

      <div id="nav-panel" className="nav-panel" hidden={!open}>
        <nav aria-label="Sections, compact">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={active === item.id ? 'is-active' : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}
