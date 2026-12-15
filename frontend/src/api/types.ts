export type Role = 'CUSTOMER' | 'MANAGER'

export interface User {
  id: number
  username: string
  fullName: string
  email: string
  phone: string
  address: string
  role: Role
}

export interface MenuItem {
  id: number
  name: string
  description: string
  price: number
  imageUrl: string
  restaurantId: number
  restaurantName: string
}

export interface Restaurant {
  id: number
  name: string
  email: string
  phone: string
  address: string
  createdAt: string
}

export type PaymentMethod = 'CASH_ON_DELIVERY' | 'ONLINE_DEMO'
export type PaymentStatus = 'PENDING' | 'PAID_DEMO'

export interface OrderLine {
  menuItemId: number | null
  name: string
  unitPrice: number
  quantity: number
  lineTotal: number
}

export interface Order {
  orderNumber: string
  restaurantId: number
  restaurantName: string
  status: 'PLACED'
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  deliveryAddress: string
  total: number
  createdAt: string
  items: OrderLine[]
}

export interface CheckoutResponse {
  orders: Order[]
  grandTotal: number
}

export interface ManagerOrder {
  orderNumber: string
  createdAt: string
  status: 'PLACED'
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  customerUsername: string
  customerName: string
  customerPhone: string
  deliveryAddress: string
  total: number
  items: OrderLine[]
}

export interface SiteInfo {
  supportEmail: string
  supportPhone: string
  facebookUrl: string
  instagramUrl: string
  xUrl: string
}

export interface SignupInput {
  role: Role
  fullName: string
  username: string
  email: string
  phone: string
  address: string
  password: string
}

export interface RestaurantInput {
  name: string
  email: string
  phone: string
  address: string
}

export interface ContactInput {
  name: string
  email: string
  mobile: string
  subject: string
  message: string
}

export interface DishInput {
  name: string
  price: string
  description: string
  image?: File | null
}
