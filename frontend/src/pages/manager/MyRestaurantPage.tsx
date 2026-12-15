import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Mail, MapPin, Phone, Store } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { managerApi } from '@/api/endpoints'
import { managerKeys } from '@/api/queryKeys'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Input, Textarea } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { applyServerErrors, emailSchema, phoneSchema } from '@/lib/forms'
import { useMyRestaurant } from './useRestaurant'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter the restaurant name').max(100, 'Use at most 100 characters'),
  email: emailSchema,
  phone: phoneSchema,
  address: z.string().trim().min(1, 'Enter the address').max(255, 'Use at most 255 characters'),
})
type RestaurantForm = z.infer<typeof schema>

export function MyRestaurantPage() {
  const restaurant = useMyRestaurant()
  const client = useQueryClient()
  const [formError, setFormError] = useState<string | null>(null)
  const create = useMutation({
    mutationFn: managerApi.createRestaurant,
    onSuccess: (saved) => {
      client.setQueryData(managerKeys.restaurant, saved)
      toast.success(`${saved.name} is now on Food Exploria.`)
    },
  })
  const { register, handleSubmit, setError, formState } = useForm<RestaurantForm>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', address: '' },
  })

  if (restaurant.isPending) return <Spinner />
  if (restaurant.isError) return <Alert tone="error">We couldn&apos;t load your restaurant. Please refresh.</Alert>

  if (restaurant.data) {
    const r = restaurant.data
    return (
      <Card className="p-6">
        <div className="flex items-center gap-3">
          <Store className="size-8 text-brand-700" aria-hidden />
          <div>
            <p className="text-sm text-stone-500">My Restaurant</p>
            <h2 className="text-2xl font-bold">{r.name}</h2>
          </div>
        </div>
        <ul className="mt-6 space-y-2 text-stone-700">
          <li className="flex items-center gap-2"><Mail className="size-4 text-stone-400" aria-hidden /> {r.email}</li>
          <li className="flex items-center gap-2"><Phone className="size-4 text-stone-400" aria-hidden /> {r.phone}</li>
          <li className="flex items-center gap-2"><MapPin className="size-4 text-stone-400" aria-hidden /> {r.address}</li>
        </ul>
        <p className="mt-6 text-sm text-stone-500">Each manager runs one restaurant. Use the sections on the left to manage its dishes and orders.</p>
      </Card>
    )
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await create.mutateAsync(values)
    } catch (error) {
      setFormError(applyServerErrors(error, setError, Object.keys(schema.shape)))
    }
  })

  return (
    <Card className="p-6">
      <h2 className="text-xl font-bold">Add your restaurant</h2>
      <p className="mt-1 text-sm text-stone-600">You haven&apos;t added a restaurant yet. Add it here to start listing dishes.</p>
      {formError && <Alert tone="error" className="mt-4">{formError}</Alert>}
      <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="Restaurant name" error={formState.errors.name?.message}>
          <Input {...register('name')} />
        </Field>
        <Field label="Email" error={formState.errors.email?.message}>
          <Input type="email" {...register('email')} />
        </Field>
        <Field label="Contact number" error={formState.errors.phone?.message}>
          <Input type="tel" {...register('phone')} />
        </Field>
        <Field label="Address" error={formState.errors.address?.message} className="sm:col-span-2">
          <Textarea rows={2} {...register('address')} />
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? 'Saving…' : 'Add Restaurant'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
