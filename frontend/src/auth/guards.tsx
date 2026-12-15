import { type ReactNode, useState } from 'react'
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import type { Role } from '@/api/types'
import { Spinner } from '@/components/ui/spinner'
import { homeFor, loginPathFor, safeNext, useMe } from './useAuth'

/** Shows children only to a signed-in user with the given role. */
export function RequireRole({ role, children }: { role: Role; children?: ReactNode }) {
  const { data: user, isPending } = useMe()
  const location = useLocation()
  // Remember that this page has shown a signed-in user. If the user then goes away (they logged out),
  // send them home rather than to the login page: logging out leaves for home, but the old page can
  // still render once more before that navigation does.
  const [hadUser, setHadUser] = useState(false)
  if (user && !hadUser) setHadUser(true)
  if (isPending) return <Spinner label="Checking your account" />
  if (!user) {
    if (hadUser) return <Navigate to="/" replace />
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`${loginPathFor(role)}?next=${next}`} replace />
  }
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />
  return children ? <>{children}</> : <Outlet />
}

/** Login and sign-up pages send a signed-in user to their own area instead. */
export function GuestOnly({ children }: { children?: ReactNode }) {
  const { data: user, isPending } = useMe()
  const [params] = useSearchParams()
  if (isPending) return <Spinner label="Checking your account" />
  if (user) return <Navigate to={safeNext(params.get('next'), user.role)} replace />
  return children ? <>{children}</> : <Outlet />
}
