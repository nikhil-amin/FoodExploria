import { useQueries } from '@tanstack/react-query'
import { ReceiptText } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { orderApi } from '@/api/endpoints'
import { useMe } from '@/auth/useAuth'
import { Container } from '@/components/layout/Layout'
import { OrderTicket } from '@/components/OrderTicket'
import { LoadError } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { Spinner } from '@/components/ui/spinner'
import { placedOrders } from '@/lib/orderHistory'

/** Orders this customer placed from this device, newest first. */
export function MyOrdersPage() {
  const { data: user } = useMe()
  const [refs] = useState(() => placedOrders(user?.username ?? ''))
  const orders = useQueries({
    queries: refs.map((r) => ({ queryKey: ['order', r.orderNumber], queryFn: () => orderApi.get(r.orderNumber), staleTime: 60_000 })),
  })

  return (
    <Container className="max-w-3xl">
      <PageHeader title="My orders" subtitle="Orders you placed on this device. Each restaurant's order has its own number." />
      {refs.length === 0 ? (
        <div className="rounded-[28px] bg-[#fbf9f2] p-8 text-center ring-2 ring-ink/8">
          <ReceiptText className="mx-auto size-10" aria-hidden />
          <p className="mt-3 text-lg font-extrabold">No orders on this device yet.</p>
          <p className="text-ink-soft">Orders you place from now on will be listed here.</p>
          <Button asChild chip className="mt-6"><Link to="/menu">Go to the Food Zone</Link></Button>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.some((o) => o.isPending) && <Spinner label="Loading your orders" />}
          {orders.some((o) => o.isError) && (
            <LoadError what="some of your orders" onRetry={() => orders.forEach((o) => o.isError && void o.refetch())} />
          )}
          {orders.map(({ data }) => (data ? <OrderTicket key={data.orderNumber} order={data} /> : null))}
        </div>
      )}
    </Container>
  )
}
