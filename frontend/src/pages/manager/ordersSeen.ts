import { useSyncExternalStore } from 'react'

/** When a manager last looked at their orders, so newer ones stay marked New until seen. Kept per username. */
const key = (username: string) => `foodexploria-orders-seen:${username}`
const EVENT = 'foodexploria-orders-seen'

export function markOrdersSeen(username: string, newest: string) {
  const seen = localStorage.getItem(key(username))
  if (seen && newest <= seen) return
  localStorage.setItem(key(username), newest)
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

/** The newest order time this manager has seen, or '' if none yet. Updates when it changes anywhere. */
export function useOrdersSeenAt(username: string) {
  return useSyncExternalStore(subscribe, () => localStorage.getItem(key(username)) ?? '')
}
