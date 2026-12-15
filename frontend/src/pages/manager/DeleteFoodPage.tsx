import * as Checkbox from '@radix-ui/react-checkbox'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { managerApi } from '@/api/endpoints'
import { managerKeys, menuKey } from '@/api/queryKeys'
import { ApiError } from '@/api/client'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { formatINR } from '@/lib/utils'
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
  if (menu.isError) return <Alert tone="error">We couldn&apos;t load your dishes. Please refresh.</Alert>
  if (menu.data.length === 0) return <Alert>You don&apos;t have any dishes to delete.</Alert>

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

  return (
    <Card className="p-6">
      <h2 className="text-xl font-bold">Delete Food Items</h2>
      <p className="mt-1 text-sm text-stone-600">Tick the dishes you want to remove. Past orders keep their details.</p>
      {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      <ul className="mt-4 divide-y divide-stone-100">
        {menu.data.map((dish) => (
          <li key={dish.id} className="flex items-center gap-3 py-3">
            <Checkbox.Root
              id={`dish-${dish.id}`}
              checked={selected.has(dish.id)}
              onCheckedChange={(v) => toggle(dish.id, v === true)}
              className="flex size-5 items-center justify-center rounded border border-stone-400 data-[state=checked]:border-red-600 data-[state=checked]:bg-red-600"
            >
              <Checkbox.Indicator><Check className="size-4 text-white" aria-hidden /></Checkbox.Indicator>
            </Checkbox.Root>
            <img src={dish.imageUrl} alt="" className="size-12 rounded-lg object-cover" />
            <label htmlFor={`dish-${dish.id}`} className="flex-1 cursor-pointer">
              <span className="font-medium">{dish.name}</span>
              <span className="ml-2 text-sm text-stone-500">{formatINR(dish.price)}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {!confirming ? (
          <Button variant="danger" disabled={count === 0} onClick={() => { setError(null); setConfirming(true) }}>
            Delete Selected
          </Button>
        ) : (
          <>
            <span role="status" className="text-sm font-medium text-red-700">
              Delete {count} {count === 1 ? 'dish' : 'dishes'}? This can&apos;t be undone.
            </span>
            <Button variant="danger" disabled={remove.isPending} onClick={() => remove.mutate([...selected])}>
              {remove.isPending ? 'Deleting…' : `Delete ${count} ${count === 1 ? 'dish' : 'dishes'}`}
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(false)}>Cancel</Button>
          </>
        )}
      </div>
    </Card>
  )
}
