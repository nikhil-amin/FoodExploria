import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const base =
  'w-full border-2 border-ink/35 bg-[#fffdf6] px-5 text-base text-ink placeholder:text-ink-soft/80 transition-colors hover:border-ink/60 focus:border-ink focus:ring-4 focus:ring-land/60 focus:outline-none aria-invalid:border-alarm aria-invalid:ring-coral/30 disabled:opacity-60'

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(base, 'h-12 rounded-full', className)} {...props} />
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(base, 'min-h-28 rounded-[22px] py-3 leading-relaxed', className)} {...props} />
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(base, 'h-12 cursor-pointer rounded-full pr-10', className)} {...props} />
}
