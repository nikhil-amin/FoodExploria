import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

/** A plate: a lighter island on the cream water, edged by one ink line. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-[28px] border-2 border-ink/12 bg-[#fbf9f2]', className)} {...props} />
}
