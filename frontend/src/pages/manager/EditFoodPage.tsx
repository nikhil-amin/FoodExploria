import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useBlocker, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { managerApi } from '@/api/endpoints'
import { managerKeys, menuKey } from '@/api/queryKeys'
import type { DishInput } from '@/api/types'
import { Alert, LoadError } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Select } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { DishForm } from './DishForm'
import { NeedsRestaurant } from './NeedsRestaurant'
import { useMyMenu } from './useRestaurant'

export function EditFoodPage() {
  return (
    <NeedsRestaurant>
      <EditFood />
    </NeedsRestaurant>
  )
}

function EditFood() {
  const menu = useMyMenu()
  const client = useQueryClient()
  const [params, setParams] = useSearchParams()
  const [dirty, setDirty] = useState(false)
  const update = useMutation({
    mutationFn: ({ id, input }: { id: number; input: DishInput }) => managerApi.updateDish(id, input),
    onSuccess: (dish) => {
      void client.invalidateQueries({ queryKey: managerKeys.menu })
      void client.invalidateQueries({ queryKey: menuKey })
      toast.success(`${dish.name} was updated.`)
    },
  })
  // Unsaved changes are never dropped silently: picking another dish or leaving asks first.
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    dirty && (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search),
  )

  if (menu.isPending) return <Spinner />
  if (menu.isError) return <LoadError what="your dishes" onRetry={() => void menu.refetch()} />
  if (menu.data.length === 0) {
    return (
      <Alert title="No dishes to edit yet.">
        <Link to="/manager/menu/new" className="font-extrabold underline">Add your first dish</Link>
      </Alert>
    )
  }

  const selectedId = Number(params.get('id'))
  const dish = menu.data.find((d) => d.id === selectedId)

  return (
    <section aria-labelledby="edit-title" className="max-w-3xl rounded-[32px] border-2 border-ink/12 bg-[#fbf9f2] p-6 sm:p-9">
      <h1 id="edit-title" className="display text-4xl sm:text-5xl">{dish ? `Edit ${dish.name}` : 'Edit a dish'}</h1>
      {/* Arriving from a dish's Edit link, the picker steps back to a small "switch" control. */}
      <Field label={dish ? 'Switch to another dish' : 'Choose a dish to edit'} className={cn('max-w-sm', dish ? 'mt-4' : 'mt-6')}>
        <Select
          value={dish ? String(dish.id) : ''}
          onChange={(e) => setParams(e.target.value ? { id: e.target.value } : {})}
          className={cn(dish && 'h-11 text-sm')}
        >
          <option value="">Select a dish</option>
          {menu.data.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </Select>
      </Field>

      {blocker.state === 'blocked' && (
        <Alert
          tone="warning"
          title={`You have unsaved changes to ${dish?.name ?? 'this dish'}.`}
          className="mt-6"
          action={
            <div className="flex gap-2">
              <Button size="sm" variant="ink" onClick={() => blocker.reset()}>Keep editing</Button>
              <Button size="sm" variant="secondary" onClick={() => blocker.proceed()}>Discard changes</Button>
            </div>
          }
        >
          Leave without saving them?
        </Alert>
      )}

      {dish ? (
        <div className="mt-8 border-t-2 border-ink/10 pt-8">
          <DishForm
            key={dish.id}
            dish={dish}
            submitLabel="Save changes"
            onDirtyChange={setDirty}
            onSubmit={(input) => update.mutateAsync({ id: dish.id, input })}
            cancel={
              <Button asChild variant="ghost">
                <Link to="/manager/menu">Cancel</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <p className="mt-6">
          Pick a dish above, or choose Edit next to it on the <Link to="/manager/menu" className="font-extrabold underline">menu</Link>.
        </p>
      )}
    </section>
  )
}
