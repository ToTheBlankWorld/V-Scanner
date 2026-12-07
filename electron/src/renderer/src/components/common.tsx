import type { LucideIcon } from 'lucide-react'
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
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div className="space-y-1">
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
  primary: 'bg-primary/15 text-primary ring-primary/25',
  info: 'bg-info/15 text-info ring-info/25',
  warning: 'bg-warning/15 text-warning ring-warning/25',
  danger: 'bg-critical/15 text-critical ring-critical/25',
  neutral: 'bg-muted text-muted-foreground ring-border',
}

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
    <div className="relative overflow-hidden rounded-xl border bg-card/80 px-6 py-5">
      <div className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 left-1/3 size-56 rounded-full bg-info/10 blur-3xl" />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary/90">
            {eyebrow}
          </div>
          <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-gradient">
            {title}
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
            {subtitle}
          </p>
          {chips ? <div className="mt-3 flex flex-wrap items-center gap-2">{chips}</div> : null}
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
    <div className="group relative overflow-hidden rounded-xl border bg-gradient-to-b from-card to-card/70 px-4 py-3.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.03)] transition-colors hover:border-border/80">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </span>
        <span className={cn('flex size-7 items-center justify-center rounded-md ring-1', TONES[tone])}>
          <Icon className="size-3.5" />
        </span>
      </div>
      <div className="mt-2 truncate text-lg font-semibold leading-tight">{value}</div>
      {hint ? <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{hint}</div> : null}
    </div>
  )
}

export function SeverityBadge({ severity }: { severity: string }) {
  const cls =
    {
      CRITICAL: 'severity-critical',
      HIGH: 'severity-high',
      MEDIUM: 'severity-medium',
      LOW: 'severity-low',
      INFO: 'severity-info',
    }[severity.toUpperCase()] ?? 'severity-info'
  return (
    <span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide', cls)}>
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
    <div className="flex items-baseline justify-between gap-4 border-b border-border/50 py-1.5 last:border-0">
      <span className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="mono min-w-0 truncate text-right text-xs">{value}</span>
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
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center">
      <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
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
    <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
      {message}
    </div>
  )
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('mono text-xs', className)}>{children}</span>
}
