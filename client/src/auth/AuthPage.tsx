import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ApiError, errorMessage } from '../api/http.ts'
import { errorText, input, label, primaryButton } from '../ui.ts'
import { useAuth } from './useAuth.ts'

/** The login form, or the signup form (which also asks for a name). */
export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { user, login, signup } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<ApiError | Error | null>(null)
  const [isSubmitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  const isSignup = mode === 'signup'
  const fieldErrors = error instanceof ApiError ? error.fields : {}
  const hasFieldErrors = Object.keys(fieldErrors).length > 0

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      if (isSignup) await signup({ name, email, password })
      else await login({ email, password })
    } catch (caught) {
      setError(caught instanceof Error ? caught : new Error(errorMessage(caught)))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-full items-center justify-center bg-paper p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 rounded-3xl border border-line bg-surface p-8 shadow-sm">
        <h1 className="font-serif text-3xl text-ink">
          {isSignup ? 'Create your account' : 'Log in to Support Chat'}
        </h1>

        {isSignup && (
          <div>
            <label htmlFor="name" className={label}>Name</label>
            <input id="name" className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            {fieldErrors.name && <p className={errorText}>{fieldErrors.name}</p>}
          </div>
        )}

        <div>
          <label htmlFor="email" className={label}>Email</label>
          <input id="email" type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          {fieldErrors.email && <p className={errorText}>{fieldErrors.email}</p>}
        </div>

        <div>
          <label htmlFor="password" className={label}>Password</label>
          <input
            id="password"
            type="password"
            className={input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            minLength={isSignup ? 8 : undefined}
            required
          />
          {isSignup && !fieldErrors.password && <p className="mt-1 text-xs text-muted">At least 8 characters</p>}
          {fieldErrors.password && <p className={errorText}>{fieldErrors.password}</p>}
        </div>

        {error && !hasFieldErrors && <p role="alert" className={errorText}>{error.message}</p>}

        <button type="submit" className={`${primaryButton} w-full`} disabled={isSubmitting}>
          {isSignup ? 'Sign up' : 'Log in'}
        </button>

        <p className="text-center text-sm text-muted">
          {isSignup ? 'Already have an account? ' : 'New here? '}
          <Link to={isSignup ? '/login' : '/signup'} className="font-medium text-clay-dark underline-offset-4 hover:underline">
            {isSignup ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </form>
    </main>
  )
}
