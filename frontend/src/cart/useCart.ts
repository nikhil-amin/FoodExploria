import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { MenuItem } from '@/api/types'
import { useMe } from '@/auth/useAuth'
import { cartCount, cartTotal, useCartStore, type CartLine } from './cartStore'

const EMPTY: CartLine[] = []

/** The signed-in customer's cart. */
export function useCart() {
  const { data: user } = useMe()
  const owner = user?.username ?? ''
  const lines = useCartStore((s) => (owner ? (s.carts[owner] ?? EMPTY) : EMPTY))
  const actions = useCartStore(
    useShallow((s) => ({ add: s.add, setQuantity: s.setQuantity, remove: s.remove, clear: s.clear, restore: s.restore })),
  )
  return {
    lines,
    count: cartCount(lines),
    total: cartTotal(lines),
    add: (item: MenuItem, quantity: number) => actions.add(owner, item, quantity),
    setQuantity: (id: number, quantity: number) => actions.setQuantity(owner, id, quantity),
    remove: (id: number) => actions.remove(owner, id),
    clear: () => actions.clear(owner),
    restore: (restored: CartLine[]) => actions.restore(owner, restored),
    /** False for a guest: the Food Zone is open to everyone, ordering needs an account. */
    canOrder: Boolean(owner),
  }
}

/** Keeps the cart's names and prices in step with the latest menu and drops dishes that were removed. */
export function useCartMenuSync(menu: MenuItem[] | undefined) {
  const { data: user } = useMe()
  const owner = user?.username ?? ''
  const sync = useCartStore((s) => s.sync)
  useEffect(() => {
    if (owner && menu) sync(owner, menu)
  }, [owner, menu, sync])
}
