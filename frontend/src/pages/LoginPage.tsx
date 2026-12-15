import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import type { Role } from '@/api/types'
import { safeNext, useLogin } from '@/auth/useAuth'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { applyServerErrors } from '@/lib/forms'

const schema = z.object({
  username: z.string().trim().min(1, 'Enter your username'),
  password: z.string().min(1, 'Enter your password'),
})
type LoginForm = z.infer<typeof schema>

export function LoginPage({ role }: { role: Role }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const login = useLogin()
  const [formError, setFormError] = useState<string | null>(null)
  const isManager = role === 'MANAGER'
  const { register, handleSubmit, setError, formState } = useForm<LoginForm>({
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

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card className="p-8">
        <h1 className="text-2xl font-bold">{isManager ? 'Manager Login' : 'User Login'}</h1>
        <p className="mt-1 text-sm text-stone-600">
          {isManager ? 'Log in to your Manager Control Panel.' : 'Log in to order from the Food Zone.'}
        </p>
        {formError && <Alert tone="error" className="mt-4">{formError}</Alert>}
        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          <Field label="Username" error={formState.errors.username?.message}>
            <Input autoComplete="username" {...register('username')} />
          </Field>
          <Field label="Password" error={formState.errors.password?.message}>
            <Input type="password" autoComplete="current-password" {...register('password')} />
          </Field>
          <Button type="submit" className="w-full" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? 'Logging in…' : 'Login'}
          </Button>
        </form>
        <div className="mt-6 space-y-2 text-center text-sm text-stone-600">
          <p>
            New to Food Exploria?{' '}
            <Link className="font-semibold text-brand-700 hover:underline" to={isManager ? '/manager/signup' : '/signup'}>
              Create an account
            </Link>
          </p>
          <p>
            <Link className="text-stone-500 hover:underline" to={isManager ? '/login' : '/manager/login'}>
              {isManager ? 'Customer? Log in here' : 'Restaurant manager? Log in here'}
            </Link>
          </p>
        </div>
      </Card>
    </div>
  )
}
