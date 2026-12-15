import { useQuery } from '@tanstack/react-query'
import { ApiError } from '@/api/client'
import { managerApi } from '@/api/endpoints'
import { managerKeys } from '@/api/queryKeys'
import type { Restaurant } from '@/api/types'

/** The manager's restaurant, or null when they haven't added one yet. */
export function useMyRestaurant() {
  return useQuery({
    queryKey: managerKeys.restaurant,
    queryFn: async (): Promise<Restaurant | null> => {
      try {
        return await managerApi.restaurant()
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null
        throw error
      }
    },
  })
}

export function useMyMenu(enabled = true) {
  return useQuery({ queryKey: managerKeys.menu, queryFn: managerApi.menu, enabled })
}
