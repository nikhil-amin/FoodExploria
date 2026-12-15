import { zodResolver } from '@hookform/resolvers/zod'
import { ImageUp } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { DishInput, MenuItem } from '@/api/types'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input, Textarea } from '@/components/ui/input'
import { applyServerErrors } from '@/lib/forms'

const MAX_IMAGE = 5 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

const schema = z.object({
  name: z.string().trim().min(1, 'Enter the dish name').max(100, 'Use at most 100 characters'),
  price: z
    .string()
    .trim()
    .min(1, 'Enter the price')
    .refine((v) => /^\d{1,6}(\.\d{1,2})?$/.test(v), 'Enter a price like 120 or 99.50')
    .refine((v) => Number(v) >= 1 && Number(v) <= 100000, 'The price must be between ₹1 and ₹1,00,000'),
  description: z.string().trim().min(1, 'Enter a short description').max(500, 'Use at most 500 characters'),
})
type DishValues = z.infer<typeof schema>

interface DishFormProps {
  dish?: MenuItem
  submitLabel: string
  onSubmit: (input: DishInput) => Promise<unknown>
}

/** Shared by Add Food Item (photo required) and Edit Food Items (photo optional). */
export function DishForm({ dish, submitLabel, onSubmit }: DishFormProps) {
  const [image, setImage] = useState<File | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const { register, handleSubmit, setError, reset, formState } = useForm<DishValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: dish?.name ?? '', price: dish ? String(dish.price) : '', description: dish?.description ?? '' },
  })

  const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image])
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])

  const pickImage = (file: File | null) => {
    setImageError(null)
    if (file && !TYPES.includes(file.type)) {
      setImageError('Use a JPEG, PNG or WebP image.')
      return
    }
    if (file && file.size > MAX_IMAGE) {
      setImageError('The image must be 5 MB or smaller.')
      return
    }
    setImage(file)
  }

  const submit = handleSubmit(async (values) => {
    setFormError(null)
    if (!dish && !image) {
      setImageError('Choose a photo of the dish.')
      return
    }
    try {
      await onSubmit({ ...values, image })
      if (!dish) {
        reset()
        setImage(null)
      }
    } catch (error) {
      const message = applyServerErrors(error, setError, ['name', 'price', 'description'])
      const imageMessage = (error as { fieldErrors?: Record<string, string> }).fieldErrors?.image
      if (imageMessage) setImageError(imageMessage)
      setFormError(message)
    }
  })

  const shown = preview ?? dish?.imageUrl

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      {formError && <Alert tone="error" className="sm:col-span-2">{formError}</Alert>}
      <Field label="Food name" error={formState.errors.name?.message}>
        <Input {...register('name')} />
      </Field>
      <Field label="Price (₹)" error={formState.errors.price?.message}>
        <Input inputMode="decimal" {...register('price')} />
      </Field>
      <Field label="Description" error={formState.errors.description?.message} className="sm:col-span-2">
        <Textarea rows={3} {...register('description')} />
      </Field>
      <Field
        label={dish ? 'New photo (optional)' : 'Photo'}
        error={imageError ?? undefined}
        hint="JPEG, PNG or WebP, up to 5 MB."
        className="sm:col-span-2"
      >
        <Input
          type="file"
          accept={TYPES.join(',')}
          className="h-auto py-2 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-brand-800"
          onChange={(e) => pickImage(e.target.files?.[0] ?? null)}
        />
      </Field>
      <div className="sm:col-span-2">
        {shown ? (
          <img src={shown} alt="Dish preview" className="h-40 w-60 rounded-xl object-cover ring-1 ring-stone-200" />
        ) : (
          <div className="flex h-40 w-60 items-center justify-center rounded-xl border-2 border-dashed border-stone-300 text-stone-400">
            <ImageUp className="size-8" aria-hidden />
          </div>
        )}
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
