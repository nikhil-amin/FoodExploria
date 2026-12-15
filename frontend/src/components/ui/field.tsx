import * as LabelPrimitive from '@radix-ui/react-label'
import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface FieldProps {
  label: string
  error?: string
  hint?: ReactNode
  className?: string
  children: ReactElement<Record<string, unknown>>
}

/** Label, control and error message wired together for screen readers. The hint steps aside for an error. */
export function Field({ label, error, hint, className, children }: FieldProps) {
  const generated = useId()
  const own = isValidElement(children) ? (children.props.id as string | undefined) : undefined
  const id = own ?? generated
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const showHint = hint && !error
  const describedBy = [error ? errorId : null, showHint ? hintId : null].filter(Boolean).join(' ') || undefined
  const control = isValidElement(children)
    ? cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })
    : children
  return (
    <div className={cn('space-y-2', className)}>
      <LabelPrimitive.Root htmlFor={id} className="block pl-1 text-sm font-extrabold text-ink">
        {label}
      </LabelPrimitive.Root>
      {control}
      {showHint && (
        <p id={hintId} className="pl-1 text-sm text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="pl-1 text-sm font-extrabold text-alarm">
          {error}
        </p>
      )}
    </div>
  )
}
