import * as React from 'react'

import { cn } from '@renderer/lib/utils'
import { Label } from '@renderer/components/ui/label'

function FieldGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-group"
      className={cn('group/field-group flex w-full flex-col gap-5 data-[slot=checkbox-group]:gap-3', className)}
      {...props}
    />
  )
}

function Field({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      role="group"
      data-slot="field"
      className={cn(
        'group/field flex w-full flex-col gap-1.5 data-[invalid=true]:text-destructive',
        className,
      )}
      {...props}
    />
  )
}

function FieldLabel({
  className,
  ...props
}: React.ComponentProps<typeof Label>) {
  return (
    <Label
      data-slot="field-label"
      className={cn(
        'group/field-label peer/field-label flex w-fit items-center gap-2 leading-snug group-data-[disabled=true]/field:opacity-50 has-data-[slot=field-description]:mb-0 has-[>[data-slot=field-description]]:flex-col has-[>[data-slot=field-description]]:items-start [&>*]:data-[slot=field-description]:w-full [&>*]:data-[slot=field-description]:flex-none [&>*]:data-[slot=field-description]:font-normal [&>*]:data-[slot=field-description]:text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}

function FieldTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-label"
      className={cn(
        'flex w-fit items-center gap-2 text-sm leading-snug font-medium group-data-[disabled=true]/field:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

function FieldDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return (
    <p
      data-slot="field-description"
      className={cn(
        'text-xs leading-relaxed font-normal text-muted-foreground group-has-data-[slot=field-title]/field:-mt-0.5 [&>a:hover]:text-primary [&>a]:underline [&>a]:underline-offset-4',
        className,
      )}
      {...props}
    />
  )
}

function FieldError({
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & { errors?: { message?: string }[] }) {
  const content = children ?? props.errors?.map((error) => error?.message).filter(Boolean).join(', ')
  if (!content) return null
  return (
    <div
      role="alert"
      data-slot="field-error"
      className={cn('text-xs font-normal text-destructive', className)}
      {...props}
    >
      {content}
    </div>
  )
}

export { Field, FieldLabel, FieldDescription, FieldError, FieldGroup, FieldTitle }
