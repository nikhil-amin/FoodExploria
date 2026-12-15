import { expect, test } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { login, signup, unique } from './helpers.ts'

const photo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/dish.png')

test('a new manager adds a restaurant, then adds, edits and deletes a dish', async ({ page }) => {
  const username = unique('mgr')
  await signup(page, 'manager', username)
  await page.getByRole('main').getByRole('link', { name: 'Add your restaurant' }).click()
  await expect(page).toHaveURL(/\/manager\/restaurant$/)

  await page.getByRole('link', { name: 'Add a dish', exact: true }).click()
  await expect(page.getByText('Add your restaurant first')).toBeVisible()

  await page.getByRole('link', { name: 'My restaurant', exact: true }).click()
  const restaurantName = `Test Kitchen ${username}`
  await page.getByLabel('Restaurant name').fill(restaurantName)
  await page.getByLabel('Email').fill(`${username}@kitchen.example`)
  await page.getByLabel('Contact number').fill('+91 90000 00098')
  await page.getByLabel('Address').fill('2 Test Lane, Mysuru')
  await page.getByRole('button', { name: 'Add restaurant' }).click()
  await expect(page.getByRole('heading', { name: restaurantName })).toBeVisible()

  const dish = `Test Dosa ${username}`
  await page.getByRole('link', { name: 'Add a dish', exact: true }).first().click()
  await page.getByLabel('Food name').fill(dish)
  await page.getByLabel('Price (₹)').fill('85')
  await page.getByLabel('Description').fill('Crisp and golden.')
  await page.getByLabel('Photo').setInputFiles(photo)
  await expect(page.getByAltText('Dish preview')).toBeVisible()
  await page.getByRole('button', { name: 'Add dish' }).click()
  await expect(page.getByText(`${dish} was added to your menu.`)).toBeVisible()

  await page.getByRole('link', { name: 'Menu', exact: true }).click()
  const row = page.getByRole('main').getByRole('listitem').filter({ hasText: dish })
  await expect(row).toContainText('₹85')
  const src = await row.locator('img').getAttribute('src')
  expect(src).toMatch(/^\/images\/uploads\//)
  expect((await page.request.get(src!)).ok()).toBe(true)

  await row.getByRole('link', { name: `Edit ${dish}` }).click()
  await expect(page.getByRole('heading', { name: `Edit ${dish}` })).toBeVisible()
  await page.getByLabel('Price (₹)').fill('95.50')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText(`${dish} was updated.`)).toBeVisible()

  await page.getByRole('link', { name: 'Menu', exact: true }).click()
  await page.getByRole('link', { name: 'Delete dishes…' }).click()
  await page.getByRole('checkbox', { name: new RegExp(dish) }).click()
  await page.getByRole('button', { name: 'Delete selected' }).click()
  await page.getByRole('button', { name: 'Delete 1 dish' }).click()
  await expect(page.getByText('The dish was deleted.')).toBeVisible()
})

test('a demo manager sees orders for their restaurant only', async ({ page }) => {
  await login(page, 'manager', 'meera.manager')
  // The tab's name gains a count ("Orders 3 new") once new orders load, so match its start.
  await page.getByRole('navigation', { name: 'Manager control panel' }).getByRole('link', { name: /^Orders\b/ }).click()
  const orders = page.getByTestId('manager-order')
  await expect(orders.first()).toBeVisible()
  await expect(orders.first().locator('a[href^="tel:"]')).toBeVisible()
  await expect(page.getByText('Coastal Grill')).toHaveCount(0)
})

test('a customer cannot open the manager area', async ({ page }) => {
  await login(page, 'customer', 'riya.customer')
  await page.goto('/manager/orders')
  await expect(page).toHaveURL(/\/menu$/)
  const api = await page.request.get('/api/manager/orders')
  expect(api.status()).toBe(403)
})
