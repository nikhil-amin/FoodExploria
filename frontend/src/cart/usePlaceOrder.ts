import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { orderApi } from '@/api/endpoints'
import type { PaymentMethod } from '@/api/types'
import { menuKey } from '@/api/queryKeys'
import { useMe } from '@/auth/useAuth'
import { rememberOrders } from '@/lib/orderHistory'
import { finishCheckout, type PendingCheckout } from './checkoutSession'
import { useCart } from './useCart'

/** Places the cart once, then empties it and opens the confirmation page. */
export function usePlaceOrder() {
  const cart = useCart()
  const { data: user } = useMe()
  const navigate = useNavigate()
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ checkout, paymentMethod }: { checkout: PendingCheckout; paymentMethod: PaymentMethod }) =>
      orderApi.checkout(
        checkout.key,
        cart.lines.map((l) => ({ menuItemId: l.menuItemId, quantity: l.quantity })),
        paymentMethod,
        checkout.address,
      ),
    onSuccess: (result) => {
      for (const order of result.orders) client.setQueryData(['order', order.orderNumber], order)
      finishCheckout()
      rememberOrders(user?.username ?? '', result.orders.map((o) => o.orderNumber))
      cart.clear()
      const numbers = result.orders.map((o) => o.orderNumber).join(',')
      navigate(`/order-confirmation?numbers=${encodeURIComponent(numbers)}`, { replace: true })
    },
    onError: () => {
      // Prices or dishes may have changed; refresh the menu so the cart can catch up.
      void client.invalidateQueries({ queryKey: menuKey })
    },
  })
}
