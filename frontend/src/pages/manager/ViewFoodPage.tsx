import { Pencil, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { LoadError } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { formatINR, plural } from '@/lib/utils'
import { NeedsRestaurant } from './NeedsRestaurant'
import { useMyMenu } from './useRestaurant'

export function ViewFoodPage() {
  return (
    <NeedsRestaurant>
      <MenuList />
    </NeedsRestaurant>
  )
}

/** The menu, with Edit on every dish and Delete kept on its own page behind a confirmation. */
function MenuList() {
  const menu = useMyMenu()
  if (menu.isPending) return <Spinner />
  if (menu.isError) return <LoadError what="your dishes" onRetry={() => void menu.refetch()} />
  if (menu.data.length === 0) {
    return (
      <div className="rounded-[28px] bg-[#fbf9f2] p-8 text-center ring-2 ring-ink/8">
        <h1 className="display text-4xl">Menu</h1>
        <p className="mt-3 text-lg">You haven&apos;t added any dishes yet.</p>
        <Button asChild chip={<Plus />} className="mt-6"><Link to="/manager/menu/new">Add a dish</Link></Button>
      </div>
    )
  }
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-5xl">Menu</h1>
          <p className="mt-2 text-lg">{plural(menu.data.length, 'dish', 'dishes')} customers can order right now.</p>
        </div>
        <Button asChild chip={<Plus />}><Link to="/manager/menu/new">Add a dish</Link></Button>
      </div>
      <ul className="mt-8 grid gap-3">
        {menu.data.map((dish) => (
          <li key={dish.id} className="grid grid-cols-[72px_1fr] items-center gap-x-4 gap-y-3 rounded-[26px] bg-[#fbf9f2] p-3 ring-2 ring-ink/8 sm:grid-cols-[88px_1fr_auto_auto] sm:p-4">
            <img src={dish.imageUrl} alt="" className="lobe aspect-square w-full object-cover" />
            <div className="min-w-0">
              <p className="text-lg font-extrabold">{dish.name}</p>
              <p className="line-clamp-2 text-sm text-ink-soft sm:line-clamp-1">{dish.description}</p>
            </div>
            <p className="text-xl font-extrabold sm:w-24 sm:text-right">{formatINR(dish.price)}</p>
            <Button asChild variant="secondary" size="sm" className="h-11 justify-self-end">
              <Link to={`/manager/menu/edit?id=${dish.id}`} aria-label={`Edit ${dish.name}`}>
                <Pencil aria-hidden /> Edit
              </Link>
            </Button>
          </li>
        ))}
      </ul>
      {/* Deleting is separate and set apart, behind its own confirmation. */}
      <div className="mt-14 flex flex-wrap items-center gap-4 border-t-2 border-dashed border-ink/15 pt-6">
        <Button asChild variant="danger" size="sm"><Link to="/manager/menu/delete">Delete dishes…</Link></Button>
        <p className="text-sm text-ink-soft">Pick several dishes to remove at once. Past orders keep their details.</p>
      </div>
    </div>
  )
}
