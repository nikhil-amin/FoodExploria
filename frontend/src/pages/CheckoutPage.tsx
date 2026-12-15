import { useQuery } from '@tanstack/react-query'
import { Banknote, Smartphone } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { publicApi } from '@/api/endpoints'
import { menuKey } from '@/api/queryKeys'
import type { PaymentMethod } from '@/api/types'
import { useMe } from '@/auth/useAuth'
import { cartTotal } from '@/cart/cartStore'
import { fingerprint, loadCheckout, saveCheckout, type PendingCheckout } from '@/cart/checkoutSession'
import { usePlaceOrder } from '@/cart/usePlaceOrder'
import { useCart, useCartMenuSync } from '@/cart/useCart'
import { Container } from '@/components/layout/Layout'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Textarea } from '@/components/ui/input'
import { cn, formatINR, landFor, plural } from '@/lib/utils'

const methods: { value: PaymentMethod; title: string; text: string; icon: typeof Banknote }[] = [
  { value: 'CASH_ON_DELIVERY', title: 'Cash on delivery', text: 'Pay each restaurant when the food arrives.', icon: Banknote },
  { value: 'ONLINE_DEMO', title: 'Online payment (demo)', text: 'A pretend payment page. No card details, no money taken.', icon: Smartphone },
]

export function CheckoutPage() {
  const { data: user } = useMe()
  const cart = useCart()
  const navigate = useNavigate()
  const placeOrder = usePlaceOrder()
  const menu = useQuery({ queryKey: menuKey, queryFn: publicApi.menu })
  const [checkout, setCheckout] = useState<PendingCheckout>(() => loadCheckout(user?.address ?? '', cart.lines))
  const [addressError, setAddressError] = useState<string | null>(null)
  const [method, setMethod] = useState<PaymentMethod>('CASH_ON_DELIVERY')
  useCartMenuSync(menu.data)

  // A changed cart is a different order, so it gets a new checkout key (state adjusted during render).
  if (checkout.fingerprint !== fingerprint(cart.lines)) {
    const next = loadCheckout(checkout.address, cart.lines)
    setCheckout({ ...next, address: checkout.address })
  }

  if (cart.lines.length === 0 && !placeOrder.isPending && !placeOrder.isSuccess) {
    return <Navigate to="/cart" replace />
  }

  const restaurants = [...new Map(cart.lines.map((l) => [l.restaurantId, l.restaurantName])).entries()]
  const orderCount = restaurants.length

  const validAddress = () => {
    if (!checkout.address.trim()) {
      setAddressError('Enter the delivery address')
      return false
    }
    setAddressError(null)
    saveCheckout(checkout)
    return true
  }

  const submit = () => {
    if (!validAddress()) return
    if (method === 'ONLINE_DEMO') navigate('/checkout/online')
    else placeOrder.mutate({ checkout, paymentMethod: 'CASH_ON_DELIVERY' })
  }

  return (
    <Container className="max-w-5xl">
      <h1 className="display text-5xl sm:text-6xl">Checkout</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <Field label="Delivery address" error={addressError ?? undefined} hint="Every restaurant in this order delivers here.">
            <Textarea
              rows={3}
              value={checkout.address}
              onChange={(e) => {
                const next = { ...checkout, address: e.target.value }
                setCheckout(next)
                saveCheckout(next)
              }}
            />
          </Field>

          <fieldset>
            <legend className="pl-1 text-sm font-extrabold">How would you like to pay?</legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {methods.map(({ value, title, text, icon: Icon }) => (
                <label
                  key={value}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-[24px] p-4 ring-2 transition-colors ring-inset has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-3 has-[input:focus-visible]:outline-ink',
                    method === value ? 'bg-land ring-ink' : 'bg-[#fbf9f2] ring-ink/15 hover:ring-ink/40',
                  )}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={value}
                    checked={method === value}
                    onChange={() => setMethod(value)}
                    className="peer sr-only"
                  />
                  <span aria-hidden className={cn('mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ring-2 ring-ink', method === value && 'bg-ink')}>
                    {method === value && <span className="size-2.5 rounded-full bg-land" />}
                  </span>
                  <span>
                    <span className="flex items-center gap-2 font-extrabold"><Icon className="size-4" aria-hidden /> {title}</span>
                    <span className="mt-1 block text-sm">{text}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <aside aria-label="Order summary" className="h-fit rounded-[28px] border-2 border-ink/12 bg-[#fbf9f2] p-5">
          <p className="font-extrabold">{orderCount > 1 ? `This becomes ${orderCount} orders` : 'Your order'}</p>
          <ul className="mt-3 space-y-4">
            {restaurants.map(([id, name]) => {
              const lines = cart.lines.filter((l) => l.restaurantId === id)
              return (
                <li key={id}>
                  <p className="flex items-center gap-2 text-sm font-extrabold">
                    <span aria-hidden className={cn('size-3 rounded-full', landFor(id).bg)} />
                    {name}
                    <span className="ml-auto">{formatINR(cartTotal(lines))}</span>
                  </p>
                  <ul className="mt-1 space-y-0.5 pl-5 text-sm text-ink-soft">
                    {lines.map((l) => (
                      <li key={l.menuItemId} className="flex justify-between gap-3">
                        <span>{l.quantity} × {l.name}</span>
                        <span>{formatINR(l.price * l.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              )
            })}
          </ul>
          <div className="mt-5 border-t-2 border-ink/10 pt-4">
            <p className="text-sm">Grand total</p>
            <p className="text-4xl font-extrabold" data-testid="grand-total">{formatINR(cart.total)}</p>
            <p className="mt-1 text-sm text-ink-soft">No delivery or service charges.</p>
          </div>
          {placeOrder.isError && (
            <Alert tone="error" className="mt-4">
              {placeOrder.error.message}{' '}
              <Link to="/cart" className="font-extrabold underline">Review your cart</Link>
            </Alert>
          )}
          <Button size="lg" chip live={placeOrder.isPending} className="mt-5 w-full" disabled={placeOrder.isPending} onClick={submit}>
            {placeOrder.isPending
              ? 'Placing your order…'
              : method === 'ONLINE_DEMO'
                ? 'Continue to demo payment'
                : `Place ${plural(orderCount, 'order')} · ${formatINR(cart.total)}`}
          </Button>
          <Button asChild variant="link" className="mt-4">
            <Link to="/cart">Back to cart</Link>
          </Button>
        </aside>
      </div>
    </Container>
  )
}
