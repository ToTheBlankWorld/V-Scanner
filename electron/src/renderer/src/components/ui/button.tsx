import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'

import { cn } from '@renderer/lib/utils'

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-[13px] font-medium transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          'btn-shine bg-gradient-to-b from-primary to-primary/80 text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_8px_20px_-10px_color-mix(in_oklab,var(--primary)_70%,transparent)] hover:brightness-[1.07]',
        destructive:
          'btn-shine bg-gradient-to-b from-destructive to-destructive/80 text-destructive-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_8px_20px_-10px_color-mix(in_oklab,var(--destructive)_70%,transparent)] hover:brightness-[1.07]',
        outline:
          'border border-input bg-card/40 shadow-[var(--inset-hi)] hover:border-ring/40 hover:bg-accent hover:text-accent-foreground',
        secondary:
          'bg-secondary/85 text-secondary-foreground shadow-[var(--inset-hi)] ring-1 ring-foreground/[0.06] hover:bg-secondary',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-10 rounded-lg px-5 text-sm',
        icon: 'size-9',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants }
