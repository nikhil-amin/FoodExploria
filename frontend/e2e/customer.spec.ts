import { expect, test } from '@playwright/test'
import { login, signup, unique } from './helpers.ts'

test('a new customer signs up, is signed straight in and heads to the Food Zone', async ({ page }) => {
  const username = unique('cust')
  await signup(page, 'customer', username)
  await page.getByRole('main').getByRole('link', { name: 'Go to the Food Zone' }).click()
  await expect(page).toHaveURL(/\/menu$/)
  await expect(page.getByTestId('cart-count')).toHaveText('0')
})

test('a demo customer adds dishes, edits the cart and pays cash on delivery', async ({ page }) => {
  await login(page, 'customer', 'arjun.customer')
  await page.goto('/menu')
  await expect(page.getByRole('heading', { name: 'Food Zone', level: 1 })).toBeVisible()

  // A Spice Route Kitchen dish, then one more from its stepper: one cart line of 2.
  await page.getByRole('button', { name: 'Add Cheese Blast Sandwich to cart' }).click()
  await page.getByRole('button', { name: 'One more Cheese Blast Sandwich' }).click()
  // Spring Rolls come from a different restaurant (Coastal Grill).
  await page.getByRole('button', { name: 'Add Spring Rolls to cart' }).click()
  await expect(page.getByTestId('cart-count')).toHaveText('3')

  await page.getByRole('link', { name: /Cart, 3 items/ }).click()
  await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible()
  const sandwichQty = page.getByLabel('Quantity of Cheese Blast Sandwich')
  await expect(sandwichQty).toHaveValue('2')
  await sandwichQty.fill('3')
  await expect(page.getByTestId('cart-count')).toHaveText('4')
  const cartTotal = await page.getByTestId('cart-total').textContent()

  await page.getByRole('link', { name: 'Check out' }).click()
  await expect(page.getByTestId('grand-total')).toHaveText(cartTotal!)
  await expect(page.getByRole('radio', { name: /Cash on delivery/ })).toBeChecked()
  await page.getByRole('button', { name: /Place 2 orders/ }).click()

  await expect(page.getByRole('heading', { name: 'Order placed' })).toBeVisible()
  const numbers = page.getByTestId('order-number')
  await expect(numbers).toHaveCount(2)
  for (const n of await numbers.allTextContents()) expect(n).toMatch(/^FE\d{6}[2-9A-HJKMNP-Z]{6}$/)
  await expect(page.getByTestId('cart-count')).toHaveText('0')

  // Reloading the confirmation page shows the saved orders again.
  await page.reload()
  await expect(page.getByTestId('order-number')).toHaveCount(2)
})

test('the demo payment page takes no card details', async ({ page }) => {
  await login(page, 'customer', 'riya.customer')
  await page.goto('/menu')
  await page.getByRole('button', { name: 'Add Spring Rolls to cart' }).click()
  await page.goto('/checkout')
  await page.locator('label', { hasText: 'Online payment' }).click()
  await page.getByRole('button', { name: /Continue to demo payment/ }).click()
  await expect(page.getByRole('heading', { name: 'Online payment' })).toBeVisible()
  await expect(page.getByRole('main').getByText(/portfolio demo/i)).toBeVisible()
  await expect(page.getByLabel(/card/i)).toHaveCount(0)
  await page.getByRole('button', { name: /Pay now/ }).click()
  await expect(page.getByRole('heading', { name: 'Order placed' })).toBeVisible()
})

test('a guest is asked to log in before ordering', async ({ page }) => {
  await page.goto('/cart')
  await expect(page.getByRole('heading', { name: 'Customer login' })).toBeVisible()
  await expect(page).toHaveURL(/next=%2Fcart/)
})

test('the contact form saves a message', async ({ page }) => {
  await page.goto('/contact')
  await page.getByLabel('Name').fill('Asha Rao')
  await page.getByLabel('Email').fill('asha@example.com')
  await page.getByLabel('Mobile number').fill('+91 90000 00009')
  await page.getByLabel('Subject').fill('Feedback')
  await page.getByLabel('Message').fill('Lovely food, quick delivery.')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText('Thanks! Your message has been sent.')).toBeVisible()
})

test('a guest who taps Add finds the dish in their cart after logging in', async ({ page }) => {
  await page.goto('/menu')
  await page.getByRole('button', { name: 'Add Spring Rolls to cart' }).click()
  await expect(page.getByRole('heading', { name: 'Customer login' })).toBeVisible()
  await page.getByLabel('Username').fill('riya.customer')
  await page.getByLabel('Password').fill('demo1234')
  await page.locator('main form').getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/menu#restaurant-\d+$/)
  await expect(page.getByTestId('cart-count')).toHaveText('1')
  await expect(page.getByLabel('Quantity of Spring Rolls')).toHaveValue('1')
})
