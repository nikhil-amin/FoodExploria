import { ClipboardList, Plus, Store, UtensilsCrossed } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { managerApi } from '@/api/endpoints'
import { managerKeys } from '@/api/queryKeys'
import { useMe } from '@/auth/useAuth'
import { cn, landFor } from '@/lib/utils'
import { useOrdersSeenAt } from '@/pages/manager/ordersSeen'
import { useMyRestaurant } from '@/pages/manager/useRestaurant'

/** Four places: the restaurant, its menu (view, edit and delete live there), adding a dish, and orders. */
const managerSections = [
  { to: '/manager/restaurant', text: 'My restaurant', icon: Store, match: (p: string) => p === '/manager/restaurant' },
  { to: '/manager/menu', text: 'Menu', icon: UtensilsCrossed, match: (p: string) => p.startsWith('/manager/menu') && p !== '/manager/menu/new' },
  { to: '/manager/menu/new', text: 'Add a dish', icon: Plus, match: (p: string) => p === '/manager/menu/new' },
  { to: '/manager/orders', text: 'Orders', icon: ClipboardList, match: (p: string) => p === '/manager/orders' },
]

export function ManagerLayout() {
  const { data: user } = useMe()
  const restaurant = useMyRestaurant()
  const { pathname } = useLocation()
  const activeRef = useRef<HTMLAnchorElement>(null)
  // New orders are signalled on the Orders tab from every manager page, not only on Orders itself.
  const orders = useQuery({
    queryKey: managerKeys.orders,
    queryFn: managerApi.orders,
    enabled: Boolean(restaurant.data),
    refetchInterval: 30_000,
  })
  const seenAt = useOrdersSeenAt(user?.username ?? '')
  const newOrders = orders.data?.filter((o) => !seenAt || o.createdAt > seenAt).length ?? 0

  // On a phone the section strip scrolls sideways; keep the current section in view.
  useEffect(() => {
    activeRef.current?.scrollIntoView?.({ block: 'nearest', inline: 'center' })
  }, [pathname])

  const r = restaurant.data
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-14 sm:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <span aria-hidden className={cn('lobe size-12 shrink-0', r ? landFor(r.id).bg : 'bg-land')} />
          <div>
            <p className="text-sm font-extrabold">Manager panel · Hello {user?.fullName.split(' ')[0] ?? 'Manager'}</p>
            <p className="text-2xl leading-tight font-extrabold">{r?.name ?? 'Your restaurant'}</p>
          </div>
        </div>
      </div>
      <nav aria-label="Manager control panel" className="relative mt-6 -mx-4 sm:mx-0">
        <ul className="flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:px-0">
          {managerSections.map(({ to, text, icon: Icon, match }) => {
            const active = match(pathname)
            return (
              <li key={to} className="shrink-0">
                <NavLink
                  to={to}
                  end
                  ref={active ? activeRef : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative inline-flex h-12 items-center gap-2 rounded-full px-5 font-extrabold transition-colors',
                    active ? 'bg-ink text-water' : 'bg-ink/6 text-ink hover:bg-ink/12',
                  )}
                >
                  <Icon className={cn('size-4', active && 'text-land')} aria-hidden />
                  {text}
                  {to === '/manager/orders' && newOrders > 0 && (
                    <span className="-mr-3 flex h-8 min-w-8 items-center justify-center rounded-full bg-coral px-2 text-sm text-ink tabular-nums">
                      {newOrders}<span className="sr-only"> new</span>
                    </span>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
        <span aria-hidden className="pointer-events-none absolute top-0 left-0 h-12 w-6 bg-gradient-to-r from-water sm:hidden" />
        <span aria-hidden className="pointer-events-none absolute top-0 right-0 h-12 w-8 bg-gradient-to-l from-water sm:hidden" />
      </nav>
      <section className="mt-8 min-w-0">
        <Outlet />
      </section>
    </div>
  )
}
