import { useQuery } from '@tanstack/react-query'
import { managerApi } from '@/api/endpoints'
import { managerKeys } from '@/api/queryKeys'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { formatDateTime, formatINR } from '@/lib/utils'
import { NeedsRestaurant } from './NeedsRestaurant'

export function ManagerOrdersPage() {
  return (
    <NeedsRestaurant>
      <Orders />
    </NeedsRestaurant>
  )
}

const paymentLabel = { CASH_ON_DELIVERY: 'Cash on delivery', ONLINE_DEMO: 'Online (demo)' } as const

function Orders() {
  const orders = useQuery({ queryKey: managerKeys.orders, queryFn: managerApi.orders })
  if (orders.isPending) return <Spinner />
  if (orders.isError) return <Alert tone="error">We couldn&apos;t load your orders. Please refresh.</Alert>
  if (orders.data.length === 0) return <Alert>No orders yet. They&apos;ll show here as customers order.</Alert>
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">View Order Details</h2>
      {orders.data.map((order) => (
        <Card key={order.orderNumber} className="p-5" data-testid="manager-order">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-mono font-semibold">{order.orderNumber}</p>
            <p className="text-sm text-stone-500">{formatDateTime(order.createdAt)}</p>
          </div>
          <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            <div><dt className="inline text-stone-500">Customer: </dt><dd className="inline">{order.customerName} ({order.customerUsername})</dd></div>
            <div><dt className="inline text-stone-500">Phone: </dt><dd className="inline">{order.customerPhone}</dd></div>
            <div className="sm:col-span-2"><dt className="inline text-stone-500">Deliver to: </dt><dd className="inline">{order.deliveryAddress}</dd></div>
            <div><dt className="inline text-stone-500">Payment: </dt><dd className="inline">{paymentLabel[order.paymentMethod]}</dd></div>
          </dl>
          <table className="mt-4 w-full text-left text-sm">
            <thead className="text-stone-500">
              <tr>
                <th scope="col" className="py-1">Dish</th>
                <th scope="col" className="py-1 text-right">Price</th>
                <th scope="col" className="py-1 text-right">Qty</th>
                <th scope="col" className="py-1 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((line, i) => (
                <tr key={i} className="border-t border-stone-100">
                  <td className="py-1.5">{line.name}</td>
                  <td className="py-1.5 text-right">{formatINR(line.unitPrice)}</td>
                  <td className="py-1.5 text-right">{line.quantity}</td>
                  <td className="py-1.5 text-right">{formatINR(line.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-stone-200 font-semibold">
                <td colSpan={3} className="py-2 text-right">Order total</td>
                <td className="py-2 text-right">{formatINR(order.total)}</td>
              </tr>
            </tfoot>
          </table>
        </Card>
      ))}
    </div>
  )
}
