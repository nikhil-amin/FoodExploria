/**
 * Remembers one checkout attempt across the Checkout and Pay Online pages and page reloads, so a
 * repeated click or a retry after a network error never places the order twice. A changed cart gets
 * a new key, because it is a different order.
 */
import type { CartLine } from './cartStore'

const KEY = 'foodexploria-checkout'

export interface PendingCheckout {
  key: string
  address: string
  fingerprint: string
}

export function fingerprint(lines: CartLine[]) {
  return lines
    .map((l) => `${l.menuItemId}x${l.quantity}`)
    .sort()
    .join(',')
}

export function loadCheckout(defaultAddress: string, lines: CartLine[]): PendingCheckout {
  const current = fingerprint(lines)
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as PendingCheckout | null
    if (saved?.key && saved.fingerprint === current) return saved
  } catch {
    // ignore broken storage
  }
  const fresh = { key: crypto.randomUUID(), address: defaultAddress, fingerprint: current }
  sessionStorage.setItem(KEY, JSON.stringify(fresh))
  return fresh
}

export function saveCheckout(checkout: PendingCheckout) {
  sessionStorage.setItem(KEY, JSON.stringify(checkout))
}

export function finishCheckout() {
  sessionStorage.removeItem(KEY)
}
