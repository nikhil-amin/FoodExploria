import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronDown, LogOut, Menu, ShoppingBasket, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { toast } from 'sonner'
import logoMark from '@/assets/logo-mark.png'
import { useCart } from '@/cart/useCart'
import { useLogout, useMe } from '@/auth/useAuth'
import { cn, formatINR } from '@/lib/utils'

/** Nav links are quiet capsules; the current one fills and carries its land dot on the leading edge. */
const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex h-11 items-center gap-2 rounded-full px-4 text-base font-extrabold transition-colors',
    isActive ? 'bg-ink text-water before:size-2 before:rounded-full before:bg-land' : 'text-ink hover:bg-ink/8',
  )

const menuItemClass =
  'flex h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-base font-extrabold text-ink outline-none data-highlighted:bg-land'

function AccountMenu({ label, children, tone = 'plain' }: { label: ReactNode; children: ReactNode; tone?: 'plain' | 'outline' }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className={cn(
          'inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-base font-extrabold text-ink hover:bg-ink/8 data-[state=open]:bg-ink/8',
          tone === 'outline' && 'ring-2 ring-ink ring-inset',
        )}
      >
        {label} <ChevronDown className="size-4" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-56 rounded-[26px] border-2 border-ink bg-water p-2"
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function MenuLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <DropdownMenu.Item asChild>
      <Link to={to} className={menuItemClass}>{children}</Link>
    </DropdownMenu.Item>
  )
}

/**
 * The cart is always in reach: a yellow capsule with its total and count chip, on every screen size.
 * On the cart page itself the chip crosses to the leading edge, the world's sign for "you are here".
 */
function CartCapsule({ count, total }: { count: number; total: number }) {
  const shown = formatINR(total)
  return (
    <NavLink
      to="/cart"
      aria-label={count ? `Cart, ${count} items, ${shown}` : 'Cart, 0 items'}
      className={({ isActive }) =>
        cn(
          'inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-sun font-extrabold text-ink transition-colors hover:bg-[#fff03a]',
          isActive ? 'flex-row-reverse pr-4 pl-1.5 ring-2 ring-ink ring-inset' : 'pr-1.5 pl-4',
        )
      }
    >
      <ShoppingBasket className={cn('size-5 shrink-0', count > 0 && 'hidden sm:block')} aria-hidden />
      <span className="tabular-nums">
        <span className="hidden sm:inline">Cart</span>
        {count > 0 && <span><span className="hidden sm:inline"> · </span>{shown}</span>}
      </span>
      <span
        key={count}
        data-testid="cart-count"
        className="pop flex h-8 min-w-8 items-center justify-center rounded-full bg-ink px-2 text-sm text-water tabular-nums"
      >
        {count}
      </span>
    </NavLink>
  )
}

export function Navbar() {
  const { data: user } = useMe()
  const { count, total } = useCart()
  const logout = useLogout()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  // A new page closes the phone menu.
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(false)
  }
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const onLogout = () => {
    logout.mutate(undefined, { onSettled: () => toast.success('You have logged out.') })
  }

  const isCustomer = user?.role === 'CUSTOMER'
  const isManager = user?.role === 'MANAGER'
  const showFoodZone = !isManager
  const firstName = user?.fullName.split(' ')[0] || user?.username

  const primary = (
    <>
      {showFoodZone && <NavLink to="/menu" className={linkClass}>Food Zone</NavLink>}
      {isManager && (
        <NavLink to="/manager" className={({ isActive }) => linkClass({ isActive: isActive || pathname.startsWith('/manager/') })}>
          Manager panel
        </NavLink>
      )}
      {!user && (
        <>
          <NavLink to="/about" className={linkClass}>About</NavLink>
          <NavLink to="/contact" className={linkClass}>Contact</NavLink>
        </>
      )}
    </>
  )

  const account = !user ? (
    <>
      <AccountMenu label="Log in">
        <MenuLink to="/login">Customer login</MenuLink>
        <MenuLink to="/manager/login">Manager login</MenuLink>
      </AccountMenu>
      <AccountMenu label="Sign up" tone="outline">
        <MenuLink to="/signup">Customer sign-up</MenuLink>
        <MenuLink to="/manager/signup">Manager sign-up</MenuLink>
      </AccountMenu>
    </>
  ) : (
    <AccountMenu label={<span className="max-w-32 truncate">{firstName}</span>}>
      <p className="px-4 pt-2 pb-1 text-sm text-ink-soft">
        Signed in as <span className="font-extrabold text-ink">{user.username}</span>
      </p>
      {isCustomer && <MenuLink to="/orders">My orders</MenuLink>}
      {isManager && <MenuLink to="/manager/orders">Orders</MenuLink>}
      <MenuLink to="/about">About</MenuLink>
      <MenuLink to="/contact">Contact</MenuLink>
      <DropdownMenu.Separator className="mx-3 my-1 h-0.5 bg-ink/10" />
      <DropdownMenu.Item onSelect={onLogout} className={menuItemClass}>
        <LogOut className="size-4" aria-hidden /> Log out
      </DropdownMenu.Item>
    </AccountMenu>
  )

  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink/10 bg-water/95 backdrop-blur-sm">
      <nav aria-label="Main" className="mx-auto flex h-[68px] max-w-6xl items-center gap-2 px-4">
        <Link to="/" className="mr-auto flex min-w-0 items-center gap-2 rounded-full pr-1 text-lg font-extrabold tracking-tight whitespace-nowrap text-ink sm:gap-2.5 sm:pr-2 sm:text-xl">
          <img src={logoMark} alt="" className="size-10 shrink-0 rounded-full sm:size-11 bg-[#f5f3ee] ring-2 ring-ink/10" />
          <span>Food Exploria</span>
        </Link>
        <div className="hidden items-center gap-1 md:flex">{primary}</div>
        <div className="hidden items-center gap-1 md:flex">{account}</div>
        {isCustomer && <CartCapsule count={count} total={total} />}
        <button
          type="button"
          className="flex size-12 items-center justify-center rounded-full text-ink ring-2 ring-ink ring-inset hover:bg-ink/8 md:hidden"
          aria-expanded={open}
          aria-controls="main-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </nav>
      {open && (
        <div id="main-menu" className="border-t-2 border-ink/10 bg-water px-4 pt-3 pb-5 md:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={linkClass}>Home</NavLink>
            {primary}
            {user && (
              <>
                {isCustomer && <NavLink to="/orders" className={linkClass}>My orders</NavLink>}
                <NavLink to="/about" className={linkClass}>About</NavLink>
                <NavLink to="/contact" className={linkClass}>Contact</NavLink>
              </>
            )}
          </div>
          <div className="mt-3 border-t-2 border-ink/10 pt-3">
            {!user ? (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" className="flex h-12 items-center justify-center rounded-full bg-land font-extrabold">Customer login</Link>
                <Link to="/signup" className="flex h-12 items-center justify-center rounded-full font-extrabold ring-2 ring-ink ring-inset">Sign up</Link>
                <Link to="/manager/login" className="col-span-2 flex h-11 items-center justify-center rounded-full font-extrabold underline">
                  Restaurant manager? Log in
                </Link>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 pl-4">
                <p className="text-sm text-ink-soft">
                  Signed in as <span className="font-extrabold text-ink">{user.username}</span>
                </p>
                <button type="button" onClick={onLogout} className="inline-flex h-11 items-center gap-2 rounded-full px-4 font-extrabold ring-2 ring-ink ring-inset">
                  <LogOut className="size-4" aria-hidden /> Log out
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
