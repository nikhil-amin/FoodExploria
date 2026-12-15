import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { customer, manager } from './fixtures'
import { renderApp } from './render'
import { server, state } from './server'

describe('navigation and access', () => {
  it('shows sign-up and login menus to guests', async () => {
    renderApp('/')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(await within(nav).findByRole('button', { name: /Sign Up/ })).toBeInTheDocument()
    expect(within(nav).getByRole('button', { name: /Login/ })).toBeInTheDocument()
    expect(within(nav).queryByText('Food Zone')).not.toBeInTheDocument()
  })

  it('shows the Food Zone and cart to a customer', async () => {
    state.user = customer
    renderApp('/')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(await within(nav).findByRole('link', { name: 'Food Zone' })).toBeInTheDocument()
    expect(within(nav).getByTestId('cart-count')).toHaveTextContent('0')
    expect(within(nav).queryByText('Manager Control Panel')).not.toBeInTheDocument()
  })

  it('shows the control panel to a manager', async () => {
    state.user = manager
    renderApp('/')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(await within(nav).findByRole('link', { name: 'Manager Control Panel' })).toBeInTheDocument()
    expect(within(nav).queryByText('Food Zone')).not.toBeInTheDocument()
  })

  it('sends a guest to the login page and back after logging in', async () => {
    let loginBody: unknown
    server.use(
      http.post('/api/auth/login', async ({ request }) => {
        loginBody = await request.json()
        state.user = customer
        return HttpResponse.json(customer)
      }),
    )
    const { user, router } = renderApp('/cart')
    expect(await screen.findByRole('heading', { name: 'User Login' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?next=%2Fcart')

    await user.type(screen.getByLabelText('Username'), 'riya.customer')
    await user.type(screen.getByLabelText('Password'), 'demo1234')
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Login' }))

    expect(await screen.findByRole('heading', { name: 'Your Shopping Cart' })).toBeInTheDocument()
    expect(loginBody).toEqual({ role: 'CUSTOMER', username: 'riya.customer', password: 'demo1234' })
  })

  it('shows the server’s message when login fails', async () => {
    server.use(
      http.post('/api/auth/login', () =>
        HttpResponse.json({ status: 401, detail: 'Username or password is invalid.' }, { status: 401 }),
      ),
    )
    const { user } = renderApp('/manager/login')
    await screen.findByRole('heading', { name: 'Manager Login' })
    await user.type(screen.getByLabelText('Username'), 'nobody')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Login' }))
    expect(await screen.findByText('Username or password is invalid.')).toBeInTheDocument()
  })

  it('keeps customers out of the manager area', async () => {
    state.user = customer
    const { router } = renderApp('/manager/orders')
    expect(await screen.findByRole('heading', { name: 'Food Exploria' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/menu')
  })

  it('logs out and returns home', async () => {
    state.user = customer
    const { user, router } = renderApp('/menu')
    await user.click(await screen.findByRole('button', { name: /Log Out/ }))
    expect(await screen.findByRole('button', { name: /Sign Up/ })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('shows a not found page for unknown paths', async () => {
    renderApp('/no-such-page')
    expect(await screen.findByText(/not found|can.t find/i)).toBeInTheDocument()
  })
})
