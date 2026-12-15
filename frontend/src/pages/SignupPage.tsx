import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { authApi } from '@/api/endpoints'
import type { Role } from '@/api/types'
import { loginPathFor, useSignup } from '@/auth/useAuth'
import { PasswordInput } from '@/components/PasswordInput'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input, Textarea } from '@/components/ui/input'
import { applyServerErrors, emailSchema, phoneSchema } from '@/lib/forms'

const schema = z.object({
  fullName: z.string().trim().min(1, 'Enter your full name').max(100, 'Use at most 100 characters'),
  username: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_.]{3,30}$/, 'Use 3 to 30 letters, numbers, dots or underscores'),
  email: emailSchema,
  phone: phoneSchema,
  address: z.string().trim().min(1, 'Enter your address').max(255, 'Use at most 255 characters'),
  password: z.string().min(8, 'Use at least 8 characters').max(72, 'Use at most 72 characters'),
})
type SignupForm = z.infer<typeof schema>

export function SignupPage({ role }: { role: Role }) {
  const navigate = useNavigate()
  const signup = useSignup()
  const [formError, setFormError] = useState<string | null>(null)
  const isManager = role === 'MANAGER'
  const { register, handleSubmit, setError, formState } = useForm<SignupForm>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', username: '', email: '', phone: '', address: '', password: '' },
  })
  const errors = formState.errors

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await signup.mutateAsync({ ...values, role })
    } catch (error) {
      setFormError(applyServerErrors(error, setError, Object.keys(schema.shape)))
      return
    }
    const path = `/welcome?role=${isManager ? 'manager' : 'customer'}`
    try {
      // Sign the new account straight in, so nobody types the same details twice. The welcome page
      // stores the user once it is showing, so the guest-only guard here can't redirect first.
      const user = await authApi.login(role, values.username, values.password)
      navigate(path, { state: { fromSignup: true, user }, replace: true })
    } catch {
      navigate(`${path}&signin=failed`, { state: { fromSignup: true }, replace: true })
    }
  })

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
      <section aria-labelledby="signup-title" className="rounded-[32px] border-2 border-ink/12 bg-[#fbf9f2] p-6 sm:p-10">
        <h1 id="signup-title" className="display text-5xl">{isManager ? 'Manager sign-up' : 'Customer sign-up'}</h1>
        <p className="mt-3 text-lg text-ink-soft">
          {isManager ? 'Create a manager account to list your restaurant and its dishes.' : 'Create an account to start ordering.'}
        </p>
        <Alert tone="warning" className="mt-6" title="This is a public demo">
          {isManager
            ? 'Anyone can use the demo accounts. Please use made-up details.'
            : 'Restaurants see your name, phone and address on your orders, and anyone can log in as the demo managers. Please use made-up details.'}
        </Alert>
        {formError && <Alert tone="error" className="mt-4">{formError}</Alert>}
        <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-5 sm:grid-cols-2">
          <Field label="Full name" error={errors.fullName?.message}>
            <Input autoComplete="name" {...register('fullName')} />
          </Field>
          <Field label="Username" error={errors.username?.message}>
            <Input autoComplete="username" autoCapitalize="none" {...register('username')} />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <Input type="email" autoComplete="email" {...register('email')} />
          </Field>
          <Field label="Contact number" error={errors.phone?.message}>
            <Input type="tel" autoComplete="tel" {...register('phone')} />
          </Field>
          <Field label="Address" error={errors.address?.message} className="sm:col-span-2">
            <Textarea rows={2} autoComplete="street-address" {...register('address')} />
          </Field>
          <Field label="Password" error={errors.password?.message} hint="At least 8 characters." className="sm:col-span-2">
            <PasswordInput autoComplete="new-password" {...register('password')} />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" size="lg" chip className="w-full sm:w-auto" disabled={formState.isSubmitting}>
              {formState.isSubmitting ? 'Creating your account…' : 'Sign up'}
            </Button>
          </div>
        </form>
        <p className="mt-8">
          Already have an account?{' '}
          <Link className="font-extrabold underline" to={loginPathFor(role)}>Log in</Link>
        </p>
      </section>
    </div>
  )
}
