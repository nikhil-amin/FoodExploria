import { Navigate, type RouteObject } from 'react-router'
import { GuestOnly, RequireRole } from '@/auth/guards'
import { Layout } from '@/components/layout/Layout'
import { ManagerLayout } from '@/components/layout/ManagerLayout'
import { AboutPage } from '@/pages/AboutPage'
import { CartPage } from '@/pages/CartPage'
import { CheckoutPage } from '@/pages/CheckoutPage'
import { ContactPage } from '@/pages/ContactPage'
import { FoodZonePage } from '@/pages/FoodZonePage'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { MyOrdersPage } from '@/pages/MyOrdersPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { OrderConfirmationPage } from '@/pages/OrderConfirmationPage'
import { PayOnlinePage } from '@/pages/PayOnlinePage'
import { SignupPage } from '@/pages/SignupPage'
import { WelcomePage } from '@/pages/WelcomePage'

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/contact', element: <ContactPage /> },
      // Anyone can browse the Food Zone; adding to the cart asks a guest to log in.
      { path: '/menu', element: <FoodZonePage /> },
      {
        element: <GuestOnly />,
        children: [
          { path: '/signup', element: <SignupPage role="CUSTOMER" /> },
          { path: '/login', element: <LoginPage role="CUSTOMER" /> },
          { path: '/manager/signup', element: <SignupPage role="MANAGER" /> },
          { path: '/manager/login', element: <LoginPage role="MANAGER" /> },
        ],
      },
      { path: '/welcome', element: <WelcomePage /> },
      {
        element: <RequireRole role="CUSTOMER" />,
        children: [
          { path: '/cart', element: <CartPage /> },
          { path: '/checkout', element: <CheckoutPage /> },
          { path: '/checkout/online', element: <PayOnlinePage /> },
          { path: '/order-confirmation', element: <OrderConfirmationPage /> },
          { path: '/orders', element: <MyOrdersPage /> },
        ],
      },
      {
        element: <RequireRole role="MANAGER" />,
        children: [
          {
            path: '/manager',
            element: <ManagerLayout />,
            HydrateFallback: () => null,
            children: [
              { index: true, element: <Navigate to="/manager/restaurant" replace /> },
              { path: 'restaurant', lazy: async () => ({ Component: (await import('@/pages/manager/MyRestaurantPage')).MyRestaurantPage }) },
              { path: 'menu', lazy: async () => ({ Component: (await import('@/pages/manager/ViewFoodPage')).ViewFoodPage }) },
              { path: 'menu/new', lazy: async () => ({ Component: (await import('@/pages/manager/AddFoodPage')).AddFoodPage }) },
              { path: 'menu/edit', lazy: async () => ({ Component: (await import('@/pages/manager/EditFoodPage')).EditFoodPage }) },
              { path: 'menu/delete', lazy: async () => ({ Component: (await import('@/pages/manager/DeleteFoodPage')).DeleteFoodPage }) },
              { path: 'orders', lazy: async () => ({ Component: (await import('@/pages/manager/ManagerOrdersPage')).ManagerOrdersPage }) },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
