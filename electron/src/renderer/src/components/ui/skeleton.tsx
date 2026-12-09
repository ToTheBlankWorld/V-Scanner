import type * as React from 'react'

import { cn } from '@renderer/lib/utils'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('skeleton-shimmer rounded-md', className)} {...props} />
}

export { Skeleton }
