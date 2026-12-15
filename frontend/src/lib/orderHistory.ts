/**
 * The order numbers this device has placed, per customer. The API looks orders up one number at a
 * time, so this list is what lets "My orders" find them again after the confirmation page.
 */
const KEY = 'foodexploria-orders'
const LIMIT = 50

export interface PlacedOrderRef {
  orderNumber: string
  placedAt: string
}

function readAll(): Record<string, PlacedOrderRef[]> {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, PlacedOrderRef[]>) : {}
  } catch {
    return {}
  }
}

export function rememberOrders(owner: string, orderNumbers: string[]) {
  if (!owner || orderNumbers.length === 0) return
  const all = readAll()
  const known = new Set((all[owner] ?? []).map((o) => o.orderNumber))
  const placedAt = new Date().toISOString()
  const added = orderNumbers.filter((n) => !known.has(n)).map((orderNumber) => ({ orderNumber, placedAt }))
  all[owner] = [...added, ...(all[owner] ?? [])].slice(0, LIMIT)
  localStorage.setItem(KEY, JSON.stringify(all))
}

export function placedOrders(owner: string): PlacedOrderRef[] {
  return owner ? (readAll()[owner] ?? []) : []
}
