import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { managerApi } from '@/api/endpoints'
import { managerKeys, menuKey } from '@/api/queryKeys'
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
      <section aria-labelledby="add-title" className="max-w-3xl rounded-[32px] border-2 border-ink/12 bg-[#fbf9f2] p-6 sm:p-9">
        <h1 id="add-title" className="display text-4xl sm:text-5xl">Add a dish</h1>
        <p className="mt-2 text-lg text-ink-soft">It appears in the Food Zone as soon as you save it.</p>
        <div className="mt-8">
          <DishForm submitLabel="Add dish" onSubmit={add.mutateAsync} />
        </div>
        <Link to="/manager/menu" className="mt-6 inline-block font-extrabold underline">Back to the menu</Link>
      </section>
    </NeedsRestaurant>
  )
}
