import * as React from 'react'

import { cn } from '@renderer/lib/utils'
import { Button } from '@renderer/components/ui/button'

function InputGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="input-group"
      role="group"
      className={cn(
        'group/input-group relative flex h-9 w-full min-w-0 items-center rounded-lg border border-input bg-background/60 shadow-[inset_0_1px_2px_rgb(0_0_0/0.04)] transition-all hover:border-ring/35 has-[>textarea]:h-auto has-[:focus-visible]:border-ring/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/45 has-[[aria-invalid=true]]:border-destructive/60 has-[[aria-invalid=true]]:ring-destructive/40',
        className,
      )}
      {...props}
    />
  )
}

function InputGroupInput({
  className,
  type,
  ...props
}: React.ComponentProps<'input'>) {
  return (
    <input
      data-slot="input-group-control"
      type={type}
      className={cn(
        'order-2 flex-1 rounded-none border-0 bg-transparent px-3 py-1 text-sm shadow-none transition-none outline-none placeholder:text-muted-foreground/70 focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

function InputGroupTextarea({
  className,
  ...props
}: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="input-group-control"
      className={cn(
        'order-2 flex-1 resize-none rounded-none border-0 bg-transparent px-3 py-2 text-sm shadow-none transition-none outline-none placeholder:text-muted-foreground/70 focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

function InputGroupAddon({
  className,
  align = 'inline-start',
  ...props
}: React.ComponentProps<'div'> & { align?: 'inline-start' | 'inline-end' | 'block-start' | 'block-end' }) {
  return (
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={align}
      className={cn(
        'flex h-auto cursor-text items-center justify-center gap-2 py-1.5 text-xs font-medium text-muted-foreground select-none [&>svg:not([class*="size-"])]:size-4',
        align === 'inline-start' && 'order-1 pl-3 has-[>button]:-ml-1 has-[>kbd]:ml-1.5',
        align === 'inline-end' && 'order-3 pr-3 has-[>button]:-mr-1 has-[>kbd]:mr-1.5',
        align === 'block-start' && 'order-1 w-full justify-start px-3 pt-3',
        align === 'block-end' && 'order-3 w-full justify-start px-3 pb-3',
        className,
      )}
      {...props}
    />
  )
}

function InputGroupButton({
  className,
  type = 'button',
  size = 'icon-xs',
  ...props
}: Omit<React.ComponentProps<typeof Button>, 'size'> & {
  size?: 'xs' | 'sm' | 'icon-xs' | 'icon-sm'
}) {
  return (
    <Button
      type={type}
      data-size={size}
      variant="ghost"
      className={cn(
        size === 'xs' && 'h-6 gap-1.5 rounded-md px-2 text-[11px]',
        size === 'sm' && 'h-8 rounded-md px-2.5',
        size === 'icon-xs' && 'size-6 rounded-md p-0 [&_svg]:size-3.5',
        size === 'icon-sm' && 'size-8 rounded-md p-0',
        className,
      )}
      {...props}
    />
  )
}

export { InputGroup, InputGroupInput, InputGroupTextarea, InputGroupAddon, InputGroupButton }
