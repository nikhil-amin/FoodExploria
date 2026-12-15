import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

const tones = {
  error: 'bg-[#ffe1db] text-ink [&_.alert-title]:text-alarm',
  info: 'bg-[#dcefff] text-ink',
  success: 'bg-[#e1f4d3] text-ink',
  warning: 'bg-[#fbf2a6] text-ink',
}

export function Alert({ tone = 'info', title, children, action, className }: {
  tone?: keyof typeof tones
  title?: string
  children?: ReactNode
  /** A recovery control, such as a Try again button. */
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex flex-wrap items-center justify-between gap-3 rounded-[22px] px-5 py-4 text-base', tones[tone], className)}
    >
      <div className="min-w-0 flex-1">
        {title && <p className="alert-title font-extrabold">{title}</p>}
        {children && <div className={title ? 'mt-1' : undefined}>{children}</div>}
      </div>
      {action}
    </div>
  )
}

/** The standard load-failure message with a Try again button. */
export function LoadError({ what, onRetry, className }: { what: string; onRetry: () => void; className?: string }) {
  return (
    <Alert
      tone="error"
      title={`We couldn't load ${what}.`}
      className={className}
      action={
        <button
          type="button"
          onClick={onRetry}
          className="h-11 rounded-full bg-ink px-5 font-extrabold text-water hover:bg-black"
        >
          Try again
        </button>
      }
    >
      Check your connection, then try again.
    </Alert>
  )
}
