import { ShoppingBag, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { useCart } from '@/cart/useCart'
import { Container } from '@/components/layout/Layout'
import { QuantityInput } from '@/components/QuantityInput'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { formatINR } from '@/lib/utils'

export function CartPage() {
  const cart = useCart()

  if (cart.lines.length === 0) {
    return (
      <Container className="text-center">
        <ShoppingBag className="mx-auto size-14 text-stone-400" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold">Your Shopping Cart</h1>
        <p className="mt-2 text-stone-600">Oops! We can&apos;t smell any food here. Go back and order now.</p>
        <Button asChild className="mt-6">
          <Link to="/menu">Go to the Food Zone</Link>
        </Button>
      </Container>
    )
  }

  const restaurants = new Set(cart.lines.map((l) => l.restaurantId)).size

  return (
    <Container>
      <PageHeader title="Your Shopping Cart" subtitle={`${cart.count} item${cart.count === 1 ? '' : 's'} in your cart`} />
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-xs tracking-wide text-stone-500 uppercase">
            <tr>
              <th scope="col" className="px-4 py-3">Food name</th>
              <th scope="col" className="px-4 py-3">Quantity</th>
              <th scope="col" className="px-4 py-3 text-right">Price</th>
              <th scope="col" className="px-4 py-3 text-right">Order total</th>
              <th scope="col" className="px-4 py-3"><span className="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody>
            {cart.lines.map((line) => (
              <tr key={line.menuItemId} className="border-b border-stone-100 last:border-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img src={line.imageUrl} alt="" className="size-12 rounded-lg object-cover" />
                    <div>
                      <p className="font-semibold text-ink">{line.name}</p>
                      <p className="text-xs text-stone-500">{line.restaurantName}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <QuantityInput
                    aria-label={`Quantity of ${line.name}`}
                    className="w-20"
                    value={line.quantity}
                    onChange={(quantity) => cart.setQuantity(line.menuItemId, quantity)}
                  />
                </td>
                <td className="px-4 py-3 text-right">{formatINR(line.price)}</td>
                <td className="px-4 py-3 text-right font-semibold">{formatINR(line.price * line.quantity)}</td>
                <td className="px-4 py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={() => cart.remove(line.menuItemId)} aria-label={`Remove ${line.name}`}>
                    <Trash2 aria-hidden /> Remove
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-stone-50">
              <td colSpan={3} className="px-4 py-4 text-right font-semibold">Total</td>
              <td className="px-4 py-4 text-right text-lg font-bold" data-testid="cart-total">{formatINR(cart.total)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </Card>
      {restaurants > 1 && (
        <p className="mt-4 text-sm text-stone-600">
          Your cart has dishes from {restaurants} restaurants. Each restaurant gets its own order and order number.
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-between gap-3">
        <Button variant="secondary" onClick={cart.clear}>Empty Cart</Button>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="secondary">
            <Link to="/menu">Continue Shopping</Link>
          </Button>
          <Button asChild>
            <Link to="/checkout">Check Out</Link>
          </Button>
        </div>
      </div>
    </Container>
  )
}
