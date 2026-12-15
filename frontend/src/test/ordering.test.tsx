import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { CheckoutResponse } from '@/api/types'
import { useCartStore } from '@/cart/cartStore'
import { customer, menu } from './fixtures'
import { renderApp } from './render'
import { server, state } from './server'

const checkoutResult: CheckoutResponse = {
  grandTotal: 280,
  orders: [
    {
      orderNumber: 'FE261215AB2345',
      restaurantId: 1,
      restaurantName: 'Spice Route Kitchen',
      status: 'PLACED',
      paymentMethod: 'CASH_ON_DELIVERY',
      paymentStatus: 'PENDING',
      deliveryAddress: '12 Lake View Road, Bengaluru',
      total: 240,
      createdAt: '2026-12-15T10:00:00Z',
      items: [{ menuItemId: 1, name: 'Pizza', unitPrice: 120, quantity: 2, lineTotal: 240 }],
    },
    {
      orderNumber: 'FE261215CD6789',
      restaurantId: 2,
      restaurantName: 'Coastal Grill',
      status: 'PLACED',
      paymentMethod: 'CASH_ON_DELIVERY',
      paymentStatus: 'PENDING',
      deliveryAddress: '12 Lake View Road, Bengaluru',
      total: 40,
      createdAt: '2026-12-15T10:00:00Z',
      items: [{ menuItemId: 2, name: 'Pakoras', unitPrice: 40, quantity: 1, lineTotal: 40 }],
    },
  ],
}

describe('ordering food', () => {
  it('adds dishes from the Food Zone, merging repeats', async () => {
    state.user = customer
    const { user } = renderApp('/menu')
    await screen.findByTestId('cart-count')
    await user.click(await screen.findByRole('button', { name: 'Add Pizza to cart' }))
    await user.click(await screen.findByRole('button', { name: 'One more Pizza' }))
    expect(screen.getByTestId('cart-count')).toHaveTextContent('2')
    expect(screen.getByLabelText('Quantity of Pizza')).toHaveValue(2)
    expect(useCartStore.getState().carts['riya.customer']).toEqual([expect.objectContaining({ name: 'Pizza', quantity: 2 })])
  })

  it('shows a friendly message when nothing is on the menu', async () => {
    state.user = customer
    state.menu = []
    renderApp('/menu')
    expect(await screen.findByText('Oops! No food is available.')).toBeInTheDocument()
  })

  it('updates the cart total when a quantity changes and removes lines', async () => {
    state.user = customer
    useCartStore.getState().add('riya.customer', menu[0], 1)
    useCartStore.getState().add('riya.customer', menu[1], 1)
    const { user } = renderApp('/cart')
    expect(await screen.findByTestId('cart-total')).toHaveTextContent('160')
    const qty = screen.getByLabelText('Quantity of Pizza')
    await user.clear(qty)
    await user.type(qty, '3')
    expect(screen.getByTestId('cart-total')).toHaveTextContent('400')
    await user.click(screen.getByRole('button', { name: 'Remove Pakoras' }))
    expect(screen.getByTestId('cart-total')).toHaveTextContent('360')
  })

  it('places a cash on delivery order once and shows every order number', async () => {
    state.user = customer
    useCartStore.getState().add('riya.customer', menu[0], 2)
    useCartStore.getState().add('riya.customer', menu[1], 1)
    const requests: { key: string | null; body: unknown }[] = []
    server.use(
      http.post('/api/orders/checkout', async ({ request }) => {
        requests.push({ key: request.headers.get('Idempotency-Key'), body: await request.json() })
        return HttpResponse.json(checkoutResult, { status: 201 })
      }),
      http.get('/api/orders/:number', ({ params }) =>
        HttpResponse.json(checkoutResult.orders.find((o) => o.orderNumber === params.number)),
      ),
    )
    const { user } = renderApp('/checkout')
    expect(await screen.findByTestId('grand-total')).toHaveTextContent('280')
    expect(screen.getByLabelText('Delivery address')).toHaveValue(customer.address)

    expect(screen.getByRole('radio', { name: /Cash on delivery/ })).toBeChecked()
    await user.click(screen.getByRole('button', { name: /Place 2 orders/ }))

    expect(await screen.findByRole('heading', { name: 'Order placed' })).toBeInTheDocument()
    const numbers = await screen.findAllByTestId('order-number')
    expect(numbers.map((n) => n.textContent)).toEqual(['FE261215AB2345', 'FE261215CD6789'])
    expect(requests).toHaveLength(1)
    expect(requests[0].key).toMatch(/^[0-9a-f-]{36}$/)
    expect(requests[0].body).toEqual({
      items: [
        { menuItemId: 1, quantity: 2 },
        { menuItemId: 2, quantity: 1 },
      ],
      paymentMethod: 'CASH_ON_DELIVERY',
      deliveryAddress: customer.address,
    })
    expect(useCartStore.getState().carts['riya.customer']).toBeUndefined()
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByTestId('cart-count')).toHaveTextContent('0')
  })

  it('asks for an address before paying', async () => {
    state.user = { ...customer, address: '' }
    useCartStore.getState().add('riya.customer', menu[0], 1)
    const { user } = renderApp('/checkout')
    await user.click(await screen.findByRole('button', { name: /Place 1 order/ }))
    expect(await screen.findByText('Enter the delivery address')).toBeInTheDocument()
  })

  it('uses the demo payment page without asking for card details', async () => {
    state.user = customer
    useCartStore.getState().add('riya.customer', menu[0], 1)
    let paymentMethod: unknown
    server.use(
      http.post('/api/orders/checkout', async ({ request }) => {
        paymentMethod = ((await request.json()) as { paymentMethod: string }).paymentMethod
        return HttpResponse.json(
          { grandTotal: 120, orders: [{ ...checkoutResult.orders[0], total: 120, paymentMethod: 'ONLINE_DEMO', paymentStatus: 'PAID_DEMO' }] },
          { status: 201 },
        )
      }),
      http.get('/api/orders/:number', () =>
        HttpResponse.json({ ...checkoutResult.orders[0], total: 120, paymentMethod: 'ONLINE_DEMO', paymentStatus: 'PAID_DEMO' }),
      ),
    )
    const { user } = renderApp('/checkout')
    await user.click(await screen.findByRole('radio', { name: /Online payment/ }))
    await user.click(screen.getByRole('button', { name: /Continue to demo payment/ }))
    expect(await screen.findByRole('heading', { name: 'Online payment' })).toBeInTheDocument()
    expect(screen.queryByLabelText(/card/i)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Pay now/ }))
    expect(await screen.findByRole('heading', { name: 'Order placed' })).toBeInTheDocument()
    expect(paymentMethod).toBe('ONLINE_DEMO')
  })

  it('sends an empty cart back to the cart page', async () => {
    state.user = customer
    const { router } = renderApp('/checkout')
    expect(await screen.findByText(/can't smell any food/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/cart')
  })
})
