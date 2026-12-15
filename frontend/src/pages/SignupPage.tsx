import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import type { Role } from '@/api/types'
import { loginPathFor, useSignup } from '@/auth/useAuth'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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
      navigate(`/welcome?role=${isManager ? 'manager' : 'customer'}`)
    } catch (error) {
      setFormError(applyServerErrors(error, setError, Object.keys(schema.shape)))
    }
  })

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <Card className="p-8">
        <h1 className="text-2xl font-bold">{isManager ? 'Manager Sign-up' : 'User Sign-up'}</h1>
        <p className="mt-1 text-sm text-stone-600">
          {isManager ? 'Create a manager account to list your restaurant and its dishes.' : 'Create an account to start ordering.'}
        </p>
        {formError && <Alert tone="error" className="mt-4">{formError}</Alert>}
        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          <Field label="Full name" error={errors.fullName?.message}>
            <Input autoComplete="name" {...register('fullName')} />
          </Field>
          <Field label="Username" error={errors.username?.message}>
            <Input autoComplete="username" {...register('username')} />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <Input type="email" autoComplete="email" {...register('email')} />
          </Field>
          <Field label="Contact number" error={errors.phone?.message}>
            <Input type="tel" autoComplete="tel" {...register('phone')} />
          </Field>
          <Field label="Address" error={errors.address?.message}>
            <Textarea rows={2} autoComplete="street-address" {...register('address')} />
          </Field>
          <Field label="Password" error={errors.password?.message} hint="At least 8 characters.">
            <Input type="password" autoComplete="new-password" {...register('password')} />
          </Field>
          <Button type="submit" className="w-full" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? 'Creating your account…' : 'Sign Up'}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-stone-600">
          Already have an account?{' '}
          <Link className="font-semibold text-brand-700 hover:underline" to={loginPathFor(role)}>
            Log in
          </Link>
        </p>
      </Card>
    </div>
  )
}
