import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

/** ₹1,234.50 style prices. */
export function formatINR(value: number) {
  return rupees.format(value)
}

const dateTime = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
})

export function formatDateTime(iso: string) {
  return dateTime.format(new Date(iso))
}

/**
 * Each restaurant owns one land colour everywhere it appears (Food Zone, cart, orders). Ink text
 * reads at 4.9:1 or better on all of them (AA for body text).
 */
const lands = [
  { bg: 'bg-land', text: 'text-land', border: 'border-land', hex: '#8ed462' },
  { bg: 'bg-pond', text: 'text-pond', border: 'border-pond', hex: '#2ba0ff' },
  { bg: 'bg-coral', text: 'text-coral', border: 'border-coral', hex: '#ff705d' },
  { bg: 'bg-lilac', text: 'text-lilac', border: 'border-lilac', hex: '#ebc1ff' },
  { bg: 'bg-sun', text: 'text-sun', border: 'border-sun', hex: '#f5e211' },
] as const

export type Land = (typeof lands)[number]

export function landFor(restaurantId: number): Land {
  return lands[(((restaurantId - 1) % lands.length) + lands.length) % lands.length]
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`
}
