import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useCartStore } from '@/cart/cartStore'
import { customer, menu } from './fixtures'
import { renderApp } from './render'
import { state } from './server'

describe('public pages', () => {
  it('home page keeps the 2017 content and sends guests to log in to order', async () => {
    renderApp('/')
    expect(await screen.findByRole('heading', { name: 'Good Food is Good Mood' })).toBeInTheDocument()
    for (const heading of ['No minimum order', 'Welcome to Food Exploria', 'How to order?']) {
      expect(screen.getByRole('heading', { name: new RegExp(heading, 'i') })).toBeInTheDocument()
    }
    expect(screen.getByRole('link', { name: 'Order Now' })).toHaveAttribute('href', '/login?next=%2Fmenu')
    expect(screen.queryByText(/admin/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/live tracking/i)).not.toBeInTheDocument()
  })

  it('home page Order Now goes straight to the Food Zone for a customer', async () => {
    state.user = customer
    renderApp('/')
    const link = await screen.findByRole('link', { name: 'Order Now' })
    await waitFor(() => expect(link).toHaveAttribute('href', '/menu'))
  })

  it('about page tells the team story', async () => {
    renderApp('/about')
    expect(await screen.findByRole('heading', { name: 'Our team' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'About us' })).toBeInTheDocument()
  })

  it('shows a back-to-top button once the page is scrolled', async () => {
    const scrollTo = vi.fn()
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo
    renderApp('/about')
    await screen.findByRole('heading', { name: 'Our team' })
    expect(screen.queryByRole('button', { name: 'Back to top' })).not.toBeInTheDocument()
    Object.defineProperty(window, 'scrollY', { value: 300, configurable: true })
    fireEvent.scroll(window)
    fireEvent.click(await screen.findByRole('button', { name: 'Back to top' }))
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
  })

  it('cart can be emptied in one click and then shows its empty state', async () => {
    state.user = customer
    useCartStore.getState().add('riya.customer', menu[0], 2)
    const { user } = renderApp('/cart')
    expect(await screen.findByRole('link', { name: 'Continue Shopping' })).toHaveAttribute('href', '/menu')
    await user.click(screen.getByRole('button', { name: 'Empty Cart' }))
    expect(await screen.findByText(/can't smell any food/)).toBeInTheDocument()
  })
})
