import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'

import { cn } from '@renderer/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[11px] font-medium leading-none shadow-[var(--inset-hi)]',
  {
    variants: {
      variant: {
        default: 'border-primary/25 bg-primary/12 text-primary ring-1 ring-inset ring-primary/15 dark:bg-primary/15',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        outline: 'border-border bg-card/50 text-foreground',
        destructive: 'border-destructive/25 bg-destructive/12 text-destructive ring-1 ring-inset ring-destructive/15 dark:bg-destructive/15',
        muted: 'border-transparent bg-muted text-muted-foreground',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
