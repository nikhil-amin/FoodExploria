import { useEffect, type ReactNode } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { BackToTop } from './BackToTop'
import { Footer } from './Footer'
import { Navbar } from './Navbar'

const titles: Record<string, string> = {
  '/': 'Home',
  '/about': 'About Us',
  '/contact': 'Contact Us',
  '/menu': 'Food Zone',
  '/cart': 'Your Cart',
  '/checkout': 'Checkout',
  '/checkout/online': 'Online Payment',
  '/order-confirmation': 'Order Placed',
  '/login': 'User Login',
  '/signup': 'User Sign-up',
  '/manager/login': 'Manager Login',
  '/manager/signup': 'Manager Sign-up',
}

export function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    const page = titles[pathname] ?? (pathname.startsWith('/manager') ? 'Manager Control Panel' : null)
    document.title = page ? `${page} | Food Exploria` : 'Food Exploria | Good Food is Good Mood'
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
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
  return <div className={`mx-auto max-w-6xl px-4 py-10 ${className}`}>{children}</div>
}
