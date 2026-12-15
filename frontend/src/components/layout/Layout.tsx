import { useEffect, type ReactNode } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { BackToTop } from './BackToTop'
import { Footer } from './Footer'
import { Navbar } from './Navbar'

const titles: Record<string, string> = {
  '/': 'Home',
  '/about': 'About',
  '/contact': 'Contact',
  '/menu': 'Food Zone',
  '/cart': 'Your cart',
  '/checkout': 'Checkout',
  '/checkout/online': 'Online payment (demo)',
  '/order-confirmation': 'Order placed',
  '/orders': 'My orders',
  '/login': 'Customer login',
  '/signup': 'Customer sign-up',
  '/manager/login': 'Manager login',
  '/manager/signup': 'Manager sign-up',
  '/welcome': 'Welcome',
  '/manager/restaurant': 'My restaurant',
  '/manager/menu': 'Menu',
  '/manager/menu/new': 'Add a dish',
  '/manager/menu/edit': 'Edit a dish',
  '/manager/menu/delete': 'Delete dishes',
  '/manager/orders': 'Orders',
}

/** Principle 3: the demo is always labelled. */
function DemoRibbon() {
  return (
    <div className="bg-ink text-water">
      <p className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-0.5 px-4 py-2 text-center text-sm">
        <span>
          <span className="font-extrabold text-sun">Portfolio demo.</span> Restaurants and dishes are made up; no payment is taken and nothing is delivered.
        </span>
        <Link to="/login#demo" className="font-extrabold underline">Try the demo accounts</Link>
      </p>
    </div>
  )
}

export function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    const page = titles[pathname] ?? (pathname.startsWith('/manager') ? 'Manager panel' : null)
    document.title = page ? `${page} | Food Exploria` : 'Food Exploria | Good Food is Good Mood'
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-sun focus:px-5 focus:py-3 focus:font-extrabold"
      >
        Skip to content
      </a>
      <DemoRibbon />
      <Navbar />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <BackToTop />
      <ScrollRestoration />
    </div>
  )
}

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-6xl px-4 py-10 sm:py-14 ${className}`}>{children}</div>
}
