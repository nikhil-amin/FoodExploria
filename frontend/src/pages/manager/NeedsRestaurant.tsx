import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Alert, LoadError } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import { useMyRestaurant } from './useRestaurant'

/** Dish and order pages only make sense once the manager has registered a restaurant. */
export function NeedsRestaurant({ children }: { children: ReactNode }) {
  const restaurant = useMyRestaurant()
  if (restaurant.isPending) return <Spinner />
  if (restaurant.isError) return <LoadError what="your restaurant" onRetry={() => void restaurant.refetch()} />
  if (!restaurant.data) {
    return (
      <Alert tone="warning" title="Add your restaurant first">
        You need to add your restaurant before you can manage dishes and orders.{' '}
        <Link to="/manager/restaurant" className="font-extrabold underline">Go to My restaurant</Link>
      </Alert>
    )
  }
  return <>{children}</>
}
