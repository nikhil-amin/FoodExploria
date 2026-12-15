import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function PageHeader({ title, subtitle, children, className }: {
  title: string
  subtitle?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-8 flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        <h1 className="display text-5xl sm:text-6xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-prose text-lg text-ink-soft">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}
