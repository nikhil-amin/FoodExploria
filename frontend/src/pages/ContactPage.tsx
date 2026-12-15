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
import { Field } from '@/components/ui/field'
import { Input, Textarea } from '@/components/ui/input'
import { applyServerErrors, emailSchema, phoneSchema } from '@/lib/forms'

/** The API accepts at most 140 characters per message. */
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
    <Container className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <h1 className="display text-[clamp(3rem,8vw,5.5rem)]">Want to contact Food Exploria?</h1>
        <p className="mt-5 max-w-md text-lg leading-relaxed">
          Questions about an order, or a dish you wish you could find here? Send a message. In this demo, messages
          are saved to the database for the site owner to read.
        </p>
        {site.data && (
          <div className="plate relative mt-10 max-w-md bg-pond p-8 sm:p-10">
            <h2 className="text-xl font-extrabold">Team Food Exploria</h2>
            <ul className="mt-3 space-y-2">
              <li className="flex items-center gap-2">
                <Mail className="size-4" aria-hidden />
                <a className="font-extrabold underline" href={`mailto:${site.data.supportEmail}`}>{site.data.supportEmail}</a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="size-4" aria-hidden />
                <a className="font-extrabold underline" href={`tel:${site.data.supportPhone.replace(/\s/g, '')}`}>{site.data.supportPhone}</a>
              </li>
            </ul>
            <p className="mt-3 text-sm">Demo placeholders: this address, number and these social links don&apos;t reach anyone.</p>
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Social media">
              {[
                ['Facebook', site.data.facebookUrl],
                ['Instagram', site.data.instagramUrl],
                ['X', site.data.xUrl],
              ].map(([label, href]) => (
                <li key={label}>
                  <a href={href} target="_blank" rel="noreferrer noopener" className="inline-flex h-11 items-center rounded-full bg-water px-5 font-extrabold hover:bg-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <section aria-labelledby="form-title" className="rounded-[32px] border-2 border-ink/12 bg-[#fbf9f2] p-6 sm:p-8">
        <h2 id="form-title" className="text-2xl font-extrabold">Contact form</h2>
        {sent && (
          <Alert tone="success" className="mt-4" title="Thanks! Your message has been sent.">
            It&apos;s saved with the demo&apos;s messages.
          </Alert>
        )}
        {formError && <Alert tone="error" className="mt-4">{formError}</Alert>}
        <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-5 sm:grid-cols-2">
          <Field label="Name" error={errors.name?.message}>
            <Input autoComplete="name" {...register('name')} />
          </Field>
          <Field label="Mobile number" error={errors.mobile?.message}>
            <Input type="tel" autoComplete="tel" {...register('mobile')} />
          </Field>
          <Field label="Email" error={errors.email?.message} className="sm:col-span-2">
            <Input type="email" autoComplete="email" {...register('email')} />
          </Field>
          <Field label="Subject" error={errors.subject?.message} className="sm:col-span-2">
            <Input {...register('subject')} />
          </Field>
          <Field
            label="Message"
            error={errors.message?.message}
            hint={<span aria-live="polite">{left} of {MAX_MESSAGE} characters left</span>}
            className="sm:col-span-2"
          >
            <Textarea rows={4} maxLength={MAX_MESSAGE} {...register('message', { onChange: () => setSent(false) })} />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" size="lg" chip disabled={formState.isSubmitting}>
              {formState.isSubmitting ? 'Sending…' : 'Send message'}
            </Button>
          </div>
        </form>
      </section>
    </Container>
  )
}
