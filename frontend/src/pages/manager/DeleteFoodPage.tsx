import * as Checkbox from '@radix-ui/react-checkbox'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { managerApi } from '@/api/endpoints'
import { managerKeys, menuKey } from '@/api/queryKeys'
import { ApiError } from '@/api/client'
import { Alert, LoadError } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn, formatINR } from '@/lib/utils'
import { NeedsRestaurant } from './NeedsRestaurant'
import { useMyMenu } from './useRestaurant'

export function DeleteFoodPage() {
  return (
    <NeedsRestaurant>
      <DeleteFood />
    </NeedsRestaurant>
  )
}

function DeleteFood() {
  const menu = useMyMenu()
  const client = useQueryClient()
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const remove = useMutation({
    mutationFn: managerApi.deleteDishes,
    onSuccess: (_, ids) => {
      void client.invalidateQueries({ queryKey: managerKeys.menu })
      void client.invalidateQueries({ queryKey: menuKey })
      toast.success(ids.length === 1 ? 'The dish was deleted.' : `${ids.length} dishes were deleted.`)
      setSelected(new Set())
      setConfirming(false)
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not delete the dishes. Please try again.'),
  })

  if (menu.isPending) return <Spinner />
  if (menu.isError) return <LoadError what="your dishes" onRetry={() => void menu.refetch()} />
  if (menu.data.length === 0) {
    return (
      <Alert title="You don't have any dishes to delete.">
        <Link to="/manager/menu" className="font-extrabold underline">Back to the menu</Link>
      </Alert>
    )
  }

  const toggle = (id: number, on: boolean) => {
    setConfirming(false)
    setSelected((prev) => {
      const next = new Set(prev)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })
  }
  const count = selected.size
  const label = `${count} ${count === 1 ? 'dish' : 'dishes'}`

  return (
    <section aria-labelledby="delete-title" className="max-w-3xl">
      <h1 id="delete-title" className="display text-4xl sm:text-5xl">Delete dishes</h1>
      <p className="mt-2 text-lg">Tick the dishes you want to remove. Past orders keep their details.</p>
      {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      <ul className="mt-6 grid gap-2">
        {menu.data.map((dish) => {
          const on = selected.has(dish.id)
          return (
            <li key={dish.id}>
              {/* The whole row is the hit area for its checkbox. */}
              <label
                htmlFor={`dish-${dish.id}`}
                className={cn(
                  'flex min-h-16 cursor-pointer items-center gap-4 rounded-[24px] p-3 ring-2 transition-colors ring-inset',
                  on ? 'bg-[#ffe1db] ring-alarm' : 'bg-[#fbf9f2] ring-ink/8 hover:ring-ink/30',
                )}
              >
                <Checkbox.Root
                  id={`dish-${dish.id}`}
                  checked={on}
                  onCheckedChange={(v) => toggle(dish.id, v === true)}
                  className="flex size-7 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-water data-[state=checked]:border-alarm data-[state=checked]:bg-alarm"
                >
                  <Checkbox.Indicator><Check className="size-5 text-white" strokeWidth={3} aria-hidden /></Checkbox.Indicator>
                </Checkbox.Root>
                <img src={dish.imageUrl} alt="" className="lobe size-12 object-cover" />
                <span className="flex-1 font-extrabold">{dish.name}</span>
                <span className="pr-2">{formatINR(dish.price)}</span>
              </label>
            </li>
          )
        })}
      </ul>
      <div className="mt-8 flex flex-wrap items-center gap-3 rounded-[24px] bg-[#fbf9f2] p-4 ring-2 ring-ink/8">
        {!confirming ? (
          <>
            <Button variant="danger" disabled={count === 0} onClick={() => { setError(null); setConfirming(true) }}>
              Delete selected
            </Button>
            <span className="text-sm text-ink-soft">{count === 0 ? 'Nothing selected yet.' : `${label} selected.`}</span>
            <Button asChild variant="ghost" className="ml-auto"><Link to="/manager/menu">Back to the menu</Link></Button>
          </>
        ) : (
          <>
            <span role="status" className="w-full font-extrabold text-alarm sm:w-auto">
              Delete {label}? This can&apos;t be undone.
            </span>
            <Button variant="danger-solid" disabled={remove.isPending} onClick={() => remove.mutate([...selected])}>
              {remove.isPending ? 'Deleting…' : `Delete ${label}`}
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(false)}>Cancel</Button>
          </>
        )}
      </div>
    </section>
  )
}
