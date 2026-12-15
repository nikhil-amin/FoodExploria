import { ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useMe } from '@/auth/useAuth'
import { loadCheckout } from '@/cart/checkoutSession'
import { usePlaceOrder } from '@/cart/usePlaceOrder'
import { useCart } from '@/cart/useCart'
import { Container } from '@/components/layout/Layout'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatINR } from '@/lib/utils'

/**
 * Stands in for a real payment gateway. It never asks for card details: Pay Now records the order as
 * paid in demo mode.
 */
export function PayOnlinePage() {
  const { data: user } = useMe()
  const cart = useCart()
  const navigate = useNavigate()
  const placeOrder = usePlaceOrder()
  const [checkout] = useState(() => loadCheckout(user?.address ?? '', cart.lines))

  if (cart.lines.length === 0 && !placeOrder.isPending && !placeOrder.isSuccess) {
    return <Navigate to="/cart" replace />
  }

  return (
    <Container className="max-w-xl">
      <Card className="p-8">
        <h1 className="text-2xl font-bold">Online Payment</h1>
        <Alert tone="warning" className="mt-4" title="Demo payment">
          This is a portfolio demo. No real payment is taken and no card details are collected. Pay Now marks the
          order as paid.
        </Alert>
        <dl className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-stone-600">Amount to pay</dt>
            <dd className="text-xl font-bold" data-testid="pay-total">{formatINR(cart.total)}</dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-stone-600">Deliver to</dt>
            <dd className="text-right">{checkout.address}</dd>
          </div>
        </dl>
        {placeOrder.isError && <Alert tone="error" className="mt-4">{placeOrder.error.message}</Alert>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            size="lg"
            className="flex-1"
            disabled={placeOrder.isPending}
            onClick={() => placeOrder.mutate({ checkout, paymentMethod: 'ONLINE_DEMO' })}
          >
            <ShieldCheck aria-hidden /> {placeOrder.isPending ? 'Processing…' : 'Pay Now'}
          </Button>
          <Button size="lg" variant="secondary" onClick={() => navigate('/checkout')}>
            Cancel
          </Button>
        </div>
      </Card>
    </Container>
  )
}
