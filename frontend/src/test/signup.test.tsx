import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { SignupInput } from '@/api/types'
import { renderApp } from './render'
import { problem, server } from './server'

async function fillSignup(user: ReturnType<typeof renderApp>['user']) {
  await user.type(screen.getByLabelText('Full name'), 'Kabir Shah')
  await user.type(screen.getByLabelText('Username'), 'kabir.manager')
  await user.type(screen.getByLabelText('Email'), 'kabir@example.com')
  await user.type(screen.getByLabelText('Contact number'), '+91 90000 00004')
  await user.type(screen.getByLabelText('Address'), '8 Beach Road, Mangaluru')
  await user.type(screen.getByLabelText('Password'), 'demo12345')
  await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Sign up' }))
}

describe('signing up', () => {
  it('creates a manager account and shows the welcome page', async () => {
    let body: SignupInput | undefined
    server.use(
      http.post('/api/auth/signup', async ({ request }) => {
        body = (await request.json()) as SignupInput
        return HttpResponse.json({ id: 9, ...body, password: undefined }, { status: 201 })
      }),
      http.post('/api/auth/login', () => HttpResponse.json({ id: 9, ...body, password: undefined })),
    )
    const { user, router } = renderApp('/manager/signup')
    await screen.findByRole('heading', { name: 'Manager sign-up' })
    await fillSignup(user)
    expect(await screen.findByRole('heading', { name: 'Welcome to Food Exploria!' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?role=manager')
    expect(body).toMatchObject({ role: 'MANAGER', username: 'kabir.manager', email: 'kabir@example.com' })
  })

  it('shows a taken username next to the field', async () => {
    server.use(
      http.post('/api/auth/signup', () =>
        problem(409, 'That username or email is already registered.', { username: 'That username is already taken.' }),
      ),
    )
    const { user } = renderApp('/signup')
    await screen.findByRole('heading', { name: 'Customer sign-up' })
    await fillSignup(user)
    expect(await screen.findByText('That username is already taken.')).toBeInTheDocument()
    expect(screen.getByLabelText('Username')).toHaveAttribute('aria-invalid', 'true')
  })

  it('checks the password length before sending', async () => {
    const { user } = renderApp('/signup')
    await screen.findByRole('heading', { name: 'Customer sign-up' })
    await user.type(screen.getByLabelText('Password'), 'short')
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Sign up' }))
    expect(await screen.findAllByRole('alert')).not.toHaveLength(0)
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
  })
})
