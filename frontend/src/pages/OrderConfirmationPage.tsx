import { useQueries } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { orderApi } from '@/api/endpoints'
import { Container } from '@/components/layout/Layout'
import { OrderTicket } from '@/components/OrderTicket'
import { Alert, LoadError } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { formatINR, plural } from '@/lib/utils'

export function OrderConfirmationPage() {
  const [params] = useSearchParams()
  const numbers = (params.get('numbers') ?? '').split(',').filter((n) => /^[A-Z0-9]{6,20}$/.test(n)).slice(0, 20)
  const orders = useQueries({
    queries: numbers.map((n) => ({ queryKey: ['order', n], queryFn: () => orderApi.get(n), staleTime: Infinity })),
  })

  if (numbers.length === 0) {
    return (
      <Container className="max-w-2xl">
        <Alert tone="error" title="We couldn't find that order.">
          The link is missing its order number. Your orders are all in{' '}
          <Link to="/orders" className="font-extrabold underline">My orders</Link>, or{' '}
          <Link to="/contact" className="font-extrabold underline">contact us</Link>.
        </Alert>
        <Button asChild chip className="mt-6"><Link to="/menu">Go to the Food Zone</Link></Button>
      </Container>
    )
  }

  const loading = orders.some((o) => o.isPending)
  const failed = orders.some((o) => o.isError)
  const grand = orders.reduce((sum, o) => sum + (o.data?.total ?? 0), 0)

  return (
    <>
      <div className="relative isolate overflow-hidden">
        <svg aria-hidden viewBox="0 0 400 260" preserveAspectRatio="none" className="absolute inset-0 -z-10 h-full w-full">
          <path d="M0 0H400V190C350 236 300 206 250 230C196 256 140 262 92 240C52 222 28 196 0 206Z" fill="#8ed462" />
        </svg>
        <div className="mx-auto max-w-3xl px-4 pt-12 pb-20 text-center">
          <span className="pop mx-auto flex size-20 items-center justify-center rounded-full bg-ink text-land">
            <Check className="size-10" strokeWidth={3} aria-hidden />
          </span>
          <h1 className="display mt-6 text-5xl sm:text-6xl">Order placed</h1>
          <p className="mx-auto mt-4 max-w-lg text-lg font-extrabold">
            Your order is in. {numbers.length > 1 ? `You have ${numbers.length} orders, one for each restaurant.` : ''}
          </p>
        </div>
      </div>
      <Container className="max-w-3xl pt-4">
        {loading && <Spinner label="Loading your order" />}
        {failed && <LoadError what="one of your orders" onRetry={() => orders.forEach((o) => o.isError && void o.refetch())} className="mb-6" />}
        <div className="space-y-5">
          {orders.map(({ data: order }) => (order ? <OrderTicket key={order.orderNumber} order={order} /> : null))}
          {orders.length > 1 && !loading && (
            <p className="flex justify-between rounded-[22px] bg-ink px-5 py-4 text-lg font-extrabold text-water">
              <span>Grand total</span>
              <span>{formatINR(grand)}</span>
            </p>
          )}
        </div>
        <section aria-labelledby="next" className="mt-10 rounded-[28px] bg-sun p-6">
          <h2 id="next" className="text-2xl font-extrabold">What happens next</h2>
          <ul className="mt-3 space-y-2 text-base">
            <li>{numbers.length > 1 ? 'Each restaurant sees its own order' : 'The restaurant sees your order'} with your name, phone and delivery address.</li>
            <li>Quote the order number if you contact us. {plural(numbers.length, 'order number')} {numbers.length > 1 ? 'are' : 'is'} saved in My orders on this device.</li>
            <li>This is a demo, so no food will actually arrive.</li>
          </ul>
        </section>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild chip><Link to="/orders">My orders</Link></Button>
          <Button asChild variant="secondary"><Link to="/menu">Back to the Food Zone</Link></Button>
        </div>
      </Container>
    </>
  )
}
