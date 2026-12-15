import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { MenuItem } from '@/api/types'

export const MAX_QUANTITY = 25

export interface CartLine {
  menuItemId: number
  name: string
  price: number
  imageUrl: string
  restaurantId: number
  restaurantName: string
  quantity: number
}

interface CartState {
  /** One cart per username, so two people sharing a browser never see each other's cart. */
  carts: Record<string, CartLine[]>
  add: (owner: string, item: MenuItem, quantity: number) => { quantity: number; capped: boolean }
  setQuantity: (owner: string, menuItemId: number, quantity: number) => void
  remove: (owner: string, menuItemId: number) => void
  clear: (owner: string) => void
  /** Puts back lines taken out by Remove or Empty cart (the Undo in their toasts). */
  restore: (owner: string, lines: CartLine[]) => void
  /** Drops dishes that are no longer on the menu and refreshes names and prices. */
  sync: (owner: string, menu: MenuItem[]) => void
}

const clamp = (n: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.floor(n) || 1))

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      carts: {},
      add: (owner, item, quantity) => {
        const lines = get().carts[owner] ?? []
        const existing = lines.find((l) => l.menuItemId === item.id)
        const wanted = (existing?.quantity ?? 0) + clamp(quantity)
        const next = Math.min(MAX_QUANTITY, wanted)
        const line: CartLine = {
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          imageUrl: item.imageUrl,
          restaurantId: item.restaurantId,
          restaurantName: item.restaurantName,
          quantity: next,
        }
        set((s) => ({
          carts: {
            ...s.carts,
            [owner]: existing ? lines.map((l) => (l.menuItemId === item.id ? line : l)) : [...lines, line],
          },
        }))
        return { quantity: next, capped: wanted > MAX_QUANTITY }
      },
      setQuantity: (owner, menuItemId, quantity) =>
        set((s) => ({
          carts: {
            ...s.carts,
            [owner]: (s.carts[owner] ?? []).map((l) =>
              l.menuItemId === menuItemId ? { ...l, quantity: clamp(quantity) } : l,
            ),
          },
        })),
      remove: (owner, menuItemId) =>
        set((s) => ({
          carts: { ...s.carts, [owner]: (s.carts[owner] ?? []).filter((l) => l.menuItemId !== menuItemId) },
        })),
      clear: (owner) =>
        set((s) => {
          const carts = { ...s.carts }
          delete carts[owner]
          return { carts }
        }),
      restore: (owner, restored) =>
        set((s) => {
          const current = s.carts[owner] ?? []
          const ids = new Set(current.map((l) => l.menuItemId))
          return { carts: { ...s.carts, [owner]: [...current, ...restored.filter((l) => !ids.has(l.menuItemId))] } }
        }),
      sync: (owner, menu) => {
        const lines = get().carts[owner]
        if (!lines?.length) return
        const byId = new Map(menu.map((m) => [m.id, m]))
        const next = lines
          .filter((l) => byId.has(l.menuItemId))
          .map((l) => {
            const m = byId.get(l.menuItemId)!
            return { ...l, name: m.name, price: m.price, imageUrl: m.imageUrl, restaurantName: m.restaurantName }
          })
        const changed = JSON.stringify(next) !== JSON.stringify(lines)
        if (changed) set((s) => ({ carts: { ...s.carts, [owner]: next } }))
      },
    }),
    { name: 'foodexploria-cart', storage: createJSONStorage(() => localStorage), version: 1 },
  ),
)

export function cartTotal(lines: CartLine[]) {
  return lines.reduce((sum, l) => sum + l.price * l.quantity, 0)
}

export function cartCount(lines: CartLine[]) {
  return lines.reduce((sum, l) => sum + l.quantity, 0)
}
