import { useQuery } from '@tanstack/react-query'
import { Banknote, CreditCard } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { publicApi } from '@/api/endpoints'
import { useMe } from '@/auth/useAuth'
import { fingerprint, loadCheckout, saveCheckout, type PendingCheckout } from '@/cart/checkoutSession'
import { usePlaceOrder } from '@/cart/usePlaceOrder'
import { useCart, useCartMenuSync } from '@/cart/useCart'
import { Container } from '@/components/layout/Layout'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Textarea } from '@/components/ui/input'
import { formatINR } from '@/lib/utils'
import { menuKey } from '@/api/queryKeys'

export function CheckoutPage() {
  const { data: user } = useMe()
  const cart = useCart()
  const navigate = useNavigate()
  const placeOrder = usePlaceOrder()
  const menu = useQuery({ queryKey: menuKey, queryFn: publicApi.menu })
  const [checkout, setCheckout] = useState<PendingCheckout>(() => loadCheckout(user?.address ?? '', cart.lines))
  const [addressError, setAddressError] = useState<string | null>(null)
  useCartMenuSync(menu.data)

  // A changed cart is a different order, so it gets a new checkout key (state adjusted during render).
  if (checkout.fingerprint !== fingerprint(cart.lines)) {
    const next = loadCheckout(checkout.address, cart.lines)
    setCheckout({ ...next, address: checkout.address })
  }

  if (cart.lines.length === 0 && !placeOrder.isPending && !placeOrder.isSuccess) {
    return <Navigate to="/cart" replace />
  }

  const validAddress = () => {
    if (!checkout.address.trim()) {
      setAddressError('Enter the delivery address')
      return false
    }
    setAddressError(null)
    saveCheckout(checkout)
    return true
  }

  return (
    <Container className="max-w-3xl">
      <h1 className="text-3xl font-bold">Choose your payment option</h1>
      <Card className="mt-6 p-6">
        <p className="text-stone-600">Grand Total</p>
        <p className="text-4xl font-extrabold text-ink" data-testid="grand-total">{formatINR(cart.total)}</p>
        <p className="mt-1 text-sm text-stone-500">including all service charges. (no delivery charges applied)</p>
        <ul className="mt-4 divide-y divide-stone-100 text-sm">
          {cart.lines.map((l) => (
            <li key={l.menuItemId} className="flex justify-between py-2">
              <span>
                {l.quantity} × {l.name} <span className="text-stone-500">({l.restaurantName})</span>
              </span>
              <span className="font-medium">{formatINR(l.price * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <Field label="Delivery address" error={addressError ?? undefined} className="mt-6">
          <Textarea
            rows={2}
            value={checkout.address}
            onChange={(e) => {
              const next = { ...checkout, address: e.target.value }
              setCheckout(next)
              saveCheckout(next)
            }}
          />
        </Field>
        {placeOrder.isError && (
          <Alert tone="error" className="mt-4">
            {placeOrder.error.message}{' '}
            <Link to="/cart" className="font-semibold underline">Review your cart</Link>
          </Alert>
        )}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Button size="lg" onClick={() => validAddress() && navigate('/checkout/online')}>
            <CreditCard aria-hidden /> Pay Online
          </Button>
          <Button
            size="lg"
            variant="secondary"
            disabled={placeOrder.isPending}
            onClick={() => validAddress() && placeOrder.mutate({ checkout, paymentMethod: 'CASH_ON_DELIVERY' })}
          >
            <Banknote aria-hidden /> {placeOrder.isPending ? 'Placing your order…' : 'Cash On Delivery'}
          </Button>
        </div>
        <Button asChild variant="link" className="mt-4 px-0">
          <Link to="/cart">Go back to cart</Link>
        </Button>
      </Card>
    </Container>
  )
}
