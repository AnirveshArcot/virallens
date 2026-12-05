import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'

/** An error response from the API: `{ error: { code, message, fields? } }`. */
export class ApiError extends Error {
  status: number
  code: string
  fields: Record<string, string>

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

type ErrorBody = { error?: { code: string; message: string; fields?: Record<string, string> } }

export function toApiError(status: number, body: ErrorBody | null | undefined) {
  const error = body?.error
  if (!error) return new ApiError(status, 'UNKNOWN', 'Something went wrong. Please try again.')
  return new ApiError(status, error.code, error.message, error.fields)
}

// Requests go to this same origin, so the browser attaches the auth cookies itself.
export const api = axios.create({ baseURL: '/api' })

let refreshInFlight: Promise<boolean> | null = null

/**
 * Asks the server for a new access token. Every caller that arrives while a
 * refresh is running shares it: a refresh token works only once, so two
 * refreshes at the same time would look like token theft and end the session.
 */
export function refreshSession(): Promise<boolean> {
  refreshInFlight ??= fetch('/api/auth/refresh', { method: 'POST' })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null
    })
  return refreshInFlight
}

type RetriableRequest = InternalAxiosRequestConfig & { alreadyRetried?: boolean }

// When the access token has expired (401), refresh it once and repeat the request.
api.interceptors.response.use(undefined, async (error: AxiosError<ErrorBody>) => {
  const request = error.config as RetriableRequest | undefined
  const isLoginAttempt = request?.url === '/auth/login' || request?.url === '/auth/signup'

  if (error.response?.status === 401 && request && !request.alreadyRetried && !isLoginAttempt) {
    request.alreadyRetried = true
    if (await refreshSession()) return api(request)
  }
  throw toApiError(error.response?.status ?? 0, error.response?.data)
})

/** A message to show the user for any thrown value. */
export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.'
