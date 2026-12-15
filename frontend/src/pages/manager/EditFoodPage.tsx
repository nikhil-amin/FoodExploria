import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { managerApi } from '@/api/endpoints'
import { managerKeys, menuKey } from '@/api/queryKeys'
import type { DishInput } from '@/api/types'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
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
  const update = useMutation({
    mutationFn: ({ id, input }: { id: number; input: DishInput }) => managerApi.updateDish(id, input),
    onSuccess: (dish) => {
      void client.invalidateQueries({ queryKey: managerKeys.menu })
      void client.invalidateQueries({ queryKey: menuKey })
      toast.success(`${dish.name} was updated.`)
    },
  })

  if (menu.isPending) return <Spinner />
  if (menu.isError) return <Alert tone="error">We couldn&apos;t load your dishes. Please refresh.</Alert>
  if (menu.data.length === 0) return <Alert>You don&apos;t have any dishes to edit yet.</Alert>

  const selectedId = Number(params.get('id'))
  const dish = menu.data.find((d) => d.id === selectedId)

  return (
    <Card className="p-6">
      <h2 className="mb-4 text-xl font-bold">Edit Food Items</h2>
      <Field label="Choose a dish to edit" className="mb-6 max-w-sm">
        <select
          value={dish ? String(dish.id) : ''}
          onChange={(e) => setParams(e.target.value ? { id: e.target.value } : {})}
          className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          <option value="">Select a dish</option>
          {menu.data.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </Field>
      {dish && (
        <DishForm
          key={dish.id}
          dish={dish}
          submitLabel="Save Changes"
          onSubmit={(input) => update.mutateAsync({ id: dish.id, input })}
        />
      )}
    </Card>
  )
}
