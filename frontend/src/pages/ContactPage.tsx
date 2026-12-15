import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Mail, Phone } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { publicApi } from '@/api/endpoints'
import { Container } from '@/components/layout/Layout'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Input, Textarea } from '@/components/ui/input'
import { applyServerErrors, emailSchema, phoneSchema } from '@/lib/forms'

export const MAX_MESSAGE = 140

const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(100),
  email: emailSchema,
  mobile: phoneSchema,
  subject: z.string().trim().min(1, 'Enter a subject').max(150),
  message: z.string().trim().min(1, 'Enter your message').max(MAX_MESSAGE, `Use at most ${MAX_MESSAGE} characters`),
})
type ContactForm = z.infer<typeof schema>

export function ContactPage() {
  const site = useQuery({ queryKey: ['site'], queryFn: publicApi.site, staleTime: Infinity })
  const [sent, setSent] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const { register, handleSubmit, control, reset, setError, formState } = useForm<ContactForm>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', mobile: '', subject: '', message: '' },
  })
  const send = useMutation({ mutationFn: publicApi.contact })
  const left = MAX_MESSAGE - (useWatch({ control, name: 'message' })?.length ?? 0)
  const errors = formState.errors

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await send.mutateAsync(values)
      setSent(true)
      reset()
    } catch (error) {
      setFormError(applyServerErrors(error, setError, Object.keys(schema.shape)))
    }
  })

  return (
    <Container>
      <h1 className="text-center text-3xl font-bold">Want to contact Food Exploria?</h1>
      <p className="mt-2 text-center text-stone-600">Here are a few ways to get in touch with us.</p>
      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-xl font-bold">Contact form</h2>
          {sent && (
            <Alert tone="success" className="mt-4" title="Thanks! Your message has been sent.">
              We will get back to you as soon as we can.
            </Alert>
          )}
          {formError && <Alert tone="error" className="mt-4">{formError}</Alert>}
          <form onSubmit={onSubmit} noValidate className="mt-4 space-y-4">
            <Field label="Name" error={errors.name?.message}>
              <Input autoComplete="name" {...register('name')} />
            </Field>
            <Field label="Email" error={errors.email?.message}>
              <Input type="email" autoComplete="email" {...register('email')} />
            </Field>
            <Field label="Mobile number" error={errors.mobile?.message}>
              <Input type="tel" autoComplete="tel" {...register('mobile')} />
            </Field>
            <Field label="Subject" error={errors.subject?.message}>
              <Input {...register('subject')} />
            </Field>
            <Field
              label="Message"
              error={errors.message?.message}
              hint={<span aria-live="polite">{left} of {MAX_MESSAGE} characters left</span>}
            >
              <Textarea rows={4} maxLength={MAX_MESSAGE} {...register('message', { onChange: () => setSent(false) })} />
            </Field>
            <Button type="submit" disabled={formState.isSubmitting}>
              {formState.isSubmitting ? 'Sending…' : 'Submit Form'}
            </Button>
          </form>
        </Card>
        <div className="space-y-6 leading-relaxed text-stone-700">
          <p>
            We are here to answer any queries you may have about your Food Exploria experience. Reach out to us and
            we will respond as soon as we can.
          </p>
          <p>
            Even if there is something you always wanted to experience and couldn&apos;t find on Food Exploria,
            please let us know. We promise to do our best to find it for you and suggest the best of the best.
          </p>
          <Card className="p-6">
            <h2 className="font-bold text-ink">Contact details of Team Food Exploria</h2>
            {site.data && (
              <ul className="mt-3 space-y-2">
                <li className="flex items-center gap-2">
                  <Mail className="size-4 text-brand-700" aria-hidden />
                  <a className="text-brand-700 hover:underline" href={`mailto:${site.data.supportEmail}`}>
                    {site.data.supportEmail}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="size-4 text-brand-700" aria-hidden />
                  <span>{site.data.supportPhone}</span>
                </li>
              </ul>
            )}
          </Card>
          {site.data && (
            <div>
              <h2 className="font-bold text-ink">Get in touch with us on social media</h2>
              <ul className="mt-3 flex flex-wrap gap-3">
                {[
                  ['Facebook', site.data.facebookUrl],
                  ['Instagram', site.data.instagramUrl],
                  ['X', site.data.xUrl],
                ].map(([label, href]) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex rounded-full bg-white px-4 py-2 text-sm font-medium shadow-sm ring-1 ring-stone-200 hover:bg-brand-50"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Container>
  )
}
