import { zodResolver } from '@hookform/resolvers/zod'
import { Check, ImageUp } from 'lucide-react'
import { useEffect, useId, useMemo, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { DishInput, MenuItem } from '@/api/types'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input, Textarea } from '@/components/ui/input'
import { applyServerErrors } from '@/lib/forms'
import { cn } from '@/lib/utils'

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
  /** Tells the page whether there are unsaved changes. */
  onDirtyChange?: (dirty: boolean) => void
  cancel?: ReactNode
}

/** Shared by Add a dish (photo required) and Edit a dish (photo optional). */
export function DishForm({ dish, submitLabel, onSubmit, onDirtyChange, cancel }: DishFormProps) {
  const [image, setImage] = useState<File | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileId = useId()
  const { register, handleSubmit, setError, reset, formState } = useForm<DishValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: dish?.name ?? '', price: dish ? String(dish.price) : '', description: dish?.description ?? '' },
  })

  const dirty = formState.isDirty || image !== null
  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange])

  const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image])
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])

  const pickImage = (file: File | null) => {
    setImageError(null)
    setSaved(false)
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
    setSaved(false)
    if (!dish && !image) {
      setImageError('Choose a photo of the dish.')
      return
    }
    try {
      await onSubmit({ ...values, image })
      if (!dish) reset()
      else reset(values)
      setImage(null)
      setSaved(true)
    } catch (error) {
      const message = applyServerErrors(error, setError, ['name', 'price', 'description'])
      const imageMessage = (error as { fieldErrors?: Record<string, string> }).fieldErrors?.image
      if (imageMessage) setImageError(imageMessage)
      setFormError(message)
    }
  })

  const shown = preview ?? dish?.imageUrl

  return (
    <form onSubmit={submit} onChange={() => setSaved(false)} noValidate className="grid gap-5 sm:grid-cols-2">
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
      <div className="group/photo sm:col-span-2">
        <Field label={dish ? 'New photo (optional)' : 'Photo'} error={imageError ?? undefined} hint="JPEG, PNG or WebP, up to 5 MB.">
          <input
            id={fileId}
            type="file"
            accept={TYPES.join(',')}
            className="sr-only"
            onChange={(e) => pickImage(e.target.files?.[0] ?? null)}
          />
        </Field>
        {/* The whole tile opens the file picker and also takes a dropped photo. */}
        <label
          htmlFor={fileId}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            pickImage(e.dataTransfer.files?.[0] ?? null)
          }}
          className={cn(
            'mt-3 flex cursor-pointer flex-wrap items-center gap-5 rounded-[26px] border-2 border-dashed p-4 transition-colors group-has-[:focus-visible]/photo:outline-3 group-has-[:focus-visible]/photo:outline-offset-3 group-has-[:focus-visible]/photo:outline-ink',
            dragging ? 'border-ink bg-land/40' : 'border-ink/30 hover:border-ink',
          )}
        >
          {shown ? (
            <img src={shown} alt="Dish preview" className="lobe size-32 object-cover" />
          ) : (
            <span className="lobe flex size-32 items-center justify-center bg-sun">
              <ImageUp className="size-9" aria-hidden />
            </span>
          )}
          <span>
            <span className="block font-extrabold">{shown ? 'Change photo' : 'Choose a photo'}</span>
            <span className="text-sm text-ink-soft">or drop one here</span>
          </span>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Button type="submit" size="lg" chip disabled={formState.isSubmitting}>
          {formState.isSubmitting ? 'Saving…' : submitLabel}
        </Button>
        {cancel}
        {saved && !dirty && (
          <span role="status" className="inline-flex items-center gap-1.5 font-extrabold">
            <Check className="size-4" aria-hidden /> Saved
          </span>
        )}
      </div>
    </form>
  )
}
