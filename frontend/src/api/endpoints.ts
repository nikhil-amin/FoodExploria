import { api } from './client'
import type {
  CheckoutResponse,
  ContactInput,
  DishInput,
  ManagerOrder,
  MenuItem,
  Order,
  PaymentMethod,
  Restaurant,
  RestaurantInput,
  Role,
  SignupInput,
  SiteInfo,
  User,
} from './types'

function dishForm(input: DishInput): FormData {
  const form = new FormData()
  form.append('name', input.name)
  form.append('price', input.price)
  form.append('description', input.description)
  if (input.image) form.append('image', input.image)
  return form
}

export const authApi = {
  me: () => api<User>('/api/auth/me'),
  signup: (input: SignupInput) => api<User>('/api/auth/signup', { method: 'POST', json: input }),
  login: (role: Role, username: string, password: string) =>
    api<User>('/api/auth/login', { method: 'POST', json: { role, username, password } }),
  logout: () => api<void>('/api/auth/logout', { method: 'POST' }),
}

export const publicApi = {
  menu: () => api<MenuItem[]>('/api/menu-items'),
  site: () => api<SiteInfo>('/api/site'),
  contact: (input: ContactInput) => api<void>('/api/contact', { method: 'POST', json: input }),
}

export const orderApi = {
  checkout: (
    checkoutKey: string,
    items: { menuItemId: number; quantity: number }[],
    paymentMethod: PaymentMethod,
    deliveryAddress: string,
  ) =>
    api<CheckoutResponse>('/api/orders/checkout', {
      method: 'POST',
      headers: { 'Idempotency-Key': checkoutKey },
      json: { items, paymentMethod, deliveryAddress },
    }),
  get: (orderNumber: string) => api<Order>(`/api/orders/${encodeURIComponent(orderNumber)}`),
}

export const managerApi = {
  restaurant: () => api<Restaurant>('/api/manager/restaurant'),
  createRestaurant: (input: RestaurantInput) =>
    api<Restaurant>('/api/manager/restaurant', { method: 'POST', json: input }),
  menu: () => api<MenuItem[]>('/api/manager/menu-items'),
  addDish: (input: DishInput) => api<MenuItem>('/api/manager/menu-items', { method: 'POST', form: dishForm(input) }),
  updateDish: (id: number, input: DishInput) =>
    api<MenuItem>(`/api/manager/menu-items/${id}`, { method: 'PUT', form: dishForm(input) }),
  deleteDishes: (ids: number[]) => api<void>('/api/manager/menu-items', { method: 'DELETE', json: { ids } }),
  orders: () => api<ManagerOrder[]>('/api/manager/orders'),
}
