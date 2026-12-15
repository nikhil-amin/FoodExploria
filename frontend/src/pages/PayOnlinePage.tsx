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
import { formatINR } from '@/lib/utils'

/**
 * Stands in for a real payment gateway. It never asks for card details: Pay now records the order as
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
      <div className="relative isolate overflow-hidden rounded-[32px] bg-pond p-7 sm:p-9">
        <span aria-hidden className="lobe absolute -right-24 -bottom-24 -z-10 size-64 bg-lilac" />
        <h1 className="display text-5xl">Online payment</h1>
        <p className="mt-2 font-extrabold">Demo only: no card details are asked for and no money is taken.</p>
        <dl className="mt-8 space-y-4 rounded-[24px] bg-water p-5">
          <div className="flex items-baseline justify-between gap-4">
            <dt>Amount to pay</dt>
            <dd className="text-3xl font-extrabold" data-testid="pay-total">{formatINR(cart.total)}</dd>
          </div>
          <div className="flex justify-between gap-6 border-t-2 border-ink/10 pt-4">
            <dt>Deliver to</dt>
            <dd className="text-right font-extrabold">{checkout.address}</dd>
          </div>
        </dl>
        <Alert tone="warning" className="mt-4" title="Portfolio demo">
          Pay now marks the order as paid online (demo).
        </Alert>
        {placeOrder.isError && <Alert tone="error" className="mt-4">{placeOrder.error.message}</Alert>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            size="lg"
            variant="ink"
            className="flex-1"
            chip={<ShieldCheck />}
            disabled={placeOrder.isPending}
            live={placeOrder.isPending}
            onClick={() => placeOrder.mutate({ checkout, paymentMethod: 'ONLINE_DEMO' })}
          >
            {placeOrder.isPending ? 'Processing…' : 'Pay now'}
          </Button>
          <Button size="lg" variant="secondary" onClick={() => navigate('/checkout')}>
            Cancel
          </Button>
        </div>
      </div>
    </Container>
  )
}
