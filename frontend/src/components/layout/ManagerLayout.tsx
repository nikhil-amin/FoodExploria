import { ClipboardList, Eye, Pencil, PlusCircle, Store, Trash2 } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { useMe } from '@/auth/useAuth'
import { cn } from '@/lib/utils'

const managerSections = [
  { to: '/manager/restaurant', text: 'My Restaurant', icon: Store },
  { to: '/manager/menu', text: 'View Food Items', icon: Eye, end: true },
  { to: '/manager/menu/new', text: 'Add Food Item', icon: PlusCircle },
  { to: '/manager/menu/edit', text: 'Edit Food Items', icon: Pencil },
  { to: '/manager/menu/delete', text: 'Delete Food Items', icon: Trash2 },
  { to: '/manager/orders', text: 'View Order Details', icon: ClipboardList },
]

export function ManagerLayout() {
  const { data: user } = useMe()
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 rounded-2xl bg-gradient-to-r from-brand-800 to-brand-600 px-6 py-6 text-white shadow">
        <h1 className="text-2xl font-bold">Hello {user?.fullName ?? 'Manager'}!</h1>
        <p className="text-brand-100">Manage all your restaurant from here.</p>
      </div>
      <div className="grid gap-8 md:grid-cols-[230px_1fr]">
        <nav aria-label="Manager control panel" className="flex gap-1 overflow-x-auto md:flex-col">
          {managerSections.map(({ to, text, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium',
                  isActive ? 'bg-brand-700 text-white shadow' : 'text-stone-700 hover:bg-stone-200/60',
                )
              }
            >
              <Icon className="size-4" aria-hidden />
              {text}
            </NavLink>
          ))}
        </nav>
        <section className="min-w-0">
          <Outlet />
        </section>
      </div>
    </div>
  )
}
