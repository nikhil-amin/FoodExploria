import { Minus, Plus } from 'lucide-react'
import { useState, type InputHTMLAttributes } from 'react'
import { MAX_QUANTITY } from '@/cart/cartStore'
import { cn } from '@/lib/utils'

interface QuantityInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number
  onChange: (quantity: number) => void
}

/**
 * A −/+ stepper around a number box. The buttons are the quick path on a phone; the box still takes a
 * typed number. A whole number from 1 to the maximum is applied straight away; anything else snaps back
 * to the last good value when the box loses focus.
 */
export function QuantityInput({ value, onChange, onBlur, className, 'aria-label': label, ...props }: QuantityInputProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const name = label ? label.replace(/^Quantity of /, '') : 'this dish'
  const step = (delta: number) => {
    setDraft(null)
    onChange(Math.min(MAX_QUANTITY, Math.max(1, value + delta)))
  }
  return (
    <div className={cn('inline-flex h-12 items-center rounded-full bg-sun text-ink has-[input:focus]:ring-[3px] has-[input:focus]:ring-ink', className)}>
      <button
        type="button"
        onClick={() => step(-1)}
        disabled={value <= 1}
        aria-label={`One less ${name}`}
        className="flex size-12 items-center justify-center rounded-full hover:bg-ink/10 disabled:opacity-35"
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <input
        {...props}
        aria-label={label}
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_QUANTITY}
        value={draft ?? String(value)}
        className="h-full w-9 [appearance:textfield] bg-transparent text-center text-lg font-extrabold focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        onChange={(e) => {
          const text = e.target.value
          const n = Number(text)
          if (/^\d+$/.test(text) && n >= 1) {
            const capped = Math.min(MAX_QUANTITY, n)
            onChange(capped)
            setDraft(capped === n ? text : String(capped))
          } else {
            setDraft(text)
          }
        }}
        onBlur={(e) => {
          setDraft(null)
          onBlur?.(e)
        }}
      />
      <button
        type="button"
        onClick={() => step(1)}
        disabled={value >= MAX_QUANTITY}
        aria-label={`One more ${name}`}
        className="flex size-12 items-center justify-center rounded-full hover:bg-ink/10 disabled:opacity-35"
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  )
}
