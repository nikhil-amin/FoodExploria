import { Link } from 'react-router'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { formatINR } from '@/lib/utils'
import { NeedsRestaurant } from './NeedsRestaurant'
import { useMyMenu } from './useRestaurant'

export function ViewFoodPage() {
  return (
    <NeedsRestaurant>
      <MenuTable />
    </NeedsRestaurant>
  )
}

function MenuTable() {
  const menu = useMyMenu()
  if (menu.isPending) return <Spinner />
  if (menu.isError) return <Alert tone="error">We couldn&apos;t load your dishes. Please refresh.</Alert>
  if (menu.data.length === 0) {
    return (
      <Card className="p-6 text-center">
        <p className="text-stone-600">You haven&apos;t added any dishes yet.</p>
        <Button asChild className="mt-4"><Link to="/manager/menu/new">Add Food Item</Link></Button>
      </Card>
    )
  }
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Your dishes</caption>
        <thead className="bg-stone-50 text-stone-600">
          <tr>
            <th scope="col" className="px-4 py-3">Photo</th>
            <th scope="col" className="px-4 py-3">Food name</th>
            <th scope="col" className="px-4 py-3">Price</th>
            <th scope="col" className="px-4 py-3">Description</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {menu.data.map((dish) => (
            <tr key={dish.id}>
              <td className="px-4 py-3"><img src={dish.imageUrl} alt="" className="size-14 rounded-lg object-cover" /></td>
              <td className="px-4 py-3 font-medium">{dish.name}</td>
              <td className="px-4 py-3 whitespace-nowrap">{formatINR(dish.price)}</td>
              <td className="px-4 py-3 text-stone-600">{dish.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
