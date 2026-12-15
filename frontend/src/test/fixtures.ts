import type { ManagerOrder, MenuItem, Restaurant, User } from '@/api/types'

export const customer: User = {
  id: 1,
  username: 'riya.customer',
  fullName: 'Riya Sharma',
  email: 'riya@example.com',
  phone: '+91 90000 00001',
  address: '12 Lake View Road, Bengaluru',
  role: 'CUSTOMER',
}

export const manager: User = {
  id: 3,
  username: 'meera.manager',
  fullName: 'Meera Iyer',
  email: 'meera@example.com',
  phone: '+91 90000 00003',
  address: '4 Market Street, Mysuru',
  role: 'MANAGER',
}

export const restaurant: Restaurant = {
  id: 1,
  name: 'Spice Route Kitchen',
  email: 'hello@spiceroute.example',
  phone: '+91 90000 10001',
  address: '4 Market Street, Mysuru',
  createdAt: '2026-12-01T10:00:00Z',
}

export const menu: MenuItem[] = [
  {
    id: 1,
    name: 'Pizza',
    description: 'Cheesy and hot.',
    price: 120,
    imageUrl: '/images/seed/pizza.jpg',
    restaurantId: 1,
    restaurantName: 'Spice Route Kitchen',
  },
  {
    id: 2,
    name: 'Pakoras',
    description: 'Crispy fritters.',
    price: 40,
    imageUrl: '/images/seed/pakoras.jpg',
    restaurantId: 2,
    restaurantName: 'Coastal Grill',
  },
]

export const managerOrders: ManagerOrder[] = [
  {
    orderNumber: 'FE261201ABC234',
    createdAt: '2026-12-01T10:00:00Z',
    status: 'PLACED',
    paymentMethod: 'CASH_ON_DELIVERY',
    paymentStatus: 'PENDING',
    customerUsername: 'riya.customer',
    customerName: 'Riya Sharma',
    customerPhone: '+91 90000 00001',
    deliveryAddress: '12 Lake View Road, Bengaluru',
    total: 240,
    items: [{ menuItemId: 1, name: 'Pizza', unitPrice: 120, quantity: 2, lineTotal: 240 }],
  },
]
