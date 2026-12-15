import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Mail, MapPin, Phone } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { managerApi } from '@/api/endpoints'
import { managerKeys } from '@/api/queryKeys'
import { Alert, LoadError } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input, Textarea } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { applyServerErrors, emailSchema, phoneSchema } from '@/lib/forms'
import { cn, landFor } from '@/lib/utils'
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
  if (restaurant.isError) return <LoadError what="your restaurant" onRetry={() => void restaurant.refetch()} />

  if (restaurant.data) {
    const r = restaurant.data
    return (
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section aria-labelledby="restaurant-name" className={cn('relative isolate overflow-hidden rounded-[32px] p-7 sm:p-9', landFor(r.id).bg)}>
          <span aria-hidden className="lobe absolute -right-16 -bottom-20 -z-10 size-64 bg-water/35" />
          <h1 id="restaurant-name" className="display text-5xl">{r.name}</h1>
          <ul className="mt-6 space-y-3 text-lg">
            <li className="flex items-center gap-3"><Mail className="size-5" aria-hidden /> {r.email}</li>
            <li className="flex items-center gap-3"><Phone className="size-5" aria-hidden /> {r.phone}</li>
            <li className="flex items-start gap-3"><MapPin className="mt-1 size-5 shrink-0" aria-hidden /> {r.address}</li>
          </ul>
          <p className="mt-6 text-sm">Editing these details isn&apos;t available yet. Each manager runs one restaurant.</p>
        </section>
        <div className="grid content-start gap-3">
          <Link to="/manager/orders" className="rounded-[28px] bg-sun p-6 hover:ring-2 hover:ring-ink hover:ring-inset">
            <p className="text-2xl font-extrabold">Orders</p>
            <p>See who ordered what, and where to deliver.</p>
          </Link>
          <Link to="/manager/menu" className="rounded-[28px] bg-[#fbf9f2] p-6 ring-2 ring-ink/12 ring-inset hover:ring-ink">
            <p className="text-2xl font-extrabold">Menu</p>
            <p>View, edit and delete your dishes.</p>
          </Link>
          <Link to="/manager/menu/new" className="rounded-[28px] bg-[#fbf9f2] p-6 ring-2 ring-ink/12 ring-inset hover:ring-ink">
            <p className="text-2xl font-extrabold">Add a dish</p>
            <p>Name, price, description and a photo.</p>
          </Link>
        </div>
      </div>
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
    <section aria-labelledby="add-restaurant" className="max-w-3xl rounded-[32px] border-2 border-ink/12 bg-[#fbf9f2] p-6 sm:p-9">
      <h1 id="add-restaurant" className="display text-4xl">Add your restaurant</h1>
      <p className="mt-2 text-lg text-ink-soft">You haven&apos;t added a restaurant yet. Add it here to start listing dishes.</p>
      {formError && <Alert tone="error" className="mt-4">{formError}</Alert>}
      <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-5 sm:grid-cols-2">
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
          <Button type="submit" size="lg" chip disabled={formState.isSubmitting}>
            {formState.isSubmitting ? 'Saving…' : 'Add restaurant'}
          </Button>
        </div>
      </form>
    </section>
  )
}
