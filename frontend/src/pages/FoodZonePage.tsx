import { useQuery } from '@tanstack/react-query'
import { Plus, UtensilsCrossed } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { publicApi } from '@/api/endpoints'
import { menuKey } from '@/api/queryKeys'
import type { MenuItem } from '@/api/types'
import { MAX_QUANTITY } from '@/cart/cartStore'
import { useCart, useCartMenuSync } from '@/cart/useCart'
import { QuantityInput } from '@/components/QuantityInput'
import { LoadError } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn, formatINR, landFor, plural } from '@/lib/utils'

/** A dish a guest tried to add, kept while they log in so it lands in the cart when they return. */
const PENDING_ADD = 'foodexploria-pending-add'

interface RestaurantGroup {
  id: number
  name: string
  dishes: MenuItem[]
}

function groupByRestaurant(menu: MenuItem[]): RestaurantGroup[] {
  const groups = new Map<number, RestaurantGroup>()
  for (const item of menu) {
    const group = groups.get(item.restaurantId) ?? { id: item.restaurantId, name: item.restaurantName, dishes: [] }
    group.dishes.push(item)
    groups.set(item.restaurantId, group)
  }
  return [...groups.values()]
}

function DishRow({ item, inCart, onAdd, onQuantity }: {
  item: MenuItem
  inCart: number
  onAdd: (item: MenuItem) => void
  onQuantity: (item: MenuItem, quantity: number) => void
}) {
  return (
    <article
      aria-labelledby={`dish-${item.id}`}
      className={cn(
        'grid grid-cols-[88px_1fr] gap-x-4 rounded-[26px] bg-water p-3 sm:grid-cols-[120px_1fr] sm:p-4',
        inCart ? 'ring-2 ring-ink' : 'ring-1 ring-ink/15',
      )}
    >
      <img src={item.imageUrl} alt="" loading="lazy" className="lobe aspect-square w-full self-start object-cover" />
      <div className="flex min-w-0 flex-col">
        <h3 id={`dish-${item.id}`} className="text-lg leading-tight font-extrabold sm:text-xl">{item.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-ink-soft sm:text-base">{item.description}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          <p className="text-xl font-extrabold tabular-nums">{formatINR(item.price)}</p>
          {inCart > 0 ? (
            <QuantityInput aria-label={`Quantity of ${item.name}`} value={inCart} onChange={(q) => onQuantity(item, q)} />
          ) : (
            <Button variant="sun" chip={<Plus />} onClick={() => onAdd(item)} aria-label={`Add ${item.name} to cart`}>
              Add
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

function RestaurantSection({ group, quantities, onAdd, onQuantity }: {
  group: RestaurantGroup
  quantities: Map<number, number>
  onAdd: (item: MenuItem) => void
  onQuantity: (item: MenuItem, quantity: number) => void
}) {
  const land = landFor(group.id)
  return (
    <section id={`restaurant-${group.id}`} aria-labelledby={`restaurant-${group.id}-name`} className="relative isolate scroll-mt-32">
      {/* Signature: each restaurant stands on its own land. Its coastline rises as the section scrolls in. */}
      <div aria-hidden className="absolute inset-0 -z-10 flex flex-col">
        <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="coast h-8 w-full sm:h-12">
          <path d="M0 40V24C52 4 118 30 196 15C276 0 338 26 400 9V40Z" fill={land.hex} />
        </svg>
        <div className={cn('-my-px flex-1', land.bg)} />
        <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="h-8 w-full sm:h-12">
          <path d="M0 0V18C66 38 130 12 212 27C290 41 344 16 400 31V0Z" fill={land.hex} />
        </svg>
      </div>
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-14 sm:pt-16 sm:pb-20">
        <h2 id={`restaurant-${group.id}-name`} className="display text-4xl sm:text-6xl">{group.name}</h2>
        <p className="mt-2 font-extrabold">{plural(group.dishes.length, 'dish', 'dishes')} · a separate order</p>
        <div className="mt-6 grid gap-3 lg:grid-cols-2">
          {group.dishes.map((item) => (
            <DishRow key={item.id} item={item} inCart={quantities.get(item.id) ?? 0} onAdd={onAdd} onQuantity={onQuantity} />
          ))}
        </div>
      </div>
    </section>
  )
}

export function FoodZonePage() {
  const menu = useQuery({ queryKey: menuKey, queryFn: publicApi.menu })
  const cart = useCart()
  const navigate = useNavigate()
  const { hash } = useLocation()
  useCartMenuSync(menu.data)

  const groups = menu.data ? groupByRestaurant(menu.data) : []
  const quantities = new Map(cart.lines.map((l) => [l.menuItemId, l.quantity]))
  const orderCount = new Set(cart.lines.map((l) => l.restaurantId)).size

  // The cart bar and the count chip confirm an add, so only a capped quantity needs a toast.
  const add = (item: MenuItem) => {
    if (cart.add(item, 1).capped) toast.info(`You can order at most ${MAX_QUANTITY} of each dish.`, { id: 'cart-cap' })
  }
  const onAdd = (item: MenuItem) => {
    if (!cart.canOrder) {
      sessionStorage.setItem(PENDING_ADD, String(item.id))
      toast('Log in to start your order', { description: `${item.name} goes in your cart once you're in.` })
      navigate(`/login?next=${encodeURIComponent(`/menu#restaurant-${item.restaurantId}`)}`)
      return
    }
    add(item)
  }

  // Back from logging in: add the dish the guest picked.
  const canOrder = cart.canOrder
  useEffect(() => {
    if (!canOrder || !menu.data) return
    const id = Number(sessionStorage.getItem(PENDING_ADD))
    sessionStorage.removeItem(PENDING_ADD)
    const item = menu.data.find((m) => m.id === id)
    if (!item) return
    cart.add(item, 1)
    toast.success(`${item.name} is in your cart.`, { id: 'cart-add' })
    // Runs when the user can first order with the menu loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canOrder, menu.data])

  // A link to one restaurant (#restaurant-3) scrolls there once the menu has drawn.
  const loaded = Boolean(menu.data)
  useEffect(() => {
    if (loaded && hash) document.getElementById(hash.slice(1))?.scrollIntoView?.()
  }, [loaded, hash])
  const onQuantity = (item: MenuItem, quantity: number) => cart.setQuantity(item.id, quantity)

  return (
    <>
      <div className="relative isolate overflow-hidden">
        <svg aria-hidden viewBox="0 0 400 300" preserveAspectRatio="none" className="absolute inset-0 -z-10 h-full w-full">
          <path d="M0 0H400V205C360 250 310 222 270 246C222 276 166 300 110 278C64 260 32 222 0 236Z" fill="#8ed462" />
        </svg>
        <div className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:pt-12 sm:pb-28">
          <h1 className="display text-[clamp(4.25rem,15vw,8rem)]">Food Zone</h1>
          <p className="mt-3 max-w-md text-lg font-extrabold">
            {menu.data
              ? `${plural(menu.data.length, 'dish', 'dishes')} from ${plural(groups.length, 'restaurant')}. All demo data.`
              : 'Dishes from local restaurants. All demo data.'}
          </p>
        </div>
      </div>

      {groups.length > 1 && (
        <nav aria-label="Restaurants" className="sticky top-[70px] z-30 bg-water/95 backdrop-blur-sm">
          <ul className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
            {groups.map((g) => (
              <li key={g.id} className="shrink-0">
                <a href={`#restaurant-${g.id}`} className={cn('inline-flex h-11 items-center rounded-full px-5 font-extrabold text-ink hover:ring-2 hover:ring-ink hover:ring-inset', landFor(g.id).bg)}>
                  {g.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="mx-auto max-w-6xl px-4 empty:hidden">
        {menu.isPending && <Spinner label="Loading dishes" />}
        {menu.isError && <LoadError what="the menu" onRetry={() => void menu.refetch()} />}
        {menu.data?.length === 0 && (
          <div className="py-16 text-center">
            <UtensilsCrossed className="mx-auto size-12" aria-hidden />
            <h2 className="mt-4 text-2xl font-extrabold">Oops! No food is available.</h2>
            <p className="text-ink-soft">Stay hungry! Restaurants will add dishes soon.</p>
          </div>
        )}
      </div>
      <div className="space-y-2 pt-4 pb-28 sm:pb-20">
        {groups.map((g) => (
          <RestaurantSection key={g.id} group={g} quantities={quantities} onAdd={onAdd} onQuantity={onQuantity} />
        ))}
      </div>

      {cart.count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:pb-6">
          <Link
            to="/cart"
            className="mx-auto flex h-16 max-w-lg items-center justify-between gap-3 rounded-full bg-coral pr-2 pl-6 font-extrabold text-ink ring-2 ring-ink hover:bg-[#ff8676]"
          >
            <span className="min-w-0 truncate tabular-nums">
              {plural(cart.count, 'item')} · {plural(orderCount, 'order')} · {formatINR(cart.total)}
            </span>
            <span className="flex h-12 shrink-0 items-center rounded-full bg-ink px-5 text-water">View cart</span>
          </Link>
        </div>
      )}
    </>
  )
}
