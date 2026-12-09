import { ShieldCheck, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Badge } from '@renderer/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@renderer/components/ui/card'
import { cn } from '@renderer/lib/utils'

export function SectionCard({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title: string
  description?: string
  actions?: ReactNode
  children?: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 pb-4">
        <div className="min-w-0 space-y-1">
          <CardTitle>{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </CardHeader>
      {children ? <CardContent className={bodyClassName}>{children}</CardContent> : null}
    </Card>
  )
}

const TONES: Record<string, string> = {
  primary: 'bg-primary/12 text-primary ring-primary/20 dark:bg-primary/15',
  info: 'bg-info/12 text-info ring-info/20 dark:bg-info/15',
  warning: 'bg-warning/12 text-warning ring-warning/20 dark:bg-warning/15',
  danger: 'bg-critical/12 text-critical ring-critical/20 dark:bg-critical/15',
  neutral: 'bg-muted text-muted-foreground ring-border',
}

const TONE_UNDERLINE: Record<string, string> = {
  primary: 'from-primary/60',
  info: 'from-info/60',
  warning: 'from-warning/60',
  danger: 'from-critical/60',
  neutral: 'from-border',
}

/**
 * The one bold surface in the app: a lab-bench readout panel. Concentric
 * instrument rings on the right, a status pill for the eyebrow, and a
 * large tight title. Chips carry the honest live state.
 */
export function HeroBanner({
  eyebrow,
  title,
  subtitle,
  chips,
  actions,
}: {
  eyebrow: string
  title: ReactNode
  subtitle: string
  chips?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="rich-surface relative overflow-hidden rounded-2xl px-6 py-6 shadow-[var(--shadow-card)]">
      <div className="hero-beam" aria-hidden />
      <div className="scanline" aria-hidden />
      <ShieldCheck
        aria-hidden
        className="pointer-events-none absolute -bottom-10 -right-6 size-52 rotate-12 text-primary/[0.055]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-28 size-72 rounded-full border border-primary/15"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full border border-primary/20"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-8 -top-12 size-40 rounded-full border border-primary/25"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-28 left-1/3 size-56 rounded-full bg-info/10 blur-3xl"
      />
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary dark:bg-primary/15">
            <span className="size-1.5 rounded-full bg-current" aria-hidden />
            {eyebrow}
          </span>
          <h2 className="text-gradient mt-3 text-[22px] font-semibold leading-tight tracking-tight">
            {title}
          </h2>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
            {subtitle}
          </p>
          {chips ? <div className="mt-4 flex flex-wrap items-center gap-2">{chips}</div> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  )
}

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = 'primary',
}: {
  icon: LucideIcon
  label: string
  value: ReactNode
  hint?: string
  tone?: keyof typeof TONES
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-b from-card to-card/80 px-4 py-4 shadow-[var(--shadow-card)] transition-all duration-200 hover:border-border hover:shadow-[var(--shadow-pop)]">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-lg ring-1 transition-transform duration-200 group-hover:scale-105',
            TONES[tone],
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <div className="tnum mt-2.5 truncate text-[22px] font-semibold leading-tight tracking-tight">
        {value}
      </div>
      {hint ? <div className="mt-1 truncate text-xs text-muted-foreground">{hint}</div> : null}
      <div
        aria-hidden
        className={cn(
          'absolute inset-x-4 bottom-0 h-px bg-gradient-to-r to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100',
          TONE_UNDERLINE[tone],
        )}
      />
    </div>
  )
}

const SEVERITY_DOT: Record<string, string> = {
  CRITICAL: 'bg-critical',
  HIGH: 'bg-orange-500',
  MEDIUM: 'bg-warning',
  LOW: 'bg-info',
  INFO: 'bg-muted-foreground',
}

export function SeverityBadge({ severity }: { severity: string }) {
  const key = severity.toUpperCase()
  const cls =
    {
      CRITICAL: 'severity-critical',
      HIGH: 'severity-high',
      MEDIUM: 'severity-medium',
      LOW: 'severity-low',
      INFO: 'severity-info',
    }[key] ?? 'severity-info'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[10px] font-semibold uppercase tracking-wide shadow-[var(--inset-hi)]',
        cls,
      )}
    >
      <span className={cn('size-1.5 rounded-full', SEVERITY_DOT[key] ?? SEVERITY_DOT.INFO)} aria-hidden />
      {severity}
    </span>
  )
}

export function StateBadge({ state }: { state: string }) {
  const variant =
    state === 'device' || state === 'ready' || state === 'succeeded' || state === 'validated'
      ? 'default'
      : state === 'unauthorized' || state === 'failed' || state === 'error'
        ? 'destructive'
        : 'muted'
  return (
    <Badge variant={variant} className="capitalize">
      {state}
    </Badge>
  )
}

export function KeyValue({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border/50 py-2 last:border-0">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className="mono min-w-0 truncate text-right text-xs font-medium">{value}</span>
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-border/90 bg-muted/25 px-6 py-12 text-center">
      <div className="relative flex size-11 items-center justify-center rounded-full bg-card text-muted-foreground shadow-[var(--shadow-card)] ring-1 ring-border">
        <span
          aria-hidden
          className="absolute inset-0 animate-ping rounded-full border border-primary/30 [animation-duration:2.6s]"
        />
        <Icon className="size-5" />
      </div>
      <div className="text-sm font-medium">{title}</div>
      <p className="max-w-md text-xs leading-relaxed text-muted-foreground">{description}</p>
      {action}
    </div>
  )
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-destructive/35 bg-destructive/[0.08] px-3.5 py-2.5 text-xs leading-relaxed text-destructive shadow-[var(--inset-hi)]"
    >
      <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  )
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('mono tnum text-xs', className)}>{children}</span>
}
