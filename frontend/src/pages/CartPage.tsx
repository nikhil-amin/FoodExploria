import { ShoppingBasket, X } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import type { CartLine } from '@/cart/cartStore'
import { cartTotal } from '@/cart/cartStore'
import { useCart } from '@/cart/useCart'
import { Container } from '@/components/layout/Layout'
import { QuantityInput } from '@/components/QuantityInput'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { cn, formatINR, landFor, plural } from '@/lib/utils'

function groupLines(lines: CartLine[]) {
  const groups = new Map<number, { id: number; name: string; lines: CartLine[] }>()
  for (const line of lines) {
    const group = groups.get(line.restaurantId) ?? { id: line.restaurantId, name: line.restaurantName, lines: [] }
    group.lines.push(line)
    groups.set(line.restaurantId, group)
  }
  return [...groups.values()]
}

export function CartPage() {
  const cart = useCart()

  if (cart.lines.length === 0) {
    return (
      <Container className="text-center">
        <div className="relative isolate mx-auto flex size-44 items-center justify-center">
          <span aria-hidden className="lobe absolute inset-0 -z-10 bg-sun" />
          <ShoppingBasket className="size-16" aria-hidden />
        </div>
        <h1 className="display mt-8 text-5xl">Your cart</h1>
        <p className="mt-3 text-lg text-ink-soft">Oops! We can&apos;t smell any food here. Go back and order now.</p>
        <Button asChild size="lg" chip className="mt-8">
          <Link to="/menu">Go to the Food Zone</Link>
        </Button>
      </Container>
    )
  }

  const groups = groupLines(cart.lines)

  const remove = (line: CartLine) => {
    cart.remove(line.menuItemId)
    toast(`${line.name} removed from your cart.`, { action: { label: 'Undo', onClick: () => cart.restore([line]) } })
  }
  const empty = () => {
    const saved = cart.lines
    cart.clear()
    toast(`Your cart is empty (${plural(saved.length, 'dish', 'dishes')} removed).`, {
      action: { label: 'Undo', onClick: () => cart.restore(saved) },
      duration: 8000,
    })
  }

  return (
    <Container className="max-w-4xl">
      <PageHeader
        title="Your cart"
        subtitle={
          groups.length > 1
            ? `${plural(cart.count, 'item')} from ${groups.length} restaurants. Each restaurant gets its own order and order number.`
            : `${plural(cart.count, 'item')} from ${groups[0].name}.`
        }
      />

      <div className="space-y-6">
        {groups.map((group) => {
          const land = landFor(group.id)
          return (
            <section key={group.id} aria-labelledby={`cart-r-${group.id}`} className="overflow-hidden rounded-[28px] border-2 border-ink/12 bg-[#fbf9f2]">
              <div className={cn('flex items-center justify-between gap-3 px-5 py-3', land.bg)}>
                <h2 id={`cart-r-${group.id}`} className="text-xl font-extrabold">{group.name}</h2>
                <p className="font-extrabold">1 order</p>
              </div>
              <ul className="divide-y-2 divide-ink/8">
                {group.lines.map((line) => (
                  <li key={line.menuItemId} className="grid grid-cols-[64px_1fr_auto] items-center gap-x-4 gap-y-3 p-4 sm:grid-cols-[72px_1fr_auto_auto_auto]">
                    <img src={line.imageUrl} alt="" className="lobe aspect-square w-full object-cover" />
                    <div className="min-w-0">
                      <p className="font-extrabold">{line.name}</p>
                      <p className="text-sm text-ink-soft">{formatINR(line.price)} each</p>
                    </div>
                    <p className="text-right text-lg font-extrabold sm:order-last sm:w-24">{formatINR(line.price * line.quantity)}</p>
                    <div className="col-span-3 flex items-center justify-between gap-3 sm:col-span-1 sm:contents">
                      <QuantityInput
                        aria-label={`Quantity of ${line.name}`}
                        value={line.quantity}
                        onChange={(quantity) => cart.setQuantity(line.menuItemId, quantity)}
                      />
                      <Button variant="ghost" size="sm" onClick={() => remove(line)} aria-label={`Remove ${line.name}`} className="h-11">
                        <X aria-hidden /> Remove
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="flex justify-between border-t-2 border-ink/8 px-5 py-3 font-extrabold">
                <span>Subtotal for {group.name}</span>
                <span>{formatINR(cartTotal(group.lines))}</span>
              </p>
            </section>
          )
        })}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-ink px-6 py-5 text-water">
        <div>
          <p className="text-sm">Total{groups.length > 1 ? ` for ${groups.length} orders` : ''}</p>
          <p className="text-3xl font-extrabold tabular-nums" data-testid="cart-total">{formatINR(cart.total)}</p>
        </div>
        <div className="flex w-full flex-col items-center gap-2 sm:w-auto sm:flex-row-reverse sm:gap-4">
          <Button asChild size="lg" chip className="w-full sm:w-auto">
            <Link to="/checkout">Check out</Link>
          </Button>
          <Link to="/menu" className="inline-flex h-11 items-center px-3 font-extrabold underline">Continue shopping</Link>
        </div>
      </div>

      {/* Kept well apart from the main actions so it is never hit by accident. */}
      <div className="mt-16 border-t-2 border-dashed border-ink/15 pt-6">
        <Button variant="danger" size="sm" onClick={empty}>Empty cart</Button>
      </div>
    </Container>
  )
}
