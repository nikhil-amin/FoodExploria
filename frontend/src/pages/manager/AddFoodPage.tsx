import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { managerApi } from '@/api/endpoints'
import { managerKeys, menuKey } from '@/api/queryKeys'
import { Card } from '@/components/ui/card'
import { DishForm } from './DishForm'
import { NeedsRestaurant } from './NeedsRestaurant'

export function AddFoodPage() {
  const client = useQueryClient()
  const add = useMutation({
    mutationFn: managerApi.addDish,
    onSuccess: (dish) => {
      void client.invalidateQueries({ queryKey: managerKeys.menu })
      void client.invalidateQueries({ queryKey: menuKey })
      toast.success(`${dish.name} was added to your menu.`)
    },
  })
  return (
    <NeedsRestaurant>
      <Card className="p-6">
        <h2 className="mb-4 text-xl font-bold">Add Food Item</h2>
        <DishForm submitLabel="Add Food Item" onSubmit={add.mutateAsync} />
      </Card>
    </NeedsRestaurant>
  )
}
