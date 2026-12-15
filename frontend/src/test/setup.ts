import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { useCartStore } from '@/cart/cartStore'
import { resetState, server } from './server'

// Node's fetch needs absolute URLs; the app uses same-origin paths like the browser does.
// Node's fetch also can't read jsdom's File objects inside a FormData body (a known Vitest and jsdom
// mismatch), so multipart bodies are encoded by hand here. This only affects tests.
let nodeFetch: typeof fetch
async function testFetch(input: RequestInfo | URL, init?: RequestInit) {
  const url = typeof input === 'string' && input.startsWith('/') ? new URL(input, window.location.origin) : input
  if (init?.body instanceof FormData) {
    const boundary = `----test${Math.random().toString(16).slice(2)}`
    const encoder = new TextEncoder()
    const parts: Uint8Array[] = []
    for (const [name, value] of init.body.entries()) {
      if (typeof value === 'string') {
        parts.push(encoder.encode(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`))
      } else {
        parts.push(
          encoder.encode(
            `--${boundary}\r\nContent-Disposition: form-data; name="${name}"; filename="${value.name}"\r\nContent-Type: ${value.type || 'application/octet-stream'}\r\n\r\n`,
          ),
          encoder.encode(await value.text()),
          encoder.encode('\r\n'),
        )
      }
    }
    parts.push(encoder.encode(`--${boundary}--\r\n`))
    const body = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
    let offset = 0
    for (const p of parts) {
      body.set(p, offset)
      offset += p.length
    }
    const headers = new Headers(init.headers)
    headers.set('Content-Type', `multipart/form-data; boundary=${boundary}`)
    return nodeFetch(url, { ...init, headers, body })
  }
  return nodeFetch(url, init)
}

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' })
  // Installed after msw so it runs first and msw sees plain bytes.
  nodeFetch = globalThis.fetch
  globalThis.fetch = testFetch
})
beforeEach(() => {
  resetState()
  localStorage.clear()
  sessionStorage.clear()
  useCartStore.setState({ carts: {} })
  document.cookie = 'XSRF-TOKEN=test-token; path=/'
})
afterEach(() => {
  cleanup()
  server.resetHandlers()
})
afterAll(() => server.close())

// jsdom has no object URLs; the dish form uses them for its image preview.
URL.createObjectURL = () => 'blob:preview'
URL.revokeObjectURL = () => {}

// jsdom has no layout observers; the image carousel uses them.
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}
globalThis.IntersectionObserver ??= NoopObserver as unknown as typeof IntersectionObserver
globalThis.ResizeObserver ??= NoopObserver as unknown as typeof ResizeObserver
window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false,
})) as typeof window.matchMedia
