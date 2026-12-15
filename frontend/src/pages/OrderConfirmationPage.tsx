import { useQueries } from '@tanstack/react-query'
import { CheckCircle2 } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { orderApi } from '@/api/endpoints'
import { Container } from '@/components/layout/Layout'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { formatINR } from '@/lib/utils'

const paymentLabel = { CASH_ON_DELIVERY: 'Cash on delivery', ONLINE_DEMO: 'Paid online (demo)' } as const

export function OrderConfirmationPage() {
  const [params] = useSearchParams()
  const numbers = (params.get('numbers') ?? '').split(',').filter((n) => /^[A-Z0-9]{6,20}$/.test(n)).slice(0, 20)
  const orders = useQueries({
    queries: numbers.map((n) => ({ queryKey: ['order', n], queryFn: () => orderApi.get(n), staleTime: Infinity })),
  })

  if (numbers.length === 0) {
    return (
      <Container>
        <Alert tone="error">We couldn&apos;t find that order.</Alert>
      </Container>
    )
  }

  const loading = orders.some((o) => o.isPending)
  const failed = orders.some((o) => o.isError)
  const grand = orders.reduce((sum, o) => sum + (o.data?.total ?? 0), 0)

  return (
    <Container className="max-w-3xl">
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-16 text-brand-600" aria-hidden />
        <h1 className="mt-4 text-3xl font-bold">Order Placed Successfully.</h1>
        <p className="mt-2 text-stone-600">Thank you for shopping at Food Exploria! The ordering process is now complete.</p>
      </div>
      {loading && <Spinner label="Loading your order" />}
      {failed && <Alert tone="error" className="mt-6">We couldn&apos;t load one of your orders. Please refresh the page.</Alert>}
      <div className="mt-8 space-y-4">
        {orders.map(({ data: order }) =>
          order ? (
            <Card key={order.orderNumber} className="p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-sm text-stone-500">Your Order Number</p>
                  <p className="font-mono text-2xl font-bold tracking-wider text-brand-800" data-testid="order-number">
                    {order.orderNumber}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{order.restaurantName}</p>
                  <p className="text-sm text-stone-500">{paymentLabel[order.paymentMethod]}</p>
                </div>
              </div>
              <ul className="mt-4 divide-y divide-stone-100 text-sm">
                {order.items.map((item, i) => (
                  <li key={i} className="flex justify-between py-2">
                    <span>{item.quantity} × {item.name}</span>
                    <span>{formatINR(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-right font-bold">Order total {formatINR(order.total)}</p>
            </Card>
          ) : null,
        )}
        {orders.length > 1 && !loading && (
          <p className="text-right text-lg font-bold">Grand total {formatINR(grand)}</p>
        )}
      </div>
      <Card className="mt-8 space-y-4 p-6 text-sm leading-relaxed text-stone-700">
        <h2 className="text-lg font-bold text-ink">Please read the following information about your order.</h2>
        <p>
          Your order has been received and placed into our order processing system. Please make a note of your order
          number and keep it in case you need to contact us about your order.
        </p>
        <h3 className="font-bold text-ink">Your Shopping Cart Has Been Emptied</h3>
        <p>The items you purchased have been removed from your cart.</p>
        <p>You can come back to this page at any time; reloading it keeps your order details.</p>
      </Card>
      <div className="mt-8 text-center">
        <Button asChild>
          <Link to="/menu">Back to the Food Zone</Link>
        </Button>
      </div>
    </Container>
  )
}
