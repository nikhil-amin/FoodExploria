import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import type { Order } from '@/api/types'
import { cn, formatDateTime, formatINR, landFor } from '@/lib/utils'

const paymentLabel = { CASH_ON_DELIVERY: 'Cash on delivery', ONLINE_DEMO: 'Paid online (demo)' } as const

/** One restaurant's order, on that restaurant's land colour, with its order number to copy. */
export function OrderTicket({ order, compact = false }: { order: Order; compact?: boolean }) {
  const [copied, setCopied] = useState(false)
  const land = landFor(order.restaurantId)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard can be blocked; the number stays visible to copy by hand.
    }
  }
  return (
    <article className="overflow-hidden rounded-[28px] border-2 border-ink/12 bg-[#fbf9f2]">
      <div className={cn('flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3', land.bg)}>
        <h2 className="text-xl font-extrabold">{order.restaurantName}</h2>
        <p className="text-sm font-extrabold">{paymentLabel[order.paymentMethod]}</p>
      </div>
      <div className="p-5">
        <p className="text-sm">Order number</p>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-3xl font-extrabold tracking-wide" data-testid="order-number">{order.orderNumber}</p>
          <button
            type="button"
            onClick={() => void copy()}
            className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-extrabold ring-2 ring-ink ring-inset hover:bg-ink/8"
            aria-label={`Copy order number ${order.orderNumber}`}
          >
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        <p className="mt-1 text-sm text-ink-soft">Placed {formatDateTime(order.createdAt)}</p>
        {!compact && (
          <ul className="mt-4 space-y-1 border-t-2 border-ink/8 pt-3">
            {order.items.map((item, i) => (
              <li key={i} className="flex justify-between gap-4">
                <span>{item.quantity} × {item.name}</span>
                <span>{formatINR(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 flex justify-between border-t-2 border-ink/8 pt-3 font-extrabold">
          <span>Order total</span>
          <span>{formatINR(order.total)}</span>
        </p>
      </div>
    </article>
  )
}
