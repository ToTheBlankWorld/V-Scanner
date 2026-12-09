import { Toaster as Sonner, type ToasterProps } from 'sonner'

import { useAppStore } from '@renderer/lib/store'

function Toaster(props: ToasterProps) {
  const theme = useAppStore((state) => state.theme)
  return (
    <Sonner
      theme={theme}
      position="bottom-right"
      closeButton
      richColors={false}
      toastOptions={{
        classNames: {
          toast:
            'group rounded-xl border-border bg-popover/95 text-popover-foreground shadow-[var(--shadow-pop)] ring-1 ring-foreground/[0.06]',
          description: 'text-muted-foreground',
          actionButton: 'bg-primary text-primary-foreground',
          cancelButton: 'bg-muted text-muted-foreground',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
