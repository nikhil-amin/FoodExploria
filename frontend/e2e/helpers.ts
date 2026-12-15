import { expect, type Page } from '@playwright/test'

export const DEMO_PASSWORD = 'demo1234'

/** A name no earlier run has used, so tests can run again against the same database. */
export function unique(prefix: string) {
  return `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`
}

export async function login(page: Page, role: 'customer' | 'manager', username: string, password = DEMO_PASSWORD) {
  await page.goto(role === 'manager' ? '/manager/login' : '/login')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('main').getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('button', { name: /Log Out/ })).toBeVisible()
}

export async function signup(page: Page, role: 'customer' | 'manager', username: string) {
  await page.goto(role === 'manager' ? '/manager/signup' : '/signup')
  await page.getByLabel('Full name').fill('Test Person')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Email').fill(`${username}@example.com`)
  await page.getByLabel('Contact number').fill('+91 90000 00099')
  await page.getByLabel('Address').fill('1 Test Street, Bengaluru')
  await page.getByLabel('Password').fill('test-pass-123')
  await page.getByRole('main').getByRole('button', { name: 'Sign Up' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome to Food Exploria!' })).toBeVisible()
}
