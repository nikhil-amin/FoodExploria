import { expect, test } from '@playwright/test'

test('public pages load and link together', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Good Food is Good Mood' })).toBeVisible()
  await expect(page).toHaveTitle(/Food Exploria/)

  await page.goto('/about')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page.goto('/contact')
  await expect(page.getByRole('heading', { name: 'Want to contact Food Exploria?' })).toBeVisible()
  await expect(page.getByText('support@foodexploria.example')).toBeVisible()
})

test('the API is healthy and documented', async ({ request }) => {
  const health = await request.get('/actuator/health')
  expect(health.ok()).toBe(true)
  const docs = await request.get('/api/docs/openapi.json')
  expect(docs.ok()).toBe(true)
  expect((await docs.json()).info.title).toBe('FoodExploria API')
})

test('seed dish photos are served', async ({ request }) => {
  const menu = await request.get('/api/menu-items')
  const dishes = (await menu.json()) as { imageUrl: string }[]
  expect(dishes.length).toBeGreaterThan(0)
  const image = await request.get(dishes[0].imageUrl)
  expect(image.ok()).toBe(true)
  expect(image.headers()['content-type']).toMatch(/^image\//)
})
