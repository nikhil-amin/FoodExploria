/** Thin fetch wrapper: same-origin session cookie, CSRF header, RFC 9457 problem details as ApiError. */

export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string>

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

const CSRF_COOKIE = 'XSRF-TOKEN'
const CSRF_HEADER = 'X-XSRF-TOKEN'

function readCookie(name: string): string | null {
  const match = document.cookie.split('; ').find((part) => part.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null
}

/** Asks the server for a CSRF cookie. Called before the first state-changing request. */
export async function refreshCsrf(): Promise<void> {
  await fetch('/api/auth/csrf', { credentials: 'same-origin' })
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  json?: unknown
  form?: FormData
  headers?: Record<string, string>
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = { Accept: 'application/json', ...options.headers }
  let body: BodyInit | undefined
  if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.json)
  } else if (options.form) {
    body = options.form
  }
  if (method !== 'GET') {
    if (!readCookie(CSRF_COOKIE)) {
      await refreshCsrf()
    }
    const token = readCookie(CSRF_COOKIE)
    if (token) {
      headers[CSRF_HEADER] = token
    }
  }
  return fetch(path, { method, headers, body, credentials: 'same-origin' })
}

async function toError(response: Response): Promise<ApiError> {
  let detail = 'Something went wrong. Please try again.'
  let errors: Record<string, string> = {}
  try {
    const problem = (await response.json()) as { detail?: string; errors?: Record<string, string> }
    if (problem.detail) detail = problem.detail
    if (problem.errors) errors = problem.errors
  } catch {
    // not JSON; keep the generic message
  }
  return new ApiError(response.status, detail, errors)
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response = await send(path, options)
  if (response.status === 403 && (options.method ?? 'GET') !== 'GET') {
    // The CSRF token may have rotated (for example after logging out); fetch a fresh one and retry once.
    await refreshCsrf()
    response = await send(path, options)
  }
  if (!response.ok) {
    throw await toError(response)
  }
  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    return undefined as T
  }
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}
