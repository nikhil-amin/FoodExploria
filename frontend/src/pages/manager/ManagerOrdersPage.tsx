import { useQuery } from '@tanstack/react-query'
import { MapPin, Phone, RefreshCw } from 'lucide-react'
import { useEffect } from 'react'
import { managerApi } from '@/api/endpoints'
import { managerKeys } from '@/api/queryKeys'
import { useMe } from '@/auth/useAuth'
import { LoadError } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn, formatDateTime, formatINR, plural } from '@/lib/utils'
import { NeedsRestaurant } from './NeedsRestaurant'
import { markOrdersSeen, useOrdersSeenAt } from './ordersSeen'

export function ManagerOrdersPage() {
  return (
    <NeedsRestaurant>
      <Orders />
    </NeedsRestaurant>
  )
}

const paymentLabel = { CASH_ON_DELIVERY: 'Cash on delivery', ONLINE_DEMO: 'Paid online (demo)' } as const
const REFRESH_MS = 30_000
const time = new Intl.DateTimeFormat('en-IN', { timeStyle: 'short', timeZone: 'Asia/Kolkata' })

function Orders() {
  const { data: user } = useMe()
  const username = user?.username ?? ''
  const orders = useQuery({
    queryKey: managerKeys.orders,
    queryFn: managerApi.orders,
    refetchInterval: REFRESH_MS,
    refetchOnWindowFocus: true,
  })
  const seenAt = useOrdersSeenAt(username)

  // Leaving the page counts as having seen everything that was on it.
  const newest = orders.data?.[0]?.createdAt
  useEffect(() => {
    if (!newest) return
    return () => markOrdersSeen(username, newest)
  }, [newest, username])

  if (orders.isPending) return <Spinner label="Loading orders" />
  if (orders.isError) return <LoadError what="your orders" onRetry={() => void orders.refetch()} />

  const isNew = (createdAt: string) => !seenAt || createdAt > seenAt
  const newCount = orders.data.filter((o) => isNew(o.createdAt)).length
  const markSeen = () => {
    if (!newest) return
    markOrdersSeen(username, newest)
  }

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-5xl">Orders</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 text-ink-soft" aria-live="polite">
            <RefreshCw className={cn('size-4', orders.isFetching && 'motion-safe:animate-spin')} aria-hidden />
            Updated {time.format(orders.dataUpdatedAt)} · checks for new orders every 30 seconds
          </p>
        </div>
        {newCount > 0 && (
          <Button variant="coral" onClick={markSeen}>
            Mark {plural(newCount, 'new order')} as seen
          </Button>
        )}
      </div>

      {orders.data.length === 0 ? (
        <p className="mt-8 rounded-[28px] bg-[#fbf9f2] p-8 text-lg ring-2 ring-ink/8">No orders yet. They&apos;ll show here as customers order.</p>
      ) : (
        <ul className="mt-8 grid gap-4">
          {orders.data.map((order) => {
            const fresh = isNew(order.createdAt)
            return (
              <li
                key={order.orderNumber}
                data-testid="manager-order"
                className={cn('rounded-[28px] p-5 sm:p-6', fresh ? 'bg-[#ffe9e5] ring-[3px] ring-coral' : 'bg-[#fbf9f2] ring-2 ring-ink/8')}
              >
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <p className="flex items-center gap-3 text-2xl font-extrabold tracking-wide">
                    {order.orderNumber}
                    {fresh && <span className="rounded-full bg-coral px-3 py-1 text-sm tracking-normal">New</span>}
                  </p>
                  <p className="text-sm">{formatDateTime(order.createdAt)}</p>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1.2fr]">
                  <div className="space-y-1.5">
                    <p className="font-extrabold">{order.customerName} ({order.customerUsername})</p>
                    <p className="flex items-center gap-2">
                      <Phone className="size-4 shrink-0" aria-hidden />
                      <a href={`tel:${order.customerPhone.replace(/\s/g, '')}`} className="font-extrabold underline">{order.customerPhone}</a>
                    </p>
                    <p className="flex items-start gap-2"><MapPin className="mt-1 size-4 shrink-0" aria-hidden /> {order.deliveryAddress}</p>
                    <p className="text-sm">Payment: <span className="font-extrabold">{paymentLabel[order.paymentMethod]}</span></p>
                  </div>
                  <div className="rounded-[20px] bg-water p-4">
                    <ul className="space-y-1">
                      {order.items.map((line, i) => (
                        <li key={i} className="flex justify-between gap-3">
                          <span>
                            <span className="font-extrabold">{line.quantity} ×</span> {line.name}
                            <span className="text-sm text-ink-soft"> at {formatINR(line.unitPrice)}</span>
                          </span>
                          <span>{formatINR(line.lineTotal)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 flex justify-between border-t-2 border-ink/10 pt-2 font-extrabold">
                      <span>Order total</span>
                      <span>{formatINR(order.total)}</span>
                    </p>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
