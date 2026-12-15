import { Slot, Slottable } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { ArrowRight } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Capsule controls from the guide map: flat colour, ink text, and an optional round ink chip on the
 * trailing edge. A chip crosses to the leading edge when the control is live (pressed or current).
 */
const buttonVariants = cva(
  'group/btn inline-flex shrink-0 items-center justify-center gap-2.5 rounded-full font-extrabold whitespace-nowrap transition-[background-color,color,box-shadow,transform] duration-200 active:translate-y-px disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-[1.1em] [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-land text-ink hover:bg-[#9ee072]',
        sun: 'bg-sun text-ink hover:bg-[#fff03a]',
        coral: 'bg-coral text-ink hover:bg-[#ff8676]',
        secondary: 'bg-transparent text-ink ring-2 ring-ink ring-inset hover:bg-ink/6',
        ghost: 'text-ink hover:bg-ink/8',
        danger: 'bg-transparent text-alarm ring-2 ring-alarm ring-inset hover:bg-alarm hover:text-white',
        'danger-solid': 'bg-alarm text-white hover:bg-[#a82614]',
        ink: 'bg-ink text-water hover:bg-black',
        link: 'h-auto rounded-none px-0 font-extrabold text-ink underline underline-offset-4 hover:decoration-land-deep',
      },
      size: {
        default: 'h-12 px-6 text-base',
        sm: 'h-11 px-4 text-sm',
        lg: 'h-14 px-7 text-lg',
        icon: 'size-12',
      },
    },
    compoundVariants: [{ variant: 'link', className: 'h-auto px-0' }],
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
  /** Adds the round ink chip; pass an icon, or true for an arrow. */
  chip?: ReactNode | true
  /** The chip crosses to the leading edge. */
  live?: boolean
}

export function Button({ className, variant, size, asChild = false, type, chip, live, children, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  const chipNode = chip ? (
    <span
      aria-hidden
      className={cn(
        'flex size-8 items-center justify-center rounded-full bg-ink text-water transition-transform duration-400 ease-(--ease-out-expo) group-hover/btn:translate-x-0.5',
        live ? 'order-first -ml-3' : '-mr-3',
        size === 'sm' && 'size-7',
        size === 'lg' && 'size-10',
      )}
    >
      {chip === true ? <ArrowRight /> : chip}
    </span>
  ) : null
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      type={asChild ? undefined : (type ?? 'button')}
      {...props}
    >
      <Slottable>{children}</Slottable>
      {chipNode}
    </Comp>
  )
}

