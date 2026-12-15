import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { MenuItem, Restaurant, User } from '@/api/types'
import { menu as defaultMenu } from './fixtures'

/** Mutable state the default handlers read, so each test can set who is signed in and what exists. */
export const state: { user: User | null; menu: MenuItem[]; restaurant: Restaurant | null } = {
  user: null,
  menu: defaultMenu,
  restaurant: null,
}

export function resetState() {
  state.user = null
  state.menu = defaultMenu
  state.restaurant = null
}

const problem = (status: number, detail: string, errors?: Record<string, string>) =>
  HttpResponse.json({ status, detail, ...(errors ? { errors } : {}) }, { status })

export const handlers = [
  http.get('/api/auth/csrf', () => new HttpResponse(null, { status: 204 })),
  http.get('/api/auth/me', () => (state.user ? HttpResponse.json(state.user) : problem(401, 'Please log in to continue.'))),
  http.post('/api/auth/logout', () => {
    state.user = null
    return new HttpResponse(null, { status: 204 })
  }),
  http.get('/api/menu-items', () => HttpResponse.json(state.menu)),
  http.get('/api/site', () =>
    HttpResponse.json({
      supportEmail: 'support@foodexploria.example',
      supportPhone: '+91 00000 00000',
      facebookUrl: '',
      instagramUrl: '',
      xUrl: '',
    }),
  ),
  http.get('/api/manager/restaurant', () =>
    state.restaurant ? HttpResponse.json(state.restaurant) : problem(404, 'You have not added a restaurant yet.'),
  ),
  http.get('/api/manager/menu-items', () => HttpResponse.json(state.menu.filter((m) => m.restaurantId === state.restaurant?.id))),
]

export const server = setupServer(...handlers)
export { problem }
