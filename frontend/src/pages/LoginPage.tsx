import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import type { Role } from '@/api/types'
import { safeNext, useLogin } from '@/auth/useAuth'
import { PasswordInput } from '@/components/PasswordInput'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { applyServerErrors } from '@/lib/forms'
import { cn } from '@/lib/utils'

const schema = z.object({
  username: z.string().trim().min(1, 'Enter your username'),
  password: z.string().min(1, 'Enter your password'),
})
type LoginForm = z.infer<typeof schema>

/** The public demo accounts (PRODUCT.md). All use the same password. */
const DEMO_PASSWORD = 'demo1234'
const demoAccounts: Record<Role, { username: string; note: string; tone: string }[]> = {
  CUSTOMER: [
    { username: 'riya.customer', note: 'Customer', tone: 'bg-land' },
    { username: 'arjun.customer', note: 'Customer', tone: 'bg-pond' },
  ],
  MANAGER: [
    { username: 'meera.manager', note: 'Spice Route Kitchen', tone: 'bg-land' },
    { username: 'kabir.manager', note: 'Coastal Grill', tone: 'bg-pond' },
    { username: 'tara.manager', note: 'The Grand Thali House', tone: 'bg-coral' },
  ],
}

export function LoginPage({ role }: { role: Role }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const login = useLogin()
  const [formError, setFormError] = useState<string | null>(null)
  const isManager = role === 'MANAGER'
  const { register, handleSubmit, setError, setValue, setFocus, formState } = useForm<LoginForm>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await login.mutateAsync({ role, ...values })
      navigate(safeNext(params.get('next'), role), { replace: true })
    } catch (error) {
      setFormError(applyServerErrors(error, setError, []))
    }
  })

  const fillDemo = (username: string) => {
    setValue('username', username, { shouldValidate: true })
    setValue('password', DEMO_PASSWORD, { shouldValidate: true })
    setFocus('password')
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:py-14 lg:grid-cols-[1fr_380px] lg:items-start">
      <section aria-labelledby="login-title" className="rounded-[32px] border-2 border-ink/12 bg-[#fbf9f2] p-6 sm:p-10">
        <h1 id="login-title" className="display text-5xl">{isManager ? 'Manager login' : 'Customer login'}</h1>
        <p className="mt-3 text-lg text-ink-soft">
          {isManager ? 'Run your menu and follow your orders.' : 'Log in to fill your cart and check out.'}
        </p>
        {formError && <Alert tone="error" className="mt-6">{formError}</Alert>}
        <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
          <Field label="Username" error={formState.errors.username?.message}>
            <Input autoComplete="username" autoCapitalize="none" {...register('username')} />
          </Field>
          <Field label="Password" error={formState.errors.password?.message}>
            <PasswordInput autoComplete="current-password" {...register('password')} />
          </Field>
          <Button type="submit" size="lg" chip className="w-full" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? 'Logging in…' : 'Log in'}
          </Button>
        </form>
        <div className="mt-8 space-y-2 text-center">
          <p>
            New to Food Exploria?{' '}
            <Link className="font-extrabold underline" to={isManager ? '/manager/signup' : '/signup'}>Create an account</Link>
          </p>
          <p>
            <Link className="underline" to={isManager ? '/login' : '/manager/login'}>
              {isManager ? 'Ordering food? Customer login' : 'Restaurant manager? Log in here'}
            </Link>
          </p>
        </div>
      </section>

      <aside id="demo" aria-labelledby="demo-title" className="plate scroll-mt-28 bg-sun p-8 sm:p-10">
        <h2 id="demo-title" className="text-2xl font-extrabold">Try the demo</h2>
        <p className="mt-2">
          Tap an account to fill the form. Password for all of them: <span className="font-extrabold">{DEMO_PASSWORD}</span>
        </p>
        <ul className="mt-5 space-y-2">
          {demoAccounts[role].map((a) => (
            <li key={a.username}>
              <button
                type="button"
                onClick={() => fillDemo(a.username)}
                className={cn('flex min-h-12 w-full flex-col items-start justify-center rounded-[22px] px-5 py-2 text-left hover:ring-2 hover:ring-ink hover:ring-inset', a.tone)}
              >
                <span className="font-extrabold">{a.username}</span>
                <span className="text-sm">{a.note}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm">
          {isManager ? (
            <>Ordering instead? <Link className="font-extrabold underline" to="/login#demo">Customer demo accounts</Link></>
          ) : (
            <>Running a restaurant? <Link className="font-extrabold underline" to="/manager/login#demo">Manager demo accounts</Link></>
          )}
        </p>
      </aside>
    </div>
  )
}
