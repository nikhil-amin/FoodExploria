import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp } from './render'
import { server } from './server'

describe('contact form', () => {
  it('counts characters left and saves the message', async () => {
    let body: unknown
    server.use(
      http.post('/api/contact', async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 201 })
      }),
    )
    const { user } = renderApp('/contact')
    await screen.findByRole('heading', { name: 'Want to contact Food Exploria?' })
    expect(screen.getByText('140 of 140 characters left')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Name'), 'Asha Rao')
    await user.type(screen.getByLabelText('Email'), 'asha@example.com')
    await user.type(screen.getByLabelText('Mobile number'), '+91 90000 00009')
    await user.type(screen.getByLabelText('Subject'), 'Hello')
    await user.type(screen.getByLabelText('Message'), 'Lovely food')
    expect(screen.getByText('129 of 140 characters left')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(await screen.findByText(/thank|received|sent/i)).toBeInTheDocument()
    expect(body).toEqual({ name: 'Asha Rao', email: 'asha@example.com', mobile: '+91 90000 00009', subject: 'Hello', message: 'Lovely food' })
  })

  it('checks the fields before sending', async () => {
    const { user } = renderApp('/contact')
    await user.click(await screen.findByRole('button', { name: 'Send message' }))
    expect(await screen.findByText('Enter an email')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })
})
