import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronDown, LogOut, Menu, ShoppingCart, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { toast } from 'sonner'
import logo from '@/assets/logo.jpg'
import { useCart } from '@/cart/useCart'
import { useLogout, useMe } from '@/auth/useAuth'
import { cn } from '@/lib/utils'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive ? 'bg-white/10 text-white' : 'text-stone-300 hover:bg-white/5 hover:text-white',
  )

function AccountMenu({ label, items }: { label: string; items: { to: string; text: string }[] }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-stone-300 hover:bg-white/5 hover:text-white">
        {label} <ChevronDown className="size-4" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-44 rounded-xl border border-stone-200 bg-white p-1 shadow-lg"
        >
          {items.map((item) => (
            <DropdownMenu.Item key={item.to} asChild>
              <Link
                to={item.to}
                className="block rounded-lg px-3 py-2 text-sm text-ink outline-none data-highlighted:bg-brand-50 data-highlighted:text-brand-800"
              >
                {item.text}
              </Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

export function Navbar() {
  const { data: user } = useMe()
  const { count } = useCart()
  const logout = useLogout()
  const [open, setOpen] = useState(false)

  const onLogout = () => {
    logout.mutate(undefined, { onSettled: () => toast.success('You have logged out.') })
  }

  const mainLinks = [
    { to: '/', text: 'Home', end: true },
    { to: '/about', text: 'About' },
    { to: '/contact', text: 'Contact Us' },
  ]

  const right = !user ? (
    <>
      <AccountMenu
        label="Sign Up"
        items={[
          { to: '/signup', text: 'User Sign-up' },
          { to: '/manager/signup', text: 'Manager Sign-up' },
        ]}
      />
      <AccountMenu
        label="Login"
        items={[
          { to: '/login', text: 'User Login' },
          { to: '/manager/login', text: 'Manager Login' },
        ]}
      />
    </>
  ) : (
    <>
      <span className="px-3 py-2 text-sm text-stone-300">
        Welcome <span className="font-semibold text-white">{user.username}</span>
      </span>
      {user.role === 'CUSTOMER' ? (
        <>
          <NavLink to="/menu" className={linkClass}>
            Food Zone
          </NavLink>
          <NavLink to="/cart" className={linkClass} aria-label={`Cart, ${count} items`}>
            <span className="inline-flex items-center gap-1.5">
              <ShoppingCart className="size-4" aria-hidden />
              Cart
              <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white" data-testid="cart-count">
                {count}
              </span>
            </span>
          </NavLink>
        </>
      ) : (
        <NavLink to="/manager/restaurant" className={linkClass}>
          Manager Control Panel
        </NavLink>
      )}
      <button
        type="button"
        onClick={onLogout}
        className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-stone-300 hover:bg-white/5 hover:text-white"
      >
        <LogOut className="size-4" aria-hidden /> Log Out
      </button>
    </>
  )

  return (
    <header className="sticky top-0 z-40 bg-stone-900/95 backdrop-blur supports-[backdrop-filter]:bg-stone-900/85">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-white">
          <img src={logo} alt="" className="size-9 rounded-full object-cover" />
          Food Exploria
        </Link>
        <button
          type="button"
          className="rounded-md p-2 text-stone-300 hover:bg-white/10 md:hidden"
          aria-expanded={open}
          aria-controls="main-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <div
          id="main-menu"
          className={cn(
            'w-full flex-col gap-1 pb-2 md:flex md:w-auto md:flex-row md:items-center md:justify-between md:gap-6 md:pb-0',
            open ? 'flex' : 'hidden',
          )}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('a')) setOpen(false)
          }}
        >
          <div className="flex flex-col md:flex-row md:items-center">
            {mainLinks.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
                {l.text}
              </NavLink>
            ))}
          </div>
          <div className="flex flex-col md:flex-row md:items-center">{right}</div>
        </div>
      </nav>
    </header>
  )
}
