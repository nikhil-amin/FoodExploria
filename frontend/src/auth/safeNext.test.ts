import { describe, expect, it } from 'vitest'
import { safeNext } from './useAuth'

describe('safeNext', () => {
  it('keeps a same-site path for the right role', () => {
    expect(safeNext('/cart', 'CUSTOMER')).toBe('/cart')
    expect(safeNext('/manager/orders', 'MANAGER')).toBe('/manager/orders')
  })

  it('ignores links to other sites', () => {
    expect(safeNext('https://evil.example', 'CUSTOMER')).toBe('/menu')
    expect(safeNext('//evil.example', 'CUSTOMER')).toBe('/menu')
    expect(safeNext('/\\evil.example', 'CUSTOMER')).toBe('/menu')
  })

  it('sends each role to its own area', () => {
    expect(safeNext('/manager/orders', 'CUSTOMER')).toBe('/menu')
    expect(safeNext('/cart', 'MANAGER')).toBe('/manager/restaurant')
    expect(safeNext(null, 'MANAGER')).toBe('/manager/restaurant')
  })
})
