import { describe, expect, it } from 'vitest'
import { menu } from '@/test/fixtures'
import { cartCount, cartTotal, MAX_QUANTITY, useCartStore } from './cartStore'

const store = () => useCartStore.getState()
const [pizza, pakoras] = menu

describe('cart store', () => {
  it('adds the same dish twice as one line with a bigger quantity', () => {
    store().add('riya', pizza, 1)
    store().add('riya', pizza, 2)
    const lines = store().carts.riya
    expect(lines).toHaveLength(1)
    expect(lines[0].quantity).toBe(3)
  })

  it('caps a line at the maximum quantity and says so', () => {
    store().add('riya', pizza, 20)
    const result = store().add('riya', pizza, 10)
    expect(result).toEqual({ quantity: MAX_QUANTITY, capped: true })
  })

  it('keeps each person’s cart separate', () => {
    store().add('riya', pizza, 1)
    store().add('arjun', pakoras, 2)
    expect(store().carts.riya.map((l) => l.name)).toEqual(['Pizza'])
    expect(store().carts.arjun.map((l) => l.name)).toEqual(['Pakoras'])
  })

  it('changes and removes lines', () => {
    store().add('riya', pizza, 1)
    store().add('riya', pakoras, 1)
    store().setQuantity('riya', pizza.id, 4)
    store().setQuantity('riya', pakoras.id, 0)
    expect(store().carts.riya.map((l) => l.quantity)).toEqual([4, 1])
    store().remove('riya', pizza.id)
    expect(store().carts.riya.map((l) => l.name)).toEqual(['Pakoras'])
    store().clear('riya')
    expect(store().carts.riya).toBeUndefined()
  })

  it('refreshes prices and drops dishes that left the menu', () => {
    store().add('riya', pizza, 2)
    store().add('riya', pakoras, 1)
    store().sync('riya', [{ ...pizza, price: 150 }])
    expect(store().carts.riya).toEqual([expect.objectContaining({ name: 'Pizza', price: 150, quantity: 2 })])
  })

  it('totals and counts lines', () => {
    store().add('riya', pizza, 2)
    store().add('riya', pakoras, 3)
    const lines = store().carts.riya
    expect(cartTotal(lines)).toBe(360)
    expect(cartCount(lines)).toBe(5)
  })
})
