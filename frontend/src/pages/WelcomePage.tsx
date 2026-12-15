import { PartyPopper } from 'lucide-react'
import { useEffect } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router'
import type { User } from '@/api/types'
import { useAcceptUser } from '@/auth/useAuth'
import { Button } from '@/components/ui/button'

/** Shown once, straight after sign-up. Opened any other way, it just goes home. */
export function WelcomePage() {
  const [params] = useSearchParams()
  const { state } = useLocation() as { state: { fromSignup?: boolean; user?: User } | null }
  const accept = useAcceptUser()
  const newUser = state?.user
  useEffect(() => {
    if (newUser) accept(newUser)
    // Runs once for the account that just signed up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newUser])
  if (!state?.fromSignup) return <Navigate to="/" replace />

  const isManager = params.get('role') === 'manager'
  const signedIn = params.get('signin') !== 'failed'
  const next = !signedIn
    ? { to: isManager ? '/manager/login' : '/login', text: 'Log in' }
    : isManager
      ? { to: '/manager/restaurant', text: 'Add your restaurant' }
      : { to: '/menu', text: 'Go to the Food Zone' }

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <div className="relative isolate mx-auto flex size-40 items-center justify-center">
        <span aria-hidden className="lobe absolute inset-0 -z-10 bg-land" />
        <PartyPopper className="size-14" aria-hidden />
      </div>
      <h1 className="display mt-8 text-5xl">Welcome to Food Exploria!</h1>
      <p className="mt-4 text-lg">
        {signedIn
          ? isManager
            ? "Your manager account is ready and you're signed in. Add your restaurant, then your dishes."
            : "Your account is ready and you're signed in. Time to fill your cart."
          : 'Your account is ready. Log in to continue.'}
      </p>
      <Button asChild size="lg" chip className="mt-8">
        <Link to={next.to}>{next.text}</Link>
      </Button>
    </div>
  )
}
