import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './useAuth.ts'

/** Renders the nested routes for a logged-in user; sends everyone else to /login. */
export function ProtectedRoute() {
  const { user, isLoading } = useAuth()

  if (isLoading) return <p className="p-8 text-sm text-muted">Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}
