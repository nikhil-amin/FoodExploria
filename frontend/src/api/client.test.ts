import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { problem, server } from '@/test/server'
import { api, ApiError } from './client'

describe('api client', () => {
  it('sends the CSRF token on writes but not on reads', async () => {
    const seen: (string | null)[] = []
    server.use(
      http.get('/api/thing', ({ request }) => {
        seen.push(request.headers.get('X-XSRF-TOKEN'))
        return HttpResponse.json({ ok: true })
      }),
      http.post('/api/thing', ({ request }) => {
        seen.push(request.headers.get('X-XSRF-TOKEN'))
        return HttpResponse.json({ ok: true })
      }),
    )
    await api('/api/thing')
    await api('/api/thing', { method: 'POST', json: {} })
    expect(seen).toEqual([null, 'test-token'])
  })

  it('turns problem details into an ApiError with field errors', async () => {
    server.use(http.post('/api/thing', () => problem(409, 'That username is taken.', { username: 'That username is taken.' })))
    const error = await api('/api/thing', { method: 'POST', json: {} }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, message: 'That username is taken.', fieldErrors: { username: 'That username is taken.' } })
  })

  it('fetches a fresh CSRF token and retries once after a 403', async () => {
    let calls = 0
    let csrfCalls = 0
    server.use(
      http.get('/api/auth/csrf', () => {
        csrfCalls++
        return new HttpResponse(null, { status: 204 })
      }),
      http.post('/api/thing', () => (++calls === 1 ? problem(403, 'Forbidden') : HttpResponse.json({ ok: true }))),
    )
    await expect(api('/api/thing', { method: 'POST', json: {} })).resolves.toEqual({ ok: true })
    expect(calls).toBe(2)
    expect(csrfCalls).toBe(1)
  })

  it('returns nothing for 204 responses', async () => {
    server.use(http.delete('/api/thing', () => new HttpResponse(null, { status: 204 })))
    await expect(api('/api/thing', { method: 'DELETE' })).resolves.toBeUndefined()
  })
})
