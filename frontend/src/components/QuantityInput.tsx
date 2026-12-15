import { useState, type ComponentProps } from 'react'
import { MAX_QUANTITY } from '@/cart/cartStore'
import { Input } from '@/components/ui/input'

interface QuantityInputProps extends Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> {
  value: number
  onChange: (quantity: number) => void
}

/**
 * A number box that can be cleared while typing. A whole number from 1 to the maximum is applied
 * straight away; anything else snaps back to the last good value when the box loses focus.
 */
export function QuantityInput({ value, onChange, onBlur, ...props }: QuantityInputProps) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <Input
      {...props}
      type="number"
      inputMode="numeric"
      min={1}
      max={MAX_QUANTITY}
      value={draft ?? String(value)}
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
  )
}
