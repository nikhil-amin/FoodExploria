import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { MenuItem } from '@/api/types'
import { manager, managerOrders, menu, restaurant } from './fixtures'
import { renderApp } from './render'
import { problem, server, state } from './server'

describe('manager control panel', () => {
  it('asks a new manager to add their restaurant before dishes', async () => {
    state.user = manager
    renderApp('/manager/menu/new')
    expect(await screen.findByText('Add your restaurant first')).toBeInTheDocument()
  })

  it('adds a restaurant', async () => {
    state.user = manager
    let body: unknown
    server.use(
      http.post('/api/manager/restaurant', async ({ request }) => {
        body = await request.json()
        state.restaurant = restaurant
        return HttpResponse.json(restaurant, { status: 201 })
      }),
    )
    const { user } = renderApp('/manager/restaurant')
    await screen.findByRole('heading', { name: 'Add your restaurant' })
    await user.type(screen.getByLabelText('Restaurant name'), restaurant.name)
    await user.type(screen.getByLabelText('Email'), restaurant.email)
    await user.type(screen.getByLabelText('Contact number'), restaurant.phone)
    await user.type(screen.getByLabelText('Address'), restaurant.address)
    await user.click(screen.getByRole('button', { name: 'Add restaurant' }))
    expect(await screen.findByRole('heading', { name: restaurant.name })).toBeInTheDocument()
    expect(body).toEqual({ name: restaurant.name, email: restaurant.email, phone: restaurant.phone, address: restaurant.address })
  })

  it('needs a photo for a new dish and shows the server’s field errors', async () => {
    state.user = manager
    state.restaurant = restaurant
    server.use(
      http.post('/api/manager/menu-items', () =>
        problem(400, 'Check the highlighted fields.', { image: 'Use a JPEG, PNG or WebP image.' }),
      ),
    )
    const { user } = renderApp('/manager/menu/new')
    await screen.findByRole('heading', { name: 'Add a dish' })
    await user.type(screen.getByLabelText('Food name'), 'Masala Dosa')
    await user.type(screen.getByLabelText('Price (₹)'), '80')
    await user.type(screen.getByLabelText('Description'), 'Crisp and golden.')
    await user.click(screen.getByRole('button', { name: 'Add dish' }))
    expect(await screen.findByText('Choose a photo of the dish.')).toBeInTheDocument()

    await user.upload(screen.getByLabelText('Photo'), new File(['fake'], 'dosa.png', { type: 'image/png' }))
    await user.click(screen.getByRole('button', { name: 'Add dish' }))
    expect(await screen.findByText('Check the highlighted fields.')).toBeInTheDocument()
    expect(screen.getByText('Use a JPEG, PNG or WebP image.')).toBeInTheDocument()
  })

  it('checks the price format before sending', async () => {
    state.user = manager
    state.restaurant = restaurant
    const { user } = renderApp('/manager/menu/new')
    await screen.findByRole('heading', { name: 'Add a dish' })
    await user.type(screen.getByLabelText('Price (₹)'), '12.345')
    await user.click(screen.getByRole('button', { name: 'Add dish' }))
    expect(await screen.findByText('Enter a price like 120 or 99.50')).toBeInTheDocument()
  })

  it('sends the dish form as multipart with the photo', async () => {
    state.user = manager
    state.restaurant = restaurant
    let fields: Record<string, string> = {}
    let fileName = ''
    server.use(
      http.post('/api/manager/menu-items', async ({ request }) => {
        const form = await request.formData()
        fields = { name: String(form.get('name')), price: String(form.get('price')), description: String(form.get('description')) }
        fileName = (form.get('image') as File).name
        const dish: MenuItem = { ...menu[0], id: 9, name: fields.name }
        return HttpResponse.json(dish, { status: 201 })
      }),
    )
    const { user } = renderApp('/manager/menu/new')
    await screen.findByRole('heading', { name: 'Add a dish' })
    await user.type(screen.getByLabelText('Food name'), 'Masala Dosa')
    await user.type(screen.getByLabelText('Price (₹)'), '80.50')
    await user.type(screen.getByLabelText('Description'), 'Crisp and golden.')
    await user.upload(screen.getByLabelText('Photo'), new File(['fake'], 'dosa.png', { type: 'image/png' }))
    expect(screen.getByAltText('Dish preview')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add dish' }))
    expect(await screen.findByText('Masala Dosa was added to your menu.')).toBeInTheDocument()
    expect(fields).toEqual({ name: 'Masala Dosa', price: '80.50', description: 'Crisp and golden.' })
    expect(fileName).toBe('dosa.png')
  })

  it('edits a dish picked from the list', async () => {
    state.user = manager
    state.restaurant = restaurant
    let price = ''
    server.use(
      http.put('/api/manager/menu-items/:id', async ({ request, params }) => {
        const form = await request.formData()
        price = String(form.get('price'))
        expect(params.id).toBe('1')
        expect(form.get('image')).toBeNull()
        return HttpResponse.json({ ...menu[0], price: Number(price) })
      }),
    )
    const { user } = renderApp('/manager/menu/edit')
    await user.selectOptions(await screen.findByLabelText('Choose a dish to edit'), 'Pizza')
    const priceInput = screen.getByLabelText('Price (₹)')
    expect(priceInput).toHaveValue('120')
    await user.clear(priceInput)
    await user.type(priceInput, '135')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Pizza was updated.')).toBeInTheDocument()
    expect(price).toBe('135')
  })

  it('deletes several dishes after a confirm step', async () => {
    state.user = manager
    state.restaurant = restaurant
    state.menu = [menu[0], { ...menu[1], restaurantId: 1, restaurantName: restaurant.name }]
    let ids: unknown
    server.use(
      http.delete('/api/manager/menu-items', async ({ request }) => {
        ids = ((await request.json()) as { ids: number[] }).ids
        state.menu = []
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { user } = renderApp('/manager/menu/delete')
    const deleteButton = await screen.findByRole('button', { name: 'Delete selected' })
    expect(deleteButton).toBeDisabled()
    await user.click(screen.getByRole('checkbox', { name: /Pizza/ }))
    await user.click(screen.getByRole('checkbox', { name: /Pakoras/ }))
    await user.click(deleteButton)
    expect(screen.getByText(/Delete 2 dishes\? This can.t be undone\./)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete 2 dishes' }))
    expect(await screen.findByText('2 dishes were deleted.')).toBeInTheDocument()
    expect(ids).toEqual([1, 2])
  })

  it('lists orders with customer and payment details', async () => {
    state.user = manager
    state.restaurant = restaurant
    server.use(http.get('/api/manager/orders', () => HttpResponse.json(managerOrders)))
    renderApp('/manager/orders')
    const order = await screen.findByTestId('manager-order')
    expect(within(order).getByText('FE261201ABC234')).toBeInTheDocument()
    expect(within(order).getByText('Riya Sharma (riya.customer)')).toBeInTheDocument()
    expect(within(order).getByText('Cash on delivery')).toBeInTheDocument()
    expect(within(order).getByText('Pizza')).toBeInTheDocument()
  })

  it('lists the manager’s dishes', async () => {
    state.user = manager
    state.restaurant = restaurant
    renderApp('/manager/menu')
    expect(await screen.findByRole('link', { name: 'Edit Pizza' })).toHaveAttribute('href', '/manager/menu/edit?id=1')
    expect(screen.queryByRole('link', { name: 'Edit Pakoras' })).not.toBeInTheDocument()
  })
})
