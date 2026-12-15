import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { z } from 'zod'
import { ApiError } from '@/api/client'

/** Copies field errors from the server's problem details onto the form; returns the general message. */
export function applyServerErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>, fields: string[]) {
  if (error instanceof ApiError) {
    for (const [field, message] of Object.entries(error.fieldErrors)) {
      if (fields.includes(field)) setError(field as Path<T>, { type: 'server', message })
    }
    return error.message
  }
  return 'Could not reach Food Exploria. Check your connection and try again.'
}

export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'Enter a contact number')
  .regex(/^[+0-9 ()-]{7,20}$/, 'Enter a valid contact number')

export const emailSchema = z.string().trim().min(1, 'Enter an email').pipe(z.email('Enter a valid email'))
